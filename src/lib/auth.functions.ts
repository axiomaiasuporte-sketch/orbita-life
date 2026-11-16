import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { USERNAME_REGEX } from "@/lib/validation";

const inputSchema = z.object({
  username: z.string().trim().toLowerCase().max(40),
  password: z.string().min(1).max(128),
});

type UsernameSignInResult =
  | { ok: true; accessToken: string; refreshToken: string }
  | { ok: false; error: "invalid" | "rate_limited" | "email_not_confirmed" };

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MIN_RESPONSE_MS = 700;

async function sha256(value: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Username + password sign-in, resolved on the server so e-mails are never exposed.
 * All failures return the same generic error and take a similar time, so the response
 * does not reveal whether a username exists. Failed attempts are rate limited per username.
 */
export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((input: { username: string; password: string }) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<UsernameSignInResult> => {
    const startedAt = Date.now();
    const settle = async <T,>(result: T): Promise<T> => {
      const wait = MIN_RESPONSE_MS - (Date.now() - startedAt);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      return result;
    };

    if (!USERNAME_REGEX.test(data.username)) return settle({ ok: false, error: "invalid" });

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const keyHash = await sha256(`username:${data.username}`);
    const since = new Date(Date.now() - WINDOW_MS).toISOString();

    const { count } = await supabaseAdmin
      .from("login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("key_hash", keyHash)
      .gte("attempted_at", since);
    if ((count ?? 0) >= MAX_ATTEMPTS) return settle({ ok: false, error: "rate_limited" });

    const fail = async () => {
      await supabaseAdmin.from("login_attempts").insert({ key_hash: keyHash });
      return settle({ ok: false as const, error: "invalid" as const });
    };

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();
    if (!profile) return fail();

    const { data: userData } = await supabaseAdmin.auth.admin.getUserById(profile.id);
    const email = userData?.user?.email;
    if (!email) return fail();

    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const authClient = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });

    const { data: signIn, error } = await authClient.auth.signInWithPassword({ email, password: data.password });
    if (error || !signIn.session) {
      if (error?.code === "email_not_confirmed") return settle({ ok: false, error: "email_not_confirmed" });
      return fail();
    }

    await supabaseAdmin.from("login_attempts").delete().eq("key_hash", keyHash);
    await supabaseAdmin.from("login_attempts").delete().lt("attempted_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());

    return settle({
      ok: true,
      accessToken: signIn.session.access_token,
      refreshToken: signIn.session.refresh_token,
    });
  });

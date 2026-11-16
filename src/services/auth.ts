import { supabase } from "@/integrations/supabase/client";
import { signInWithUsername } from "@/lib/auth.functions";
import { isEmailIdentifier } from "@/lib/validation";

export type AuthErrorKey =
  | "invalidCredentials"
  | "rateLimited"
  | "emailNotConfirmed"
  | "usernameUnavailable"
  | "signUpFailed"
  | "weakPassword";

export class AuthError extends Error {
  constructor(public key: AuthErrorKey) {
    super(key);
  }
}

async function logEvent(action: "login" | "logout" | "logout_all" | "password_change" | "profile_update") {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("audit_events").insert({ user_id: data.user.id, action });
}

export async function signIn(identifier: string, password: string) {
  if (isEmailIdentifier(identifier)) {
    const { error } = await supabase.auth.signInWithPassword({ email: identifier.trim().toLowerCase(), password });
    if (error) {
      if (error.code === "email_not_confirmed") throw new AuthError("emailNotConfirmed");
      if (error.status === 429) throw new AuthError("rateLimited");
      throw new AuthError("invalidCredentials");
    }
  } else {
    const result = await signInWithUsername({ data: { username: identifier, password } });
    if (!result.ok) {
      if (result.error === "rate_limited") throw new AuthError("rateLimited");
      if (result.error === "email_not_confirmed") throw new AuthError("emailNotConfirmed");
      throw new AuthError("invalidCredentials");
    }
    const { error } = await supabase.auth.setSession({
      access_token: result.accessToken,
      refresh_token: result.refreshToken,
    });
    if (error) throw new AuthError("invalidCredentials");
  }
  await logEvent("login");
}

export async function signUp(input: { fullName: string; email: string; username: string; password: string }) {
  const { data: available, error: availError } = await supabase.rpc("username_available", {
    p_username: input.username,
  });
  if (availError) throw new AuthError("signUpFailed");
  if (!available) throw new AuthError("usernameUnavailable");

  const { error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth`,
      data: { full_name: input.fullName, username: input.username },
    },
  });
  if (error) {
    if (error.code === "weak_password") throw new AuthError("weakPassword");
    if (error.status === 429) throw new AuthError("rateLimited");
    throw new AuthError("signUpFailed");
  }
}

export async function requestPasswordReset(email: string) {
  // Always resolves: the UI shows the same message whether or not the account exists.
  await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
}

export async function updatePasswordFromRecovery(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new AuthError(error.code === "weak_password" ? "weakPassword" : "invalidCredentials");
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword, current_password: currentPassword });
  if (error) throw new AuthError(error.code === "weak_password" ? "weakPassword" : "invalidCredentials");
  await logEvent("password_change");
}

export async function signOut(scope: "local" | "global" = "local") {
  await logEvent(scope === "global" ? "logout_all" : "logout").catch(() => undefined);
  await supabase.auth.signOut({ scope });
}

export { logEvent };

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Preferences = Database["public"]["Tables"]["user_preferences"]["Row"];

export type Me = { userId: string; email: string; profile: Profile; preferences: Preferences | null };

export async function fetchMe(): Promise<Me> {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("not_authenticated");
  const [profileRes, prefsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", auth.user.id).single(),
    supabase.from("user_preferences").select("*").eq("user_id", auth.user.id).maybeSingle(),
  ]);
  if (profileRes.error) throw profileRes.error;
  return {
    userId: auth.user.id,
    email: auth.user.email ?? "",
    profile: profileRes.data,
    preferences: prefsRes.data ?? null,
  };
}

export const meQuery = queryOptions({ queryKey: ["me"], queryFn: fetchMe, staleTime: 60_000 });

export async function updateProfile(userId: string, patch: { full_name?: string; display_name?: string; username?: string }) {
  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) {
    if (error.message.includes("USERNAME_")) throw new Error("username");
    throw error;
  }
}

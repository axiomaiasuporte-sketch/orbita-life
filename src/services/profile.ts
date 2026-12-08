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
export type OnboardingData = {
  name: string;
  spaceName: string;
  goal: string;
  style: string;
  dayStart: string;
  weekStart: number;
  wake: string;
  sleep: string;
  theme: string;
  accent: string;
  timeFormat: string;
  modules: Record<string, boolean>;
  notifications: Record<string, boolean>;
  blocks: Array<{ title: string; start: string; end: string; category: string; weekdays: number[] }>;
};

export async function saveOnboardingProgress(step: number, data: OnboardingData) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("not_authenticated");
  const { error } = await supabase.from("profiles").update({
    onboarding_step: Math.min(Math.max(step, 0), 4),
    onboarding_data: data as unknown as NonNullable<Database["public"]["Tables"]["profiles"]["Update"]["onboarding_data"]>,
  }).eq("id", auth.user.id);
  if (error) throw error;
}

export async function finishOnboarding(data: OnboardingData) {
  const { error } = await supabase.rpc("finish_onboarding", { p_data: data as unknown as Database["public"]["Functions"]["finish_onboarding"]["Args"]["p_data"] });
  if (error) throw error;
}

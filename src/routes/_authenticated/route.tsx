import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profileError && profile) {
      const onboardingPath = "/assistente";
      const completed = Boolean(profile.onboarding_completed_at);
      if (!completed && location.pathname !== onboardingPath) {
        throw redirect({ to: onboardingPath });
      }
      if (completed && location.pathname === onboardingPath) {
        throw redirect({ to: "/inicio" });
      }
    }

    return { user: data.user };
  },
  component: () => <Outlet />,
});

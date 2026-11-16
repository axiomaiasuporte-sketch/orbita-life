import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { KeyRound, Loader2, LogOut, MonitorSmartphone, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AppShell, useSignOut } from "@/components/app/AppShell";
import { Field } from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { meQuery, updateProfile } from "@/services/profile";
import { AuthError, changePassword, logEvent } from "@/services/auth";
import { fieldErrors, newPasswordSchema, usernameSchema } from "@/lib/validation";
import { t } from "@/i18n/pt-BR";
import { z } from "zod";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: t.settings.metaTitle },
      { name: "description", content: t.settings.metaDescription },
      { property: "og:title", content: t.settings.metaTitle },
      { property: "og:description", content: t.settings.metaDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  pendingComponent: () => (
    <AppShell>
      <Skeleton className="h-9 w-56" />
      <div className="mt-8 space-y-4">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    </AppShell>
  ),
  component: SettingsPage,
});

const profileSchema = z.object({
  full_name: z.string().trim().min(1, t.validation.required).max(120, t.validation.nameMax),
  display_name: z.string().trim().max(60),
  username: usernameSchema,
});

function Section({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="surface-card animate-rise p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-glow [&_svg]:size-4">{icon}</span>
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function SettingsPage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const queryClient = useQueryClient();
  const handleSignOut = useSignOut();
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [savingPw, setSavingPw] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  async function onSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = profileSchema.safeParse({
      full_name: fd.get("full_name"),
      display_name: fd.get("display_name"),
      username: fd.get("username"),
    });
    if (!parsed.success) return setProfileErrors(fieldErrors(parsed.error));
    setProfileErrors({});
    setSavingProfile(true);
    try {
      const patch: { full_name: string; display_name: string; username?: string } = {
        full_name: parsed.data.full_name,
        display_name: parsed.data.display_name,
      };
      if (parsed.data.username !== me.profile.username) patch.username = parsed.data.username;
      await updateProfile(me.userId, patch);
      await logEvent("profile_update");
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success(t.common.saved);
    } catch (err) {
      if (err instanceof Error && err.message === "username") setProfileErrors({ username: t.auth.errors["usernameUnavailable"] });
      else toast.error(t.common.genericError);
    } finally {
      setSavingProfile(false);
    }
  }

  async function onChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const current = String(fd.get("current") ?? "");
    const parsed = newPasswordSchema.safeParse({ password: fd.get("password"), confirmPassword: fd.get("confirmPassword") });
    const errs: Record<string, string> = parsed.success ? {} : fieldErrors(parsed.error);
    if (!current) errs["current"] = t.validation.required;
    if (Object.keys(errs).length || !parsed.success) return setPwErrors(errs);
    setPwErrors({});
    setSavingPw(true);
    try {
      await changePassword(current, parsed.data.password);
      form.reset();
      toast.success(t.settings.passwordChanged);
    } catch (err) {
      if (err instanceof AuthError && err.key === "weakPassword") setPwErrors({ password: t.auth.errors["weakPassword"] });
      else setPwErrors({ current: t.auth.errors["invalidCredentials"] });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <AppShell>
      <h1 className="animate-rise text-3xl font-bold">{t.settings.title}</h1>
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Section icon={<UserRound />} title={t.settings.profile} text={t.settings.profileText}>
          <form onSubmit={onSaveProfile} noValidate className="space-y-4">
            <Field label={t.settings.fullName} name="full_name" defaultValue={me.profile.full_name} autoComplete="name" error={profileErrors["full_name"]} />
            <Field label={t.settings.displayName} name="display_name" defaultValue={me.profile.display_name} error={profileErrors["display_name"]} />
            <Field label={t.auth.username} name="username" defaultValue={me.profile.username} autoCapitalize="none" hint={t.auth.usernameHint} error={profileErrors["username"]} />
            <Field label={t.settings.email} name="email" value={me.email} readOnly disabled />
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? <Loader2 className="animate-spin" /> : null}
              {savingProfile ? t.common.saving : t.common.save}
            </Button>
          </form>
        </Section>

        <div className="space-y-4">
          <Section icon={<KeyRound />} title={t.settings.security} text={t.settings.securityText}>
            <form onSubmit={onChangePassword} noValidate className="space-y-4">
              <Field label={t.settings.currentPassword} name="current" type="password" autoComplete="current-password" error={pwErrors["current"]} />
              <Field label={t.settings.newPassword} name="password" type="password" autoComplete="new-password" hint={t.auth.passwordHint} error={pwErrors["password"]} />
              <Field label={t.auth.confirmPassword} name="confirmPassword" type="password" autoComplete="new-password" error={pwErrors["confirmPassword"]} />
              <Button type="submit" disabled={savingPw}>
                {savingPw ? <Loader2 className="animate-spin" /> : null}
                {t.settings.changePassword}
              </Button>
            </form>
          </Section>

          <Section icon={<MonitorSmartphone />} title={t.settings.sessions} text={t.settings.sessionsText}>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" onClick={() => handleSignOut("local")}>
                <LogOut /> {t.settings.signOut}
              </Button>
              <Button
                variant="destructive"
                disabled={signingOutAll}
                onClick={async () => {
                  setSigningOutAll(true);
                  await handleSignOut("global");
                }}
              >
                {signingOutAll ? <Loader2 className="animate-spin" /> : <MonitorSmartphone />}
                {t.settings.signOutAll}
              </Button>
            </div>
          </Section>
        </div>
      </div>
    </AppShell>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/app/AuthLayout";
import { Field } from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { AuthError, updatePasswordFromRecovery } from "@/services/auth";
import { fieldErrors, newPasswordSchema } from "@/lib/validation";
import { t } from "@/i18n/pt-BR";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: t.reset.metaTitle },
      { name: "description", content: t.reset.metaDescription },
      { property: "og:title", content: t.reset.metaTitle },
      { property: "og:description", content: t.reset.metaDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "ok" | "invalid">("checking");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady("ok");
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session && isRecovery) setReady("ok");
      else if (!isRecovery) setReady((r) => (r === "ok" ? r : "invalid"));
    });
    const timer = window.setTimeout(() => setReady((r) => (r === "checking" ? "invalid" : r)), 4000);
    return () => {
      data.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = newPasswordSchema.safeParse({ password: fd.get("password"), confirmPassword: fd.get("confirmPassword") });
    setFormError(null);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setLoading(true);
    try {
      await updatePasswordFromRecovery(parsed.data.password);
      toast.success(t.reset.success);
      navigate({ to: "/inicio", replace: true });
    } catch (err) {
      setFormError(err instanceof AuthError && err.key === "weakPassword" ? t.auth.errors["weakPassword"] : t.reset.invalidLink);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">{t.reset.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t.reset.subtitle}</p>
      {ready === "checking" ? (
        <div className="grid place-items-center py-10"><Loader2 className="size-6 animate-spin text-primary-glow" /></div>
      ) : ready === "invalid" ? (
        <div className="mt-6 space-y-4">
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{t.reset.invalidLink}</p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/auth" search={{ mode: "recuperar" }}>{t.auth.recoverTitle}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <Field label={t.settings.newPassword} name="password" type="password" autoComplete="new-password" hint={t.auth.passwordHint} error={errors["password"]} />
          <Field label={t.auth.confirmPassword} name="confirmPassword" type="password" autoComplete="new-password" error={errors["confirmPassword"]} />
          {formError ? <p role="alert" className="text-sm text-destructive">{formError}</p> : null}
          <Button type="submit" variant="hero" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : null}
            {t.reset.submit}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

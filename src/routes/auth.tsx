import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/app/AuthLayout";
import { Field } from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { AuthError, requestPasswordReset, signIn, signUp } from "@/services/auth";
import { fieldErrors, safeRedirect, signInSchema, signUpSchema } from "@/lib/validation";
import { t } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";

type Mode = "entrar" | "criar" | "recuperar";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: Mode | undefined; redirect?: string | undefined } => {
    const m = search["mode"];
    const r = search["redirect"];
    return {
      mode: m === "criar" || m === "recuperar" || m === "entrar" ? m : undefined,
      redirect: typeof r === "string" ? r : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: t.auth.metaTitle },
      { name: "description", content: t.auth.metaDescription },
      { property: "og:title", content: t.auth.metaTitle },
      { property: "og:description", content: t.auth.metaDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function useRedirectTarget() {
  const { redirect } = Route.useSearch();
  if (!redirect) return "/inicio";
  try {
    const url = new URL(redirect, "http://local");
    return safeRedirect(url.pathname + url.search);
  } catch {
    return "/inicio";
  }
}

function AuthPage() {
  const search = Route.useSearch();
  const mode: Mode = search.mode ?? "entrar";
  const navigate = useNavigate();
  const target = useRedirectTarget();

  // Already signed in (or arriving from the confirmation link): go straight to the app.
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) navigate({ to: target, replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: target, replace: true });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [navigate, target]);

  return (
    <AuthLayout>
      {mode === "recuperar" ? (
        <RecoverForm />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-surface/80 p-1 ring-1 ring-border" role="tablist">
            {(["entrar", "criar"] as const).map((m) => (
              <Link
                key={m}
                to="/auth"
                search={{ mode: m, redirect: search.redirect }}
                role="tab"
                aria-selected={mode === m}
                className={cn(
                  "flex h-10 items-center justify-center rounded-lg text-sm font-medium transition-all duration-200",
                  mode === m ? "bg-primary text-primary-foreground shadow-glow" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {m === "entrar" ? t.auth.signInTab : t.auth.signUpTab}
              </Link>
            ))}
          </div>
          <div key={mode} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            {mode === "entrar" ? <SignInForm /> : <SignUpForm />}
          </div>
        </>
      )}
    </AuthLayout>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive animate-in fade-in">
      {message}
    </p>
  );
}

function SignInForm() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const target = useRedirectTarget();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signInSchema.safeParse({ identifier: fd.get("identifier"), password: fd.get("password") });
    setFormError(null);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setLoading(true);
    try {
      await signIn(parsed.data.identifier, parsed.data.password);
      navigate({ to: target, replace: true });
    } catch (err) {
      setFormError(err instanceof AuthError ? t.auth.errors[err.key] : t.common.genericError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="mb-2">
        <h1 className="text-2xl font-bold">{t.auth.signInTitle}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.auth.signInSubtitle}</p>
      </div>
      <Field label={t.auth.identifier} name="identifier" autoComplete="username" autoCapitalize="none" error={errors["identifier"]} />
      <Field label={t.auth.password} name="password" type="password" autoComplete="current-password" error={errors["password"]} />
      <div className="flex justify-end">
        <Link to="/auth" search={{ mode: "recuperar", redirect: search.redirect }} className="text-xs font-medium text-primary-glow hover:underline">
          {t.auth.forgot}
        </Link>
      </div>
      <FormError message={formError} />
      <Button type="submit" variant="hero" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : null}
        {t.auth.submitSignIn}
      </Button>
    </form>
  );
}

function SignUpForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({
      fullName: fd.get("fullName"),
      email: fd.get("email"),
      username: fd.get("username"),
      password: fd.get("password"),
      confirmPassword: fd.get("confirmPassword"),
    });
    setFormError(null);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setLoading(true);
    try {
      await signUp(parsed.data);
      setDone(true);
    } catch (err) {
      if (err instanceof AuthError && err.key === "usernameUnavailable") {
        setErrors({ username: t.auth.errors["usernameUnavailable"] });
      } else {
        setFormError(err instanceof AuthError ? t.auth.errors[err.key] : t.common.genericError);
      }
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center py-4 text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary-glow shadow-glow">
          <MailCheck className="size-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold">{t.auth.checkEmailTitle}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.auth.checkEmailText}</p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/auth" search={{ mode: "entrar" }}>{t.auth.backToSignIn}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="mb-2">
        <h1 className="text-2xl font-bold">{t.auth.signUpTitle}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.auth.signUpSubtitle}</p>
      </div>
      <Field label={t.auth.name} name="fullName" autoComplete="name" error={errors["fullName"]} />
      <Field label={t.auth.email} name="email" type="email" autoComplete="email" autoCapitalize="none" error={errors["email"]} />
      <Field label={t.auth.username} name="username" autoComplete="username" autoCapitalize="none" hint={t.auth.usernameHint} error={errors["username"]} />
      <Field label={t.auth.password} name="password" type="password" autoComplete="new-password" hint={t.auth.passwordHint} error={errors["password"]} />
      <Field label={t.auth.confirmPassword} name="confirmPassword" type="password" autoComplete="new-password" error={errors["confirmPassword"]} />
      <FormError message={formError} />
      <Button type="submit" variant="hero" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : null}
        {t.auth.submitSignUp}
      </Button>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        {t.auth.agree}{" "}
        <Link to="/termos" className="text-primary-glow hover:underline">{t.auth.terms}</Link> {t.auth.and}{" "}
        <Link to="/privacidade" className="text-primary-glow hover:underline">{t.auth.privacy}</Link>.
      </p>
    </form>
  );
}

function RecoverForm() {
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t.validation.email);
    setError(undefined);
    setLoading(true);
    await requestPasswordReset(email).catch(() => undefined);
    setLoading(false);
    setSent(true);
  }

  return (
    <div className="space-y-4">
      <Link to="/auth" search={{ mode: "entrar" }} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" /> {t.auth.backToSignIn}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{t.auth.recoverTitle}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.auth.recoverSubtitle}</p>
      </div>
      {sent ? (
        <p role="status" className="rounded-lg border border-border-strong bg-primary-soft px-3 py-3 text-sm text-foreground animate-in fade-in">
          {t.auth.recoverSent}
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field label={t.auth.email} name="email" type="email" autoComplete="email" autoCapitalize="none" error={error} />
          <Button type="submit" variant="hero" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : null}
            {t.auth.submitRecover}
          </Button>
        </form>
      )}
    </div>
  );
}

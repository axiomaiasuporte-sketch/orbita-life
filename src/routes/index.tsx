import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { t } from "@/i18n/pt-BR";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: t.landing.metaTitle },
      { name: "description", content: t.landing.metaDescription },
      { property: "og:title", content: t.landing.metaTitle },
      { property: "og:description", content: t.landing.metaDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURE_ICONS = [CalendarClock, Sparkles, ShieldCheck];

const PREVIEW = [
  { time: "09:15", title: "Bloco de foco", tag: "Trabalho", state: "done" },
  { time: "11:15", title: "Aprendizado", tag: "Estudos", state: "now" },
  { time: "12:30", title: "Almoço", tag: "Pausa", state: "next" },
  { time: "18:00", title: "Atividade física", tag: "Saúde", state: "later" },
] as const;

function Landing() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-aurora" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 grid-faint" aria-hidden="true" />

      <header className="pt-safe relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo animated />
        {signedIn ? (
          <Button asChild variant="glass" size="sm">
            <Link to="/inicio">{t.landing.openSpace}</Link>
          </Button>
        ) : (
          <Button asChild variant="glass" size="sm">
            <Link to="/auth" search={{ mode: "entrar" }}>{t.landing.signIn}</Link>
          </Button>
        )}
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-20">
        <section className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-primary-soft px-3 py-1 text-xs font-medium text-primary-glow">
            <span className="size-1.5 rounded-full bg-primary-glow animate-pulse-dot" />
            {t.landing.eyebrow}
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
            <span className="text-gradient">{t.landing.title}</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t.landing.subtitle}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {signedIn ? (
              <Button asChild variant="hero" size="lg">
                <Link to="/inicio">
                  {t.landing.openSpace} <ArrowRight />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="hero" size="lg">
                  <Link to="/auth" search={{ mode: "criar" }}>
                    {t.landing.start} <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/auth" search={{ mode: "criar" }}>{t.landing.createAccount}</Link>
                </Button>
              </>
            )}
          </div>
          <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-primary-glow" /> {t.landing.privacyNote}
          </p>
        </section>

        <section aria-hidden="true" className="animate-rise [animation-delay:150ms]">
          <div className="glass relative rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Hoje</p>
                <p className="font-display text-xl font-semibold">Terça, 11:32</p>
              </div>
              <div className="relative grid size-16 place-items-center rounded-full bg-primary-soft">
                <span className="font-display text-lg font-bold tabular text-primary-glow">62%</span>
              </div>
            </div>
            <ol className="mt-6 space-y-2">
              {PREVIEW.map((item) => (
                <li
                  key={item.time}
                  className={
                    item.state === "now"
                      ? "flex items-center gap-4 rounded-xl border border-border-strong bg-primary-soft px-4 py-3 shadow-glow"
                      : "flex items-center gap-4 rounded-xl border border-transparent px-4 py-3"
                  }
                >
                  <span className="w-12 text-sm font-medium tabular text-muted-foreground">{item.time}</span>
                  <span className={item.state === "done" ? "flex-1 text-sm text-muted-foreground line-through" : "flex-1 text-sm font-medium"}>
                    {item.title}
                  </span>
                  {item.state === "now" ? (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">{t.landing.previewNow}</span>
                  ) : item.state === "next" ? (
                    <span className="text-[11px] text-primary-glow">{t.landing.previewNext}</span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">{item.tag}</span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <section className="relative z-10 mx-auto grid max-w-6xl gap-4 px-5 pb-20 sm:grid-cols-3">
        {t.landing.features.map((f, i) => {
          const Icon = FEATURE_ICONS[i]!;
          return (
            <article key={f.title} className="surface-card surface-card-hover animate-rise p-6" style={{ animationDelay: `${250 + i * 80}ms` }}>
              <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary-glow">
                <Icon className="size-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </article>
          );
        })}
      </section>

      <footer className="pb-safe relative z-10 border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-muted-foreground sm:flex-row">
          <span>© 2026 {t.brand.name}</span>
          <div className="flex gap-5">
            <Link to="/privacidade" className="hover:text-foreground">{t.landing.footerPrivacy}</Link>
            <Link to="/termos" className="hover:text-foreground">{t.landing.footerTerms}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

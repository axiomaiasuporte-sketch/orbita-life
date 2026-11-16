import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";
import { t } from "@/i18n/pt-BR";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-aurora" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-2xl px-5 py-8">
        <Link to="/"><Logo /></Link>
        <article className="mt-12 animate-rise">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-xs text-muted-foreground">{t.legal.updated}</p>
          <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
            {children}
          </div>
        </article>
      </div>
    </div>
  );
}

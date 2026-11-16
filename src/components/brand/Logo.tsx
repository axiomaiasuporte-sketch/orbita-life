import { cn } from "@/lib/utils";
import { t } from "@/i18n/pt-BR";

/** Órbita monogram: a ring with an orbiting dot. */
export function LogoMark({ className, animated = false }: { className?: string | undefined; animated?: boolean | undefined }) {
  return (
    <span className={cn("relative inline-grid size-9 place-items-center rounded-xl bg-surface-raised ring-1 ring-border", className)} aria-hidden="true">
      <svg viewBox="0 0 64 64" className="size-[70%]">
        <defs>
          <linearGradient id="orbita-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--blue)" />
            <stop offset="1" stopColor="var(--blue-light)" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="17" fill="none" stroke="url(#orbita-ring)" strokeWidth="7" />
        <g className={animated ? "animate-orbit" : undefined} style={{ transformOrigin: "32px 32px" }}>
          <circle cx="49" cy="17" r="6" fill="var(--blue-white)" />
        </g>
      </svg>
    </span>
  );
}

export function Logo({ className, animated }: { className?: string | undefined; animated?: boolean | undefined }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark animated={animated} />
      <span className="font-display text-lg font-bold tracking-tight text-foreground">{t.brand.name}</span>
    </span>
  );
}

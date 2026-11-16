import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({ icon, title, text, action, className }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong/60 px-6 py-8 text-center", className)}>
      {icon ? <div className="mb-1 grid size-10 place-items-center rounded-full bg-primary-soft text-primary-glow [&_svg]:size-5">{icon}</div> : null}
      <p className="font-display text-sm font-semibold text-foreground">{title}</p>
      {text ? <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{text}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

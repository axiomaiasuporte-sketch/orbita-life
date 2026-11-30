import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, CalendarDays, Dumbbell, Home, LogOut, Settings, Sparkles, NotebookPen } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { signOut } from "@/services/auth";
import { t } from "@/i18n/pt-BR";

const NAV = [
  { to: "/inicio", label: t.nav.home, icon: Home },
  { to: "/rotina", label: "Minha rotina", icon: CalendarDays },
  { to: "/treinos", label: "Treinos", icon: Dumbbell },
  { to: "/anotacoes", label: "Anotações e diário", icon: NotebookPen },
  { to: "/estudos", label: "Estudos", icon: BookOpen },
  { to: "/assistente", label: "Personalizar espaço", icon: Sparkles },
  { to: "/configuracoes", label: t.nav.settings, icon: Settings },
] as const;

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async (scope: "local" | "global" = "local") => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut(scope);
    navigate({ to: "/auth", replace: true });
  };
}

export function AppShell({ children }: { children: ReactNode }) {
  const handleSignOut = useSignOut();
  return (
    <div className="relative min-h-dvh bg-background">
      <div className="pointer-events-none fixed inset-0 bg-aurora opacity-70" aria-hidden="true" />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 backdrop-blur-xl md:flex">
        <Link to="/inicio" className="px-2">
          <Logo />
        </Link>
        <nav className="mt-10 flex flex-1 flex-col gap-1" aria-label="Principal">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              activeProps={{ className: "bg-sidebar-accent text-foreground ring-1 ring-border" }}
            >
              <Icon className="size-[18px] transition-transform group-hover:scale-110" />
              {label}
            </Link>
          ))}
        </nav>
        <Button variant="ghost" className="justify-start" onClick={() => handleSignOut()}>
          <LogOut /> {t.nav.signOut}
        </Button>
      </aside>

      {/* Mobile top bar */}
      <header className="pt-safe sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/75 px-4 py-3 backdrop-blur-xl md:hidden">
        <Link to="/inicio">
          <Logo />
        </Link>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-28 pt-6 md:pb-12 md:pl-72 md:pr-8 md:pt-10">
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/85 backdrop-blur-xl md:hidden"
        aria-label="Principal"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors"
              activeProps={{ className: "text-primary-glow" }}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

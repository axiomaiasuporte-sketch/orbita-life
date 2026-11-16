import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-aurora" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 grid-faint" aria-hidden="true" />
      <div className="pt-safe pb-safe relative z-10 mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6">
        <Link to="/" className="self-start">
          <Logo animated />
        </Link>
        <div className="flex flex-1 items-center py-10">
          <div className="glass w-full animate-rise rounded-3xl p-6 sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

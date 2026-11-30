import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, Clock3, Dumbbell, ListChecks, Target } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { EmptyState } from "@/components/app/EmptyState";
import { ProgressRing } from "@/components/app/ProgressRing";
import { Skeleton } from "@/components/ui/skeleton";
import { meQuery } from "@/services/profile";
import { dayOverviewQuery, type WorkoutExercise } from "@/services/routine";
import { DEFAULT_TZ, greetingKey, locateBlocks, shortTime, timeToMinutes, zonedNow } from "@/lib/time";
import { t } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { title: t.home.metaTitle },
      { name: "description", content: t.home.metaDescription },
      { property: "og:title", content: t.home.metaTitle },
      { property: "og:description", content: t.home.metaDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    const tz = me.preferences?.timezone ?? DEFAULT_TZ;
    await context.queryClient.ensureQueryData(dayOverviewQuery(zonedNow(new Date(), tz).weekday));
  },
  pendingComponent: HomeSkeleton,
  component: HomePage,
});

function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function HomeSkeleton() {
  return (
    <AppShell>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-3 h-4 w-48" />
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-48 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </AppShell>
  );
}

function HomePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const tz = me.preferences?.timezone ?? DEFAULT_TZ;
  const now = useNow();
  const zoned = zonedNow(now, tz);
  const { data: day } = useSuspenseQuery(dayOverviewQuery(zoned.weekday));

  const { current, next, sorted } = useMemo(() => locateBlocks(day.blocks, zoned.minutes), [day.blocks, zoned.minutes]);

  const dayProgress = useMemo(() => {
    const firstBlock = sorted[0];
    const last = sorted.at(-1);
    if (!firstBlock || !last) return 0;
    const first = timeToMinutes(firstBlock.start_time);
    const end = last.end_time ? timeToMinutes(last.end_time) : timeToMinutes(last.start_time);
    if (end <= first) return 0;
    return Math.round(Math.max(0, Math.min(1, (zoned.minutes - first) / (end - first))) * 100);
  }, [sorted, zoned.minutes]);

  const name = me.profile.display_name || me.profile.full_name.split(" ")[0] || me.profile.username;
  const dateLabel = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(now);
  const timeLabel = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(now);
  const minutesToNext = next ? timeToMinutes(next.start_time) - zoned.minutes : null;

  return (
    <AppShell>
      <section className="animate-rise">
        <p className="text-sm capitalize text-muted-foreground">{dateLabel}</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">
          {t.home[greetingKey(zoned.minutes)]}, <span className="text-gradient">{name}</span>
        </h1>
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {/* Now / next */}
        <article className="surface-card animate-rise p-6 [animation-delay:60ms] lg:col-span-2">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-primary-glow">
                <span className="size-1.5 rounded-full bg-primary-glow animate-pulse-dot" /> {t.home.now} · <span className="tabular">{timeLabel}</span>
              </p>
              <h2 className="mt-2 truncate text-2xl font-bold">
                {current ? current.title : sorted.length === 0 ? t.home.nothingNow : next ? t.home.nothingNow : t.home.dayDone}
              </h2>
              {current ? (
                <p className="mt-1 text-sm tabular text-muted-foreground">
                  {shortTime(current.start_time)}
                  {current.end_time ? ` – ${shortTime(current.end_time)}` : ""}
                </p>
              ) : null}
              {next && minutesToNext !== null ? (
                <div className="mt-5 inline-flex items-center gap-3 rounded-xl border border-border bg-surface/60 px-4 py-2.5">
                  <Clock3 className="size-4 text-primary-glow" />
                  <span className="text-sm">
                    <span className="text-muted-foreground">{t.home.next}:</span> <span className="font-medium">{next.title}</span>{" "}
                    <span className="tabular text-primary-glow">{t.home.inMinutes(minutesToNext)}</span>
                  </span>
                </div>
              ) : null}
            </div>
            <ProgressRing value={dayProgress} size={112} stroke={9}>
              <div className="text-center">
                <span className="block font-display text-2xl font-bold tabular">{dayProgress}%</span>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{t.home.dayProgress}</span>
              </div>
            </ProgressRing>
          </div>
        </article>

        {/* Focus of the day */}
        <article className="surface-card animate-rise p-6 [animation-delay:120ms]">
          <CardTitle icon={<Target />} title={t.home.focusToday} />
          {day.focus.length === 0 ? (
            <EmptyState className="mt-4" icon={<Target />} title={t.home.emptyFocusTitle} text={t.home.emptyFocusText} />
          ) : (
            <ul className="mt-4 space-y-2">
              {day.focus.map((f) => (
                <li key={f.id} className="flex items-center gap-3 rounded-lg px-1 py-1.5 text-sm">
                  <span className="size-1.5 shrink-0 rounded-full bg-primary-glow" />
                  <span className="flex-1">{f.title}</span>
                  {f.at_time ? <span className="tabular text-xs text-muted-foreground">{shortTime(f.at_time)}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Routine timeline */}
        <article className="surface-card animate-rise p-6 [animation-delay:180ms] lg:col-span-2">
          <CardTitle icon={<ListChecks />} title={t.home.routineToday} />
          {sorted.length === 0 ? (
            <EmptyState className="mt-4" icon={<CalendarDays />} title={t.home.emptyRoutineTitle} text={t.home.emptyRoutineText} />
          ) : (
            <ol className="relative mt-5 space-y-1 before:absolute before:inset-y-2 before:left-[3.25rem] before:w-px before:bg-border">
              {sorted.map((b) => {
                const isNow = current?.id === b.id;
                const isPast = !isNow && timeToMinutes(b.start_time) < zoned.minutes;
                return (
                  <li
                    key={b.id}
                    className={cn(
                      "relative flex items-start gap-4 rounded-xl px-2 py-2.5 transition-colors",
                      isNow && "bg-primary-soft ring-1 ring-border-strong",
                    )}
                  >
                    <span className={cn("w-10 pt-0.5 text-xs font-medium tabular", isNow ? "text-primary-glow" : "text-muted-foreground")}>
                      {shortTime(b.start_time)}
                    </span>
                    <span
                      className={cn(
                        "relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-background",
                        isNow ? "bg-primary-glow animate-pulse-dot" : isPast ? "bg-muted-foreground/50" : "bg-border-strong",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-sm font-medium", isPast && "text-muted-foreground")}>{b.title}</p>
                      {b.items.length > 0 ? (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{b.items.join(" · ")}</p>
                      ) : null}
                    </div>
                    <span className="hidden text-[11px] text-muted-foreground sm:inline">{t.categories[b.category] ?? b.category}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </article>

        {/* Workout of the day */}
        <article className="surface-card animate-rise p-6 [animation-delay:240ms]">
          <CardTitle icon={<Dumbbell />} title={t.home.workoutToday} />
          {day.workouts.length === 0 ? (
            <EmptyState className="mt-4" icon={<Dumbbell />} title={t.home.emptyWorkoutTitle} text={t.home.emptyWorkoutText} />
          ) : (
            <div className="mt-4 space-y-4">
              {day.workouts.map((w) => {
                const exercises = (Array.isArray(w.exercises) ? w.exercises : []) as unknown as WorkoutExercise[];
                return (
                  <div key={w.id}>
                    <div className="flex items-baseline justify-between">
                      <p className="font-display text-lg font-semibold">{w.title}</p>
                      {w.at_time ? <span className="tabular text-xs text-muted-foreground">{shortTime(w.at_time)}</span> : null}
                    </div>
                    {exercises.length > 0 ? (
                      <ul className="mt-2 space-y-1.5">
                        {exercises.map((ex) => (
                          <li key={ex.name} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span className="size-1 rounded-full bg-primary-glow" />
                            <span className="text-foreground/90">{ex.name}</span>
                            {ex.optional ? <span className="text-[11px]">({t.home.optional})</span> : null}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>
    </AppShell>
  );
}

function CardTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-sm font-semibold">
      <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary-glow [&_svg]:size-4">{icon}</span>
      {title}
    </h2>
  );
}

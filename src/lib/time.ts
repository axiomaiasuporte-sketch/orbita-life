/** Time helpers. Times are rendered in the user's timezone (default America/Sao_Paulo). */
export const DEFAULT_TZ = "America/Sao_Paulo";

export type ZonedNow = { weekday: number; minutes: number; isoDate: string };

const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function zonedNow(date: Date, timeZone = DEFAULT_TZ): ZonedNow {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    weekday: WEEKDAY_INDEX[get("weekday")] ?? 0,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
    isoDate: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

/** "08:15:00" -> 495 */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** "08:15:00" -> "08:15" */
export function shortTime(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : "";
}

export type TimedBlock = { id: string; start_time: string; end_time: string | null };

/**
 * Current block = start <= now < end (blocks without end last until the next block starts).
 * Next block = first block starting after now.
 */
export function locateBlocks<T extends TimedBlock>(blocks: T[], nowMinutes: number) {
  const sorted = [...blocks].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));
  let current: T | null = null;
  let next: T | null = null;
  for (let i = 0; i < sorted.length; i++) {
    const b = sorted[i];
    if (!b) continue;
    const start = timeToMinutes(b.start_time);
    const following = sorted[i + 1];
    const end = b.end_time ? timeToMinutes(b.end_time) : following ? timeToMinutes(following.start_time) : 24 * 60;
    if (start <= nowMinutes && nowMinutes < end) current = b;
    if (start > nowMinutes && !next) next = b;
  }
  return { current, next, sorted };
}

export function greetingKey(minutes: number): "greetingMorning" | "greetingAfternoon" | "greetingEvening" {
  if (minutes >= 5 * 60 && minutes < 12 * 60) return "greetingMorning";
  if (minutes >= 12 * 60 && minutes < 18 * 60) return "greetingAfternoon";
  return "greetingEvening";
}

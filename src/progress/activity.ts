// Practice days, as GitHub's contribution graph: a day counts when at least one card was answered
// on it, in this browser's time zone. The answers come from this browser's log and, signed in, from
// the API (GET /api/activity), which keeps every answer of every device.
import type { ReviewEntry } from "./store";

/** Answers per day: { "2026-12-03": 42 }. */
export type Days = Record<string, number>;

export interface Streak {
  /** Days in a row up to today, or up to yesterday while today is still open. */
  current: number;
  longest: number;
  practicedToday: boolean;
  /** Days with practice in the graph's range. */
  activeDays: number;
}

export interface Cell {
  day: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar day of a moment, in this browser's time zone. */
export function dayOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon avoids the hour that daylight saving time adds or removes. */
const parseDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y!, m! - 1, d!, 12);
};

const addDays = (date: Date, n: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);

export function daysFromLog(log: ReviewEntry[]): Days {
  const days: Days = {};
  for (const r of log) {
    const day = dayOf(new Date(r.at));
    days[day] = (days[day] ?? 0) + 1;
  }
  return days;
}

/**
 * This browser's days with the API's. The API already holds what this browser sent, so a day keeps
 * the larger count, not the sum; this browser's answers not sent yet still count.
 */
export function mergeDays(local: Days, remote: Days): Days {
  const days: Days = { ...remote };
  for (const [day, n] of Object.entries(local)) days[day] = Math.max(n, days[day] ?? 0);
  return days;
}

export function levelOf(count: number): Cell["level"] {
  if (count <= 0) return 0;
  if (count < 10) return 1;
  if (count < 20) return 2;
  if (count < 40) return 3;
  return 4;
}

export function streakOf(days: Days, now: Date, weeks = WEEKS): Streak {
  const practiced = (d: Date) => (days[dayOf(d)] ?? 0) > 0;
  const practicedToday = practiced(now);

  let current = 0;
  for (let d = practicedToday ? parseDay(dayOf(now)) : addDays(now, -1); practiced(d); d = addDays(d, -1))
    current++;

  let longest = 0;
  let run = 0;
  let previous: Date | null = null;
  for (const day of Object.keys(days)
    .filter((k) => days[k]! > 0)
    .sort()) {
    const d = parseDay(day);
    run = previous && dayOf(addDays(previous, 1)) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = d;
  }

  const first = dayOf(gridStart(now, weeks));
  const today = dayOf(now);
  const activeDays = Object.keys(days).filter((k) => days[k]! > 0 && k >= first && k <= today).length;
  return { current, longest, practicedToday, activeDays };
}

export const WEEKS = 53;

/** The Sunday that opens the graph: `weeks` columns, the last one holding today. */
function gridStart(now: Date, weeks: number): Date {
  const today = parseDay(dayOf(now));
  return addDays(today, -today.getDay() - 7 * (weeks - 1));
}

/** The graph: one column per week (Sunday first), the last column ending on Saturday. */
export function grid(days: Days, now: Date, weeks = WEEKS): Cell[][] {
  const today = dayOf(now);
  const start = gridStart(now, weeks);
  const columns: Cell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const column: Cell[] = [];
    for (let d = 0; d < 7; d++) {
      const day = dayOf(addDays(start, w * 7 + d));
      const count = days[day] ?? 0;
      column.push({ day, count, level: levelOf(count), future: day > today });
    }
    columns.push(column);
  }
  return columns;
}

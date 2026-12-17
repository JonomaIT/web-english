// Practice days and the week's goal. A day counts when at least DAY_GOAL cards were answered on it, in
// this browser's time zone; the goal is WEEK_GOAL such days a week (Sunday to Saturday), so a busy day does not undo the week.
// The answers come from this browser's log and, signed in, from the API (GET /api/activity), which
// keeps every answer of every device.
import type { ReviewEntry } from "./store";

/** Cards to answer for a day to count. */
export const DAY_GOAL = 5;
/** Days that count, out of 7, for the week's goal. */
export const WEEK_GOAL = 5;

/** Answers per day: { "2026-12-03": 42 }. */
export type Days = Record<string, number>;

export interface Week {
  /** Sunday to Saturday: the day, its cards, and whether it met the goal. */
  days: { day: string; count: number; done: boolean; today: boolean; future: boolean }[];
  /** Days of this week that met the goal. */
  done: number;
  todayCount: number;
  /** Today already met the day's goal. */
  doneToday: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar day of a moment, in this browser's time zone. */
export function dayOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const addDays = (date: Date, n: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);

/** The Sunday of the week of `date`. */
const weekStart = (date: Date) => addDays(date, -date.getDay());

const metGoal = (count: number) => count >= DAY_GOAL;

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

export function weekOf(days: Days, now: Date): Week {
  const today = dayOf(now);
  const start = weekStart(now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = dayOf(addDays(start, i));
    const count = days[day] ?? 0;
    return { day, count, done: metGoal(count), today: day === today, future: day > today };
  });
  const todayCount = days[today] ?? 0;
  return { days: week, done: week.filter((d) => d.done).length, todayCount, doneToday: metGoal(todayCount) };
}

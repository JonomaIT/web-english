import { describe, expect, it } from "vitest";
import {
  DAY_GOAL,
  dayOf,
  daysFromLog,
  grid,
  levelOf,
  mergeDays,
  streakOf,
  weekOf,
  WEEK_GOAL,
  type Days,
} from "./activity";

// Local times: the days are this browser's, whatever the time zone of the machine running the tests.
const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);
const NOW = local(2026, 12, 3, 20); // a Thursday

const run = (lastDay: Date, n: number, count = DAY_GOAL): Days =>
  Object.fromEntries(
    Array.from({ length: n }, (_, i) => [dayOf(new Date(lastDay.getTime() - i * 86_400_000)), count]),
  );

describe("goals", () => {
  it("5 cards make a day; 5 such days make the week", () => {
    expect([DAY_GOAL, WEEK_GOAL]).toEqual([5, 5]);
  });
});

describe("practice days", () => {
  it("counts the answers of each local day", () => {
    const log = [
      { cardId: "a", rating: 3, at: local(2026, 12, 3, 0).toISOString() },
      { cardId: "b", rating: 3, at: local(2026, 12, 3, 23).toISOString() },
      { cardId: "a", rating: 1, at: local(2026, 12, 2, 23).toISOString() },
    ];
    expect(daysFromLog(log)).toEqual({ "2026-12-03": 2, "2026-12-02": 1 });
  });

  it("with the API's days, a day keeps the larger count (the API already has what was sent)", () => {
    expect(mergeDays({ "2026-12-03": 4, "2026-12-01": 2 }, { "2026-12-03": 10, "2026-11-30": 7 })).toEqual({
      "2026-12-03": 10,
      "2026-12-01": 2,
      "2026-11-30": 7,
    });
  });

  it("shades: none, short of the goal, then the goal met with more and more cards", () => {
    expect([0, 1, 4, 5, 14, 15, 29, 30, 200].map(levelOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe("week", () => {
  it("Sunday to Saturday; a day counts from 5 cards; today and the days after it are marked", () => {
    const week = weekOf(
      { "2026-11-29": 5, "2026-11-30": 4, "2026-12-01": 12, "2026-12-03": 3, "2026-11-28": 9 },
      NOW,
    );
    expect(week.days.map((d) => d.day)).toEqual([
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(week.days.map((d) => d.done)).toEqual([true, false, true, false, false, false, false]);
    expect(week.done).toBe(2); // Saturday the 28th is last week
    expect(week.todayCount).toBe(3);
    expect(week.days[4]).toMatchObject({ today: true, future: false });
    expect(week.days[5]).toMatchObject({ today: false, future: true });
  });

  it("a missed day does not undo the week", () => {
    const days = { ...run(local(2026, 12, 1), 3), "2026-12-03": 8 };
    expect(weekOf(days, NOW).done).toBe(4);
  });
});

describe("streak (the bonus)", () => {
  it("counts the days in a row that met the goal, up to today", () => {
    expect(streakOf(run(NOW, 4), NOW)).toMatchObject({ current: 4, longest: 4, doneToday: true });
  });

  it("today still open: the streak up to yesterday stays alive", () => {
    const yesterday = local(2026, 12, 2);
    expect(streakOf(run(yesterday, 3), NOW)).toMatchObject({ current: 3, doneToday: false });
  });

  it("a day short of the goal breaks it like a missed one; the longest run is kept", () => {
    const days = { ...run(local(2026, 11, 20), 6), ...run(NOW, 3), "2026-12-01": 4 };
    expect(streakOf(days, NOW)).toMatchObject({ current: 2, longest: 6, doneToday: true });
  });

  it("4 cards today do not count yet; days practiced counts the graph's range only", () => {
    const days = { ...run(local(2026, 12, 2), 2), "2026-12-03": 4, "2024-01-01": 9 };
    expect(streakOf(days, NOW)).toMatchObject({ current: 2, longest: 2, doneToday: false, activeDays: 2 });
  });
});

describe("graph", () => {
  it("53 weeks of 7 days, Sunday first, today in the last column and the days after it marked", () => {
    const columns = grid({ "2026-12-03": 25 }, NOW);
    expect(columns).toHaveLength(53);
    expect(columns.every((w) => w.length === 7)).toBe(true);
    const last = columns.at(-1)!;
    expect(last[0]!.day).toBe("2026-11-29"); // Sunday
    expect(last[4]).toMatchObject({ day: "2026-12-03", count: 25, level: 3, future: false });
    expect(last[5]).toMatchObject({ day: "2026-12-04", future: true });
    expect(columns[0]![0]!.day).toBe("2025-11-30"); // 52 weeks before
  });
});

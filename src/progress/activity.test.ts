import { describe, expect, it } from "vitest";
import { dayOf, daysFromLog, grid, levelOf, mergeDays, streakOf, type Days } from "./activity";

// Local times: the days are this browser's, whatever the time zone of the machine running the tests.
const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);
const NOW = local(2026, 12, 3, 20); // a Thursday

const run = (lastDay: Date, n: number, count = 5): Days =>
  Object.fromEntries(
    Array.from({ length: n }, (_, i) => [dayOf(new Date(lastDay.getTime() - i * 86_400_000)), count]),
  );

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

  it("levels: none, a few, more, many", () => {
    expect([0, 1, 9, 10, 19, 20, 39, 40, 200].map(levelOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe("streak", () => {
  it("counts the days in a row up to today", () => {
    expect(streakOf(run(NOW, 4), NOW)).toMatchObject({ current: 4, longest: 4, practicedToday: true });
  });

  it("today still open: the streak up to yesterday stays alive", () => {
    const yesterday = local(2026, 12, 2);
    expect(streakOf(run(yesterday, 3), NOW)).toMatchObject({ current: 3, practicedToday: false });
  });

  it("a day missed before yesterday ends it; the longest run is kept", () => {
    const days = { ...run(local(2026, 11, 20), 6), ...run(local(2026, 12, 1), 2) };
    expect(streakOf(days, NOW)).toMatchObject({ current: 0, longest: 6, practicedToday: false });
  });

  it("days with zero answers do not count; days practiced counts the graph's range only", () => {
    const days = { ...run(NOW, 2), "2026-12-01": 0, "2024-01-01": 9 };
    expect(streakOf(days, NOW)).toMatchObject({ current: 2, longest: 2, activeDays: 2 });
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

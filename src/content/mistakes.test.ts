import { describe, expect, it } from "vitest";
import { lessons, type Lesson } from "./content";
import { allMistakes, collectMistakes, fixKey, isAgain } from "./mistakes";

const lesson = (slug: string, date: string, more: Partial<Lesson>): Lesson => ({
  slug,
  kind: "class",
  title: slug,
  pdf: null,
  date,
  ...more,
});

describe("my mistakes (/mistakes)", () => {
  it("holds every correction, reading fix and sound of the reviewed classes, and nothing else", () => {
    const classes = lessons.filter((l) => l.kind === "class");
    const total = classes.reduce(
      (n, l) => n + (l.mistakes?.length ?? 0) + (l.reading?.length ?? 0) + (l.pronunciation?.length ?? 0),
      0,
    );
    expect(allMistakes).toHaveLength(total);
    expect(new Set(allMistakes.map((m) => m.key)).size).toBe(total);
    expect(allMistakes.every((m) => m.lesson.kind === "class")).toBe(true);
  });

  it("the same fix written a little differently is the same fix", () => {
    expect(fixKey("I was inspired by you.")).toBe(fixKey("i was inspired by you"));
    expect(fixKey("Café")).toBe("cafe");
  });

  it("again first (in my cards, or back in another class), then the newest class", () => {
    const old = lesson("class-a", "2026-11-01", {
      mistakes: [
        { said: "x", better: "Make some changes.", why: "", type: "word choice" },
        { said: "y", better: "One.", why: "", type: "grammar" },
      ],
      pronunciation: [{ word: "comfortable", heard: "com-for-table", tip: "" }],
    });
    const recent = lesson("class-b", "2026-12-01", {
      mistakes: [
        { said: "z", better: "Two.", why: "", type: "grammar" },
        { said: "w", better: "make some changes", why: "", type: "word choice" },
        { said: "k", better: "Known.", why: "", type: "grammar", known: true },
      ],
      reading: [{ said: "r", better: "Read.", why: "" }],
    });
    const list = collectMistakes([old, recent]);
    expect(list.map((m) => m.better)).toEqual([
      "make some changes",
      "Known.",
      "Make some changes.",
      "Two.",
      "Read.",
      "One.",
      "com-for-table",
    ]);
    expect(list.filter(isAgain)).toHaveLength(3);
    expect(list[0]!.repeats).toBe(2);
    expect(list.find((m) => m.part === "reading")!.kind).toBe("reading aloud");
    expect(list.find((m) => m.part === "pronunciation")!.kind).toBe("pronunciation");
  });

  it("a repeat counts classes, not lines of one class", () => {
    const one = lesson("class-a", "2026-11-01", {
      mistakes: [
        { said: "a", better: "Same.", why: "" },
        { said: "b", better: "same", why: "" },
      ],
    });
    expect(collectMistakes([one]).map((m) => m.repeats)).toEqual([1, 1]);
  });
});

import { describe, expect, it } from "vitest";
import { lessons, type Lesson } from "./content";
import {
  allMistakes,
  collectMistakes,
  countRules,
  fixKey,
  isAgain,
  isFrequent,
  ruleCounts,
} from "./mistakes";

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

describe("frequent mistakes (a rule I keep breaking)", () => {
  const rules = (...r: string[]) => ({ rules: r });

  it("a rule broken in 2 or more mistakes, in one class or many, tags all of them; once tags none", () => {
    const old = lesson("class-a", "2026-11-01", {
      mistakes: [
        { said: "a", better: "Try to wake up.", why: "", ...rules("to antes do verbo") },
        { said: "b", better: "Once.", why: "", ...rules("só uma vez") },
        { said: "c", better: "No rule.", why: "" },
      ],
    });
    const recent = lesson("class-b", "2026-12-01", {
      mistakes: [{ said: "d", better: "Going to take care.", why: "", ...rules("To antes do verbo") }],
      reading: [{ said: "e", better: "Need to go.", why: "", ...rules("to antes do verbo") }],
      pronunciation: [{ word: "screen", heard: "skin", tip: "", ...rules("o r do meio") }],
    });
    const list = collectMistakes([old, recent]);
    const by = (better: string) => list.find((m) => m.better === better)!;
    expect(countRules([old, recent]).get(fixKey("to antes do verbo"))).toBe(3);
    expect(
      [by("Try to wake up."), by("Going to take care."), by("Need to go.")].map((m) => m.frequent),
    ).toEqual([3, 3, 3]);
    expect(list.filter(isFrequent)).toHaveLength(3);
    expect(isFrequent(by("Once."))).toBe(false);
    expect(by("No rule.").frequent).toBe(0);
    expect(by("skin").frequent).toBe(1);
  });

  it("frequent first, the most broken rule first, then again, then the newest class", () => {
    const one = lesson("class-a", "2026-11-01", {
      mistakes: [
        { said: "a", better: "Plain.", why: "" },
        { said: "b", better: "Twice A.", why: "", ...rules("two") },
        { said: "c", better: "Known.", why: "", known: true },
        { said: "d", better: "Three A.", why: "", ...rules("three") },
      ],
    });
    const two = lesson("class-b", "2026-12-01", {
      mistakes: [
        { said: "e", better: "Twice B.", why: "", ...rules("two") },
        { said: "f", better: "Three B.", why: "", ...rules("three") },
        { said: "g", better: "Three C.", why: "", ...rules("three") },
      ],
    });
    expect(collectMistakes([one, two]).map((m) => m.better)).toEqual([
      "Three B.",
      "Three C.",
      "Three A.",
      "Twice B.",
      "Twice A.",
      "Known.",
      "Plain.",
    ]);
  });

  it("the same rule in one mistake counts once", () => {
    const one = lesson("class-a", "2026-11-01", {
      mistakes: [{ said: "a", better: "A.", why: "", ...rules("same", "Same") }],
    });
    expect(collectMistakes([one])[0]!.frequent).toBe(1);
  });

  it("the site's classes: every frequent mistake has a rule, and a class still pending is not counted", () => {
    for (const m of allMistakes.filter(isFrequent)) expect(m.rules.length, m.key).toBeGreaterThan(0);
    expect(allMistakes.filter(isFrequent).length).toBeGreaterThan(0);
    expect(ruleCounts).toEqual(countRules(lessons));
  });

  it("the site's classes: every grammar fix names the rule it breaks, so none is left out of the count", () => {
    for (const l of lessons.filter((x) => x.kind === "class"))
      for (const m of l.mistakes ?? [])
        if (m.type === "grammar") expect(m.rules?.length ?? 0, `${l.slug} ${m.said}`).toBeGreaterThan(0);
  });
});

describe('classes still to confirm (content/classes, "pending": true)', () => {
  const files = import.meta.glob<{ date: string; pending?: boolean }>("../../content/classes/*.json", {
    eager: true,
    import: "default",
  });

  it("stay off the site and out of the count; the confirmed ones are on it", () => {
    const slugs = new Set(lessons.map((l) => l.slug));
    const entries = Object.entries(files);
    expect(entries.length).toBeGreaterThan(0);
    for (const [path, meta] of entries) {
      const slug = `class-${path.split("/").pop()!.replace(".json", "")}`;
      expect(slugs.has(slug), slug).toBe(!meta.pending);
      if (meta.pending)
        expect(
          allMistakes.some((m) => m.lesson.slug === slug),
          slug,
        ).toBe(false);
    }
  });
});

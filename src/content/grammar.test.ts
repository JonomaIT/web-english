import { describe, expect, it } from "vitest";
import { band, conceptCardIds, concepts, grammar } from "./grammar";

describe("grammar", () => {
  it("lists the concepts weakest first, each with a unique slug", () => {
    const mastery = concepts.map((c) => c.mastery);
    expect(mastery).toEqual([...mastery].sort((a, b) => a - b));
    expect(new Set(concepts.map((c) => c.slug)).size).toBe(concepts.length);
    for (const c of concepts) {
      expect(c.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(c.mastery).toBeGreaterThanOrEqual(0);
      expect(c.mastery).toBeLessThanOrEqual(100);
    }
  });

  it("uses Preply's bands: 20% still needs practice, 24% is learning", () => {
    expect(band(0).label).toBe("Needs practice");
    expect(band(20).label).toBe("Needs practice");
    expect(band(24).label).toBe("Learning");
    expect(band(50).label).toBe("Learning");
    expect(band(51).label).toBe("Good");
    expect(band(81).label).toBe("Learned");
  });

  it("every card a concept names is a card of the site", () => {
    for (const c of concepts) expect(conceptCardIds(c)).toHaveLength(c.cards?.length ?? 0);
  });

  it("every mistake has a real date, what I said, the fix and why", () => {
    expect(grammar.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const m of concepts.flatMap((c) => c.mistakes)) {
      expect(m.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(new Date(m.date).getTime())).toBe(false);
      expect(m.said && m.better && m.why).toBeTruthy();
    }
  });
});

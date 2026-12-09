import { describe, expect, it } from "vitest";
import { BLANK, cardById, cards, lessons } from "./content";

describe("content (npm run content)", () => {
  it("every card has a unique id, Portuguese and English", () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
    for (const c of cards) {
      expect(c.pt.trim(), c.id).not.toBe("");
      expect(c.en.trim(), c.id).not.toBe("");
    }
  });

  it("every lesson item is a card", () => {
    for (const l of lessons)
      for (const it of l.items ?? []) expect(cardById.has(it.cardId), `${l.slug}: ${it.term}`).toBe(true);
  });

  it("a story's blanks in the text match its answer key", () => {
    for (const l of lessons.filter((x) => x.blanks)) {
      const numbers = (l.paragraphs ?? []).flatMap((p) => [...p.matchAll(BLANK)].map((m) => Number(m[1])));
      expect(numbers, l.slug).toEqual(l.blanks!.map((_, i) => i + 1));
    }
  });

  it("related lessons exist", () => {
    const slugs = new Set(lessons.map((l) => l.slug));
    for (const l of lessons)
      for (const r of l.related ?? []) expect(slugs.has(r), `${l.slug} → ${r}`).toBe(true);
  });

  it("a lesson never lists the same card twice", () => {
    for (const l of lessons) {
      const ids = (l.items ?? []).map((i) => i.cardId);
      expect(new Set(ids).size, l.slug).toBe(ids.length);
    }
  });

  it("a story in our own words shares the cards a class already has, instead of repeating them", () => {
    const story = lessons.find((l) => l.slug === "the-squiggly-career-creating-your-own-path")!;
    const ids = (story.items ?? []).map((i) => i.cardId);
    expect(ids).toHaveLength(8);
    const shared = ids.filter((id) => cardById.get(id)!.sources.some((s) => s.startsWith("class:")));
    expect(shared).toHaveLength(5); // pivot, constraint, out of reach, off the table, intrigued by
    for (const id of ids) expect(cardById.get(id)!.sources).toContain(`spoken-english:${story.slug}`);
  });

  it("career ladders and render: three meanings with examples, and the cards we had are shared", () => {
    const story = lessons.find((l) => l.slug === "career-ladders-and-the-three-meanings-of-render")!;
    expect(story.focus?.word).toBe("render");
    expect(story.focus?.senses).toHaveLength(3);
    for (const s of story.focus!.senses) expect(s.examples.length).toBeGreaterThan(0);
    const ids = (story.items ?? []).map((i) => i.cardId);
    expect(ids).toHaveLength(15);
    expect(new Set(ids).size).toBe(15);
    // cards we had, not new ones: climb the career ladder, conformity and redundant (the TED talk)
    // and inadequate (a class)
    const shared = ids.filter((id) => cardById.get(id)!.sources.length > 1);
    expect(shared).toHaveLength(4);
    for (const id of ids) expect(cardById.get(id)!.sources).toContain(`spoken-english:${story.slug}`);
  });

  it("every class has a date and complete fixes", () => {
    for (const l of lessons.filter((x) => x.kind === "class")) {
      expect(l.date, l.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const m of [...(l.mistakes ?? []), ...(l.reading ?? [])])
        for (const key of ["said", "better", "why"] as const)
          expect(m[key].trim(), `${l.slug}: ${m.said}`).not.toBe("");
    }
  });
});

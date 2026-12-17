// Every mistake of my reviewed classes in one list (/mistakes): the corrections, the reading fixes and
// the mispronounced words. Only what a class's review already holds: no candidate from a transcript.
import { lessons, type Lesson } from "./content";

export type MistakePart = "corrections" | "reading" | "pronunciation";

export interface MistakeEntry {
  key: string; // unique in the list
  kind: string; // the filter: grammar, word choice…, "reading aloud" or "pronunciation"
  part: MistakePart; // where it is on the class's page (#class-<part>)
  said: string; // pronunciation: the word
  better: string; // pronunciation: what it sounded like
  why: string;
  time?: string;
  known: boolean; // already in my cards
  repeats: number; // classes where the same fix shows up
  lesson: Lesson;
}

/** The same fix written a little differently is still the same fix. */
export const fixKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const PARTS: MistakePart[] = ["corrections", "reading", "pronunciation"];

/** Again first (already in my cards, or back in another class), then the newest class, in class order. */
export function collectMistakes(from: Lesson[]): MistakeEntry[] {
  const entries: (MistakeEntry & { match: string })[] = [];
  for (const lesson of from.filter((l) => l.kind === "class")) {
    (lesson.mistakes ?? []).forEach((m, i) =>
      entries.push({
        key: `${lesson.slug}:corrections:${i}`,
        kind: m.type ?? "other",
        part: "corrections",
        said: m.said,
        better: m.better,
        why: m.why,
        time: m.time,
        known: Boolean(m.known),
        repeats: 1,
        lesson,
        match: fixKey(m.better),
      }),
    );
    (lesson.reading ?? []).forEach((m, i) =>
      entries.push({
        key: `${lesson.slug}:reading:${i}`,
        kind: "reading aloud",
        part: "reading",
        said: m.said,
        better: m.better,
        why: m.why,
        time: m.time,
        known: Boolean(m.known),
        repeats: 1,
        lesson,
        match: fixKey(m.better),
      }),
    );
    (lesson.pronunciation ?? []).forEach((p, i) =>
      entries.push({
        key: `${lesson.slug}:pronunciation:${i}`,
        kind: "pronunciation",
        part: "pronunciation",
        said: p.word,
        better: p.heard,
        why: p.tip,
        known: false,
        repeats: 1,
        lesson,
        match: `${fixKey(p.word)}#sound`,
      }),
    );
  }

  const classesOf = new Map<string, Set<string>>();
  for (const e of entries) {
    const set = classesOf.get(e.match) ?? new Set<string>();
    set.add(e.lesson.slug);
    classesOf.set(e.match, set);
  }

  const order = new Map(entries.map((e, i) => [e.key, i]));
  return entries
    .map(({ match, ...e }) => ({ ...e, repeats: classesOf.get(match)?.size ?? 1 }))
    .sort((a, b) => {
      const again = Number(isAgain(b)) - Number(isAgain(a));
      if (again) return again;
      const date = (b.lesson.date ?? "").localeCompare(a.lesson.date ?? "");
      if (date) return date;
      const part = PARTS.indexOf(a.part) - PARTS.indexOf(b.part);
      return part || order.get(a.key)! - order.get(b.key)!;
    });
}

/** A mistake I keep making. */
export const isAgain = (e: MistakeEntry) => e.known || e.repeats > 1;

export const allMistakes = collectMistakes(lessons);

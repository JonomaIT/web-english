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
  rules: string[]; // the rules this mistake breaks ("to before a verb"…)
  frequent: number; // how many mistakes break the most broken of those rules, in every class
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

/** How many mistakes break each rule, in every class given (a rule written a little differently is the same rule). */
export function countRules(from: Lesson[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const lesson of from.filter((l) => l.kind === "class"))
    for (const m of [...(lesson.mistakes ?? []), ...(lesson.reading ?? []), ...(lesson.pronunciation ?? [])])
      for (const rule of new Set((m.rules ?? []).map(fixKey).filter(Boolean)))
        counts.set(rule, (counts.get(rule) ?? 0) + 1);
  return counts;
}

/** The count of the most broken of these rules: 2 or more is a mistake I keep making. */
export const frequency = (rules: string[] | undefined, counts: Map<string, number>) =>
  Math.max(0, ...(rules ?? []).map((r) => counts.get(fixKey(r)) ?? 0));

const PARTS: MistakePart[] = ["corrections", "reading", "pronunciation"];

/**
 * Frequent first (a rule I keep breaking, the most broken first), then again (already in my cards, or
 * the same fix back in another class), then the newest class, in class order.
 */
export function collectMistakes(from: Lesson[]): MistakeEntry[] {
  const counts = countRules(from);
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
        rules: m.rules ?? [],
        frequent: frequency(m.rules, counts),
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
        rules: m.rules ?? [],
        frequent: frequency(m.rules, counts),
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
        rules: p.rules ?? [],
        frequent: frequency(p.rules, counts),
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
  const rank = (e: MistakeEntry) => (isFrequent(e) ? e.frequent : 0);
  return entries
    .map(({ match, ...e }) => ({ ...e, repeats: classesOf.get(match)?.size ?? 1 }))
    .sort((a, b) => {
      const frequent = rank(b) - rank(a);
      if (frequent) return frequent;
      const again = Number(isAgain(b)) - Number(isAgain(a));
      if (again) return again;
      const date = (b.lesson.date ?? "").localeCompare(a.lesson.date ?? "");
      if (date) return date;
      const part = PARTS.indexOf(a.part) - PARTS.indexOf(b.part);
      return part || order.get(a.key)! - order.get(b.key)!;
    });
}

/** A rule I keep breaking: the same rule in 2 or more mistakes, in any class. */
export const isFrequent = (e: { frequent: number }) => e.frequent > 1;

/** A mistake I keep making. */
export const isAgain = (e: MistakeEntry) => e.known || e.repeats > 1;

export const allMistakes = collectMistakes(lessons);

/** The rules of every published class: the class page tags its frequent mistakes with them. */
export const ruleCounts = countRules(lessons);

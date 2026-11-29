// The site's content, built by scripts/import_content.py (npm run content) from the Obsidian quiz and
// the Spoken English folder, plus my classes (content/classes/). Never edited by hand: edit the sources and import again.
import cardsJson from "./cards.json";
import lessonsJson from "./lessons.json";

export interface Card {
  id: string; // hash of the English: the audio belongs to that exact sentence
  pt: string;
  en: string;
  notes: string[];
  sources: string[]; // "obsidian:<n>", "spoken-english:<lesson slug>" or "class:<lesson slug>"
  audio: boolean; // public/audio/cards/<id>.mp3 exists
}

export interface VocabularyItem {
  term: string;
  definition?: string;
  en: string;
  pt: string;
  cardId: string;
}

export interface Blank {
  answer: string;
  meaning: string;
}

/** In a class: something I said, and how to say it better. */
export interface Mistake {
  time?: string; // mm:ss in the recording
  type?: string; // grammar, word choice…
  said: string;
  better: string;
  why: string;
  known?: boolean; // a mistake I already have cards for: an alert, no new card
}

export interface Mispronounced {
  word: string;
  heard: string;
  tip: string;
}

/** In a class: something the teacher said that I didn't understand. */
export interface Missed {
  time?: string;
  what: string;
  meaning: string;
}

export interface Lesson {
  slug: string;
  kind: "story" | "vocabulary" | "class";
  title: string;
  pdf: string | null;
  paragraphs?: string[];
  audio?: { label: string; src: string }[];
  blanks?: Blank[];
  questions?: string[];
  items?: VocabularyItem[];
  related?: string[];
  // classes
  date?: string;
  summary?: string;
  note?: string;
  mistakes?: Mistake[];
  reading?: Mistake[];
  pronunciation?: Mispronounced[];
  missed?: Missed[];
  tips?: string[];
  homework?: string[];
}

export const cards: Card[] = cardsJson as Card[];
export const lessons: Lesson[] = lessonsJson as Lesson[];

export const cardById = new Map(cards.map((c) => [c.id, c]));
export const lessonBySlug = new Map(lessons.map((l) => [l.slug, l]));

export function sourceLabel(source: string): string {
  if (source.startsWith("obsidian:")) return "My sentences";
  const lesson = lessonBySlug.get(source.slice(source.indexOf(":") + 1));
  if (lesson) return lesson.title;
  return source.startsWith("class:") ? "My classes" : "Spoken English";
}

/** Where a lesson lives on the site: my classes have their own section. */
export const lessonPath = (l: Lesson) => (l.kind === "class" ? `/classes/${l.slug}` : `/lessons/${l.slug}`);

/** Cards a lesson teaches (its vocabulary items), in the lesson's order. */
export function lessonCardIds(lesson: Lesson): string[] {
  return (lesson.items ?? []).map((i) => i.cardId);
}

/** Blanks in a story are written "(n) __________" in the text. */
export const BLANK = /\((\d+)\)\s*_{3,}/g;

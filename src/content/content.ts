// The site's content, built by scripts/import_content.py (npm run content) from the Obsidian quiz and
// the Spoken English folder, plus my classes (content/classes/). Never edited by hand: edit the sources and import again.
// The grammar cards are the exception: content/grammar.json lists them, and they join the deck here.
import grammarJson from "../../content/grammar.json";
import cardsJson from "./cards.json";
import lessonsJson from "./lessons.json";

export interface Card {
  id: string; // hash of the English: the audio belongs to that exact sentence
  pt: string;
  en: string;
  notes: string[];
  sources: string[]; // "obsidian:<n>", "spoken-english:<slug>", "class:<slug>", "video:<slug>" or "grammar:<slug>"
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
  /** The rules it breaks, in a few words ("to before a verb"): the same rule twice is a frequent mistake. */
  rules?: string[];
}

export interface Mispronounced {
  word: string;
  heard: string;
  tip: string;
  rules?: string[];
}

/** In a class: something the teacher said that I didn't understand. */
export interface Missed {
  time?: string;
  what: string;
  meaning: string;
}

/** A video to study: a line of its transcript (seconds into the video). */
export interface TranscriptLine {
  start: number;
  end: number;
  speaker: string | null;
  text: string;
}

/** An expression of a video, underlined in its transcript wherever one of `match` appears. */
export interface Expression {
  term: string;
  match: string[];
  pt: string;
}

export interface VideoInfo {
  youtubeId: string;
  url: string;
  ted?: string;
  credit: string;
  license: string;
  duration: number; // seconds
}

export interface VideoSection {
  start: number;
  title: string;
  summary: string;
}

/** A story in our own words can study one word: each of its meanings, with examples. */
export interface WordFocus {
  word: string;
  senses: {
    meaning: string;
    examples: { en: string; plain?: string }[]; // plain: the same idea in simpler words
  }[];
}

export interface Lesson {
  slug: string;
  kind: "story" | "vocabulary" | "class" | "video";
  title: string;
  pdf: string | null;
  paragraphs?: string[];
  audio?: { label: string; src: string }[];
  blanks?: Blank[];
  questions?: string[];
  items?: VocabularyItem[];
  related?: string[];
  /** A story told in our own words: whose lesson it summarises. */
  credit?: string;
  focus?: WordFocus;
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
  // videos
  speakers?: string;
  video?: VideoInfo;
  sections?: VideoSection[];
  transcript?: TranscriptLine[];
  expressions?: Expression[];
  /** Portuguese gloss of each word of the transcript, by its lowercase form. */
  words?: Record<string, string>;
}

/** A card written for a grammar concept (content/grammar.json): its id is the same hash of the English. */
export interface GrammarCard {
  id: string;
  pt: string;
  en: string;
  note: string;
}

const grammarConcepts = (
  grammarJson.concepts as { slug: string; name: string; newCards?: GrammarCard[] }[]
).map((c) => ({ slug: c.slug, name: c.name, newCards: c.newCards ?? [] }));

const grammarCards: Card[] = grammarConcepts.flatMap((c) =>
  c.newCards.map((g) => ({
    id: g.id,
    pt: g.pt,
    en: g.en,
    notes: [g.note],
    sources: [`grammar:${c.slug}`],
    audio: false,
  })),
);

export const cards: Card[] = [...(cardsJson as Card[]), ...grammarCards];
export const lessons: Lesson[] = lessonsJson as Lesson[];

export const cardById = new Map(cards.map((c) => [c.id, c]));
export const lessonBySlug = new Map(lessons.map((l) => [l.slug, l]));

export function sourceLabel(source: string): string {
  if (source.startsWith("obsidian:")) return "My sentences";
  if (source.startsWith("grammar:")) {
    const slug = source.slice("grammar:".length);
    return grammarConcepts.find((c) => c.slug === slug)?.name ?? "Grammar";
  }
  const lesson = lessonBySlug.get(source.slice(source.indexOf(":") + 1));
  if (lesson) return lesson.title;
  if (source.startsWith("video:")) return "Videos";
  return source.startsWith("class:") ? "My classes" : "Spoken English";
}

/** Where a lesson lives on the site: my classes have their own section. */
export const lessonPath = (l: Lesson) => (l.kind === "class" ? `/classes/${l.slug}` : `/lessons/${l.slug}`);

/** A class's date as "25 Nov 2026". */
export function classDate(date: string | undefined): string {
  if (!date) return "class";
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Cards a lesson teaches (its vocabulary items), in the lesson's order. */
export function lessonCardIds(lesson: Lesson): string[] {
  return (lesson.items ?? []).map((i) => i.cardId);
}

/** Blanks in a story are written "(n) __________" in the text. */
export const BLANK = /\((\d+)\)\s*_{3,}/g;

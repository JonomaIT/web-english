// My grammar concepts as Preply measures them (content/grammar.json, copied from Preply by hand):
// how much of each I master, its recent mistakes and the cards that practise it. Weakest first.
import grammarJson from "../../content/grammar.json";
import { cards } from "./content";
import { fixKey } from "./mistakes";

export interface ConceptMistake {
  date: string; // YYYY-MM-DD
  said: string;
  better: string;
  why: string;
}

export interface Concept {
  slug: string;
  name: string;
  mastery: number; // 0 to 100, from Preply
  about?: string; // the rule, in Portuguese
  examples?: string[];
  cards?: string[]; // the English of the cards that practise it
  mistakes: ConceptMistake[];
}

export interface Grammar {
  source: string;
  updated: string; // YYYY-MM-DD
  scores: { grammar: number; vocabulary: number; conversation: number };
  concepts: Concept[];
}

export const grammar = grammarJson as Grammar;

/** Weakest first; the same mastery keeps the file's order. */
export const concepts: Concept[] = [...grammar.concepts].sort((a, b) => a.mastery - b.mastery);

export const conceptBySlug = new Map(concepts.map((c) => [c.slug, c]));

/** Preply's bands: needs practice (up to 20%), learning (up to 50%), good (up to 80%), learned. */
export function band(mastery: number): { label: string; level: 1 | 2 | 3 | 4 } {
  if (mastery <= 20) return { label: "Needs practice", level: 1 };
  if (mastery <= 50) return { label: "Learning", level: 2 };
  if (mastery <= 80) return { label: "Good", level: 3 };
  return { label: "Learned", level: 4 };
}

const cardByEnglish = new Map(cards.map((c) => [fixKey(c.en), c.id]));

/** The site's cards for a concept, in the concept's order; a sentence with no card is left out. */
export function conceptCardIds(concept: Concept): string[] {
  return (concept.cards ?? []).flatMap((en) => {
    const id = cardByEnglish.get(fixKey(en));
    return id ? [id] : [];
  });
}

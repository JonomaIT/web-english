// A video's transcript, ready to study: each line split into its expressions (underlined, one tap
// for the meaning), its words (one tap for the gloss) and the rest (punctuation, names, numbers).
import type { Expression, TranscriptLine } from "../content/content";

export type Piece =
  | { kind: "text"; text: string }
  | { kind: "word"; text: string; key: string }
  | { kind: "expression"; text: string; index: number };

const WORD = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

/** The gloss key of a word: lowercase, with a straight apostrophe. */
export const wordKey = (word: string) => word.toLowerCase().replace(/’/g, "'");

/** The words of `text`: glossed ones are pieces of their own, the rest stays text. */
function words(text: string, glossed: (key: string) => boolean): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    const key = wordKey(m[0]);
    if (!glossed(key)) continue;
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    out.push({ kind: "word", text: m[0], key });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/** A line as pieces. Where expressions overlap, the one found first in the line wins, then the longest. */
export function pieces(text: string, expressions: Expression[], glossed: (key: string) => boolean): Piece[] {
  const lower = text.toLowerCase();
  const found: { from: number; to: number; index: number }[] = [];
  expressions.forEach((e, index) => {
    for (const m of e.match) {
      let at = lower.indexOf(m.toLowerCase());
      while (at !== -1) {
        found.push({ from: at, to: at + m.length, index });
        at = lower.indexOf(m.toLowerCase(), at + 1);
      }
    }
  });
  found.sort((a, b) => a.from - b.from || b.to - b.from - (a.to - a.from));

  const out: Piece[] = [];
  let last = 0;
  for (const f of found) {
    if (f.from < last) continue; // inside an expression already taken
    out.push(...words(text.slice(last, f.from), glossed));
    out.push({ kind: "expression", text: text.slice(f.from, f.to), index: f.index });
    last = f.to;
  }
  out.push(...words(text.slice(last), glossed));
  return out.filter((p) => p.text !== "");
}

/** The line playing at `seconds`, or -1 before the first one. */
export function lineAt(lines: TranscriptLine[], seconds: number): number {
  let found = -1;
  for (let i = 0; i < lines.length && lines[i]!.start <= seconds; i++) found = i;
  return found;
}

export interface Turn {
  speaker: string | null;
  start: number;
  lines: number[];
}

/** The transcript as turns: consecutive lines of the same speaker. */
export function turns(lines: TranscriptLine[]): Turn[] {
  const out: Turn[] = [];
  lines.forEach((line, i) => {
    const current = out.at(-1);
    if (current && current.speaker === line.speaker) current.lines.push(i);
    else out.push({ speaker: line.speaker, start: line.start, lines: [i] });
  });
  return out;
}

export function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

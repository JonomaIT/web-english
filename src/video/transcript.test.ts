import { describe, expect, it } from "vitest";
import { lessons } from "../content/content";
import { formatTime, lineAt, pieces, turns, wordKey } from "./transcript";

const expressions = [
  { term: "climb the ladder", match: ["climb the ladder"], pt: "subir na carreira" },
  { term: "the ladder", match: ["the ladder"], pt: "a escada" },
  { term: "on track", match: ["on track"], pt: "no caminho certo" },
];
const glossed = (k: string) => ["we", "wanted", "to", "the", "ladder", "it's", "on"].includes(k);

describe("a transcript line as pieces", () => {
  it("expressions first (the longest where two start together), then glossed words, the rest as text", () => {
    expect(pieces("We wanted to climb the ladder, Sarah.", expressions, glossed)).toEqual([
      { kind: "word", text: "We", key: "we" },
      { kind: "text", text: " " },
      { kind: "word", text: "wanted", key: "wanted" },
      { kind: "text", text: " " },
      { kind: "word", text: "to", key: "to" },
      { kind: "text", text: " " },
      { kind: "expression", text: "climb the ladder", index: 0 },
      { kind: "text", text: ", Sarah." },
    ]);
  });

  it("matches ignore case and keep the line's own text; curly apostrophes look up the straight form", () => {
    const out = pieces("It’s On Track", expressions, glossed);
    expect(out[0]).toEqual({ kind: "word", text: "It’s", key: "it's" });
    expect(out.at(-1)).toEqual({ kind: "expression", text: "On Track", index: 2 });
    expect(wordKey("Don’t")).toBe("don't");
  });

  it("the text of the pieces is the line, unchanged", () => {
    const line = "And on the surface, everything seemed to be on track.";
    expect(
      pieces(line, expressions, glossed)
        .map((p) => p.text)
        .join(""),
    ).toBe(line);
  });
});

describe("following the video", () => {
  const lines = [
    { start: 13, end: 16, speaker: "Helen", text: "a" },
    { start: 16, end: 18, speaker: "Helen", text: "b" },
    { start: 18, end: 21, speaker: "Sarah", text: "c" },
    { start: 21, end: 24, speaker: "Helen", text: "d" },
  ];

  it("the line playing at a time", () => {
    expect([0, 13, 15.9, 16, 30].map((t) => lineAt(lines, t))).toEqual([-1, 0, 0, 1, 3]);
  });

  it("turns: consecutive lines of one speaker", () => {
    expect(turns(lines)).toEqual([
      { speaker: "Helen", start: 13, lines: [0, 1] },
      { speaker: "Sarah", start: 18, lines: [2] },
      { speaker: "Helen", start: 21, lines: [3] },
    ]);
  });

  it("times as m:ss", () => {
    expect([0, 13.16, 156.5, 571].map(formatTime)).toEqual(["0:00", "0:13", "2:36", "9:31"]);
  });
});

describe("the videos' content", () => {
  const videos = lessons.filter((l) => l.kind === "video");

  it("there is the TED talk, with its whole transcript in order", () => {
    expect(videos.length).toBeGreaterThan(0);
    for (const v of videos) {
      expect(v.video?.youtubeId, v.slug).toMatch(/^[\w-]{11}$/);
      const lines = v.transcript ?? [];
      expect(lines.length, v.slug).toBeGreaterThan(100);
      lines.forEach((l, i) => {
        expect(l.text.trim(), `${v.slug} #${i}`).not.toBe("");
        if (i > 0) expect(l.start, `${v.slug} #${i}`).toBeGreaterThanOrEqual(lines[i - 1]!.start);
      });
    }
  });

  it("the parts are in order and each starts with a line of the transcript", () => {
    for (const v of videos) {
      const starts = (v.transcript ?? []).map((l) => Math.floor(l.start));
      const sections = v.sections ?? [];
      sections.forEach((s, i) => {
        expect(starts, `${v.slug}: ${s.title}`).toContain(s.start);
        if (i > 0) expect(s.start, `${v.slug}: ${s.title}`).toBeGreaterThan(sections[i - 1]!.start);
      });
    }
  });

  it("every expression is found in the transcript and has its Portuguese", () => {
    for (const v of videos) {
      const text = (v.transcript ?? []).map((l) => l.text.toLowerCase()).join(" ");
      for (const e of v.expressions ?? []) {
        expect(e.pt.trim(), e.term).not.toBe("");
        for (const m of e.match) expect(text, `${v.slug}: ${m}`).toContain(m.toLowerCase());
      }
    }
  });

  it("every word of the transcript has its Portuguese, except names", () => {
    const names = new Set(["fleetwood", "mac", "michael", "microsoft", "mvf", "teixeira"]);
    for (const v of videos) {
      const words = v.words ?? {};
      for (const l of v.transcript ?? [])
        for (const m of l.text.matchAll(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)) {
          const key = wordKey(m[0]);
          if (!names.has(key) && !/^\d/.test(key)) expect(words[key], `${v.slug}: ${m[0]}`).toBeTruthy();
        }
    }
  });
});

// A video to study: the player, a map of its parts, and the whole transcript following the video.
// Tap a word for its Portuguese, or an underlined expression for its meaning; tap a time to jump.
import { useEffect, useMemo, useRef, useState } from "react";
import { playWord } from "../audio/speak";
import { Icon } from "../components/Icon";
import { Items } from "../components/Items";
import type { Lesson } from "../content/content";
import { formatTime, lineAt, pieces, turns, type Piece } from "../video/transcript";
import { useYouTube } from "../video/youtube";

type Selection =
  | { kind: "word"; key: string; text: string; line: number }
  | { kind: "expression"; index: number; text: string; line: number };

const cambridge = (word: string) =>
  `https://dictionary.cambridge.org/dictionary/english-portuguese/${encodeURIComponent(word)}`;

export function VideoLesson({ lesson }: { lesson: Lesson }) {
  const video = lesson.video!;
  const lines = useMemo(() => lesson.transcript ?? [], [lesson.transcript]);
  const expressions = useMemo(() => lesson.expressions ?? [], [lesson.expressions]);
  const glossary = useMemo(() => lesson.words ?? {}, [lesson.words]);
  const split = useMemo(
    () => lines.map((l) => pieces(l.text, expressions, (k) => k in glossary)),
    [lines, expressions, glossary],
  );
  const byTurn = useMemo(() => turns(lines), [lines]);

  const { mount, time, ready, seek } = useYouTube(video.youtubeId);
  const active = lineAt(lines, time);
  const [follow, setFollow] = useState(true);
  const [underline, setUnderline] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [selected, setSelected] = useState<Selection | null>(null);
  const lineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const transcriptRef = useRef<HTMLDivElement | null>(null);

  // While the video plays, the line being said stays in view. On wide screens the transcript scrolls
  // in its own box: only that box moves, never the page (else the page runs away under the player).
  useEffect(() => {
    if (!follow || hidden || active < 0) return;
    const line = lineRefs.current[active];
    const box = transcriptRef.current;
    if (!line) return;
    if (box && box.scrollHeight > box.clientHeight && getComputedStyle(box).overflowY !== "visible") {
      const offset = line.getBoundingClientRect().top - box.getBoundingClientRect().top;
      box.scrollTo?.({ top: box.scrollTop + offset - box.clientHeight / 2, behavior: "smooth" });
    } else {
      line.scrollIntoView?.({ block: "center", behavior: "smooth" });
    }
  }, [active, follow, hidden]);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const choose = (p: Piece, line: number) => {
    if (p.kind === "word") setSelected({ kind: "word", key: p.key, text: p.text, line });
    if (p.kind === "expression") setSelected({ kind: "expression", index: p.index, text: p.text, line });
  };
  const isSelected = (p: Piece, line: number) =>
    selected?.line === line &&
    ((p.kind === "word" && selected.kind === "word" && selected.text === p.text) ||
      (p.kind === "expression" && selected.kind === "expression" && selected.index === p.index));

  return (
    <div className="video-lesson">
      <div className="video-lesson__study">
        <div className="video-lesson__media">
          <div className="video-frame">
            <div ref={mount} className="video-frame__player" />
            {!ready ? (
              <a className="video-frame__fallback" href={video.url} target="_blank" rel="noreferrer">
                <Icon name="play" /> Watch on YouTube
              </a>
            ) : null}
          </div>
          <p className="hint video-credit">
            {video.credit} License {video.license}. <a href={video.url}>YouTube</a>
            {video.ted ? (
              <>
                {" · "}
                <a href={video.ted}>TED</a>
              </>
            ) : null}
          </p>

          {lesson.sections && lesson.sections.length > 0 ? (
            <section className="video-map" aria-labelledby="video-map-title">
              <h2 className="section__title section__title--sm" id="video-map-title">
                The talk, part by part
              </h2>
              <ol className="video-map__list">
                {lesson.sections.map((s) => (
                  <li key={s.start}>
                    <button type="button" className="time-btn mono" onClick={() => seek(s.start)}>
                      {formatTime(s.start)}
                    </button>
                    <div>
                      <p className="video-map__title">{s.title}</p>
                      <p className="video-map__summary">{s.summary}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <section className="video-lesson__transcript" aria-labelledby="transcript-title">
          <div className="transcript-tools">
            <h2 className="section__title section__title--sm" id="transcript-title">
              Transcript
            </h2>
            <label className="field field--check">
              <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
              Follow the video
            </label>
            <label className="field field--check">
              <input type="checkbox" checked={underline} onChange={(e) => setUnderline(e.target.checked)} />
              Underline expressions
            </label>
            <button className="btn btn--secondary" type="button" onClick={() => setHidden(!hidden)}>
              <Icon name="eye" /> {hidden ? "Show transcript" : "Hide transcript"}
            </button>
          </div>
          <p className="hint">
            Tap a word for its Portuguese, an underlined expression for its meaning, a time to jump there.
          </p>

          {hidden ? (
            <p className="hint transcript-hidden">
              Transcript hidden: listen and follow the ideas, then show it again to check.
            </p>
          ) : (
            <div ref={transcriptRef} className={`transcript${underline ? " transcript--underline" : ""}`}>
              {byTurn.map((turn) => (
                <div key={turn.start} className="turn">
                  <button type="button" className="time-btn mono" onClick={() => seek(turn.start)}>
                    {formatTime(turn.start)}
                    {turn.speaker ? ` · ${turn.speaker}` : ""}
                  </button>
                  <p className="turn__text">
                    {turn.lines.map((i) => (
                      <span
                        key={i}
                        ref={(el) => {
                          lineRefs.current[i] = el;
                        }}
                        className={`line${i === active ? " is-active" : ""}`}
                      >
                        {split[i]!.map((p, j) =>
                          p.kind === "text" ? (
                            <span key={j}>{p.text}</span>
                          ) : (
                            <button
                              key={j}
                              type="button"
                              className={`${p.kind === "expression" ? "expr" : "word"}${isSelected(p, i) ? " is-selected" : ""}`}
                              onClick={() => choose(p, i)}
                            >
                              {p.text}
                            </button>
                          ),
                        )}{" "}
                      </span>
                    ))}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {selected ? (
        <aside className="gloss card" aria-label="Translation" aria-live="polite">
          <div className="gloss__head">
            <p className="gloss__term">
              {selected.kind === "expression" ? expressions[selected.index]!.term : selected.text}
            </p>
            <button className="icon-btn" type="button" onClick={() => setSelected(null)} aria-label="Close">
              ×
            </button>
          </div>
          <p className="gloss__pt">
            {selected.kind === "expression" ? expressions[selected.index]!.pt : glossary[selected.key]}
          </p>
          <div className="gloss__actions">
            <button className="link-btn" type="button" onClick={() => playWord(selected.text)}>
              <Icon name="volume" size={16} /> Hear it
            </button>
            <button className="link-btn" type="button" onClick={() => seek(lines[selected.line]!.start)}>
              <Icon name="play" size={16} /> Play from here
            </button>
            {selected.kind === "word" ? (
              <a className="link-btn" href={cambridge(selected.key)} target="_blank" rel="noreferrer">
                Cambridge dictionary
              </a>
            ) : null}
          </div>
        </aside>
      ) : null}

      {lesson.items && lesson.items.length > 0 ? (
        <section className="section section--tight video-lesson__cards">
          <h2 className="section__title section__title--sm">Cards from this talk</h2>
          <Items items={lesson.items} />
        </section>
      ) : null}
    </div>
  );
}

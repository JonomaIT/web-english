// Every mistake of my reviewed classes in one place: the ones I keep making first (a rule I keep breaking,
// then a fix I already had), a filter by kind, a search, and a practice mode that hides the fix until I say it.
import { useId, useMemo, useState } from "react";
import { Link } from "react-router";
import { FrequentTag, Rules } from "../components/FrequentTag";
import { Icon } from "../components/Icon";
import { classDate, lessonPath } from "../content/content";
import { allMistakes, isAgain, isFrequent, type MistakeEntry } from "../content/mistakes";

const AGAIN = "again";
const FREQUENT = "frequent";

const KINDS = [...new Set(allMistakes.map((m) => m.kind))];
const AGAIN_COUNT = allMistakes.filter(isAgain).length;
const FREQUENT_COUNT = allMistakes.filter(isFrequent).length;
const CLASS_COUNT = new Set(allMistakes.map((m) => m.lesson.slug)).size;
const SOUNDS = allMistakes.filter((m) => m.part === "pronunciation").length;

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function MistakesPage() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<string | null>(null);
  // Try first: the fix stays hidden until asked for.
  const [hidden, setHidden] = useState(false);

  const shown = useMemo(() => {
    const q = normalize(query.trim());
    return allMistakes.filter((m) => {
      if (kind === AGAIN && !isAgain(m)) return false;
      if (kind === FREQUENT && !isFrequent(m)) return false;
      if (kind && kind !== AGAIN && kind !== FREQUENT && m.kind !== kind) return false;
      return !q || normalize(`${m.said} ${m.better} ${m.why} ${m.rules.join(" ")}`).includes(q);
    });
  }, [query, kind]);

  return (
    <>
      <div className="section__head">
        <span className="eyebrow">Mistakes</span>
        <h1 className="page-title">My mistakes</h1>
        <p className="lead">
          Every mistake from my reviewed classes, in one place: what I said and how to say it. The ones I keep
          making come first.
        </p>
        {allMistakes.length > 0 ? (
          <p className="hint mono">
            {plural(allMistakes.length - SOUNDS, "fix", "fixes")} · {plural(SOUNDS, "sound")} ·{" "}
            {plural(CLASS_COUNT, "class", "classes")}
          </p>
        ) : null}
      </div>

      {allMistakes.length === 0 ? (
        <p className="muted">No class reviewed yet.</p>
      ) : (
        <>
          <div className="toolbar">
            <input
              className="search"
              type="search"
              name="q"
              autoComplete="off"
              spellCheck={false}
              placeholder="Search a word or a fix…"
              aria-label="Search the mistakes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              className="btn btn--secondary"
              type="button"
              aria-pressed={hidden}
              onClick={() => setHidden(!hidden)}
            >
              <Icon name="eye" /> {hidden ? "Show the fixes" : "Hide the fixes (practice)"}
            </button>
          </div>
          <div className="toolbar">
            <div className="segmented" role="group" aria-label="Filter the mistakes">
              <button type="button" aria-pressed={kind === null} onClick={() => setKind(null)}>
                All
              </button>
              {FREQUENT_COUNT > 0 ? (
                <button type="button" aria-pressed={kind === FREQUENT} onClick={() => setKind(FREQUENT)}>
                  <span aria-hidden="true">⚠ </span>Frequente ({FREQUENT_COUNT})
                </button>
              ) : null}
              {AGAIN_COUNT > 0 ? (
                <button type="button" aria-pressed={kind === AGAIN} onClick={() => setKind(AGAIN)}>
                  again ({AGAIN_COUNT})
                </button>
              ) : null}
              {KINDS.map((k) => (
                <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                  {k}
                </button>
              ))}
            </div>
          </div>
          <p className="hint" aria-live="polite">
            {shown.length === allMistakes.length
              ? plural(shown.length, "mistake")
              : `${shown.length} of ${plural(allMistakes.length, "mistake")}`}
          </p>
          {shown.length === 0 ? (
            <p className="muted">No mistake matches.</p>
          ) : (
            <ol className="mistakes" role="list" aria-label="Mistakes">
              {shown.map((m) => (
                <Entry key={`${m.key}-${hidden}`} mistake={m} hidden={hidden} />
              ))}
            </ol>
          )}
        </>
      )}
    </>
  );
}

function Entry({ mistake: m, hidden }: { mistake: MistakeEntry; hidden: boolean }) {
  const [open, setOpen] = useState(!hidden);
  const fixId = useId();
  const sound = m.part === "pronunciation";
  const where = `${classDate(m.lesson.date)}${m.time ? ` · ${m.time}` : ""}`;
  return (
    <li className="mistake">
      <p className="mistake__meta mono">
        {m.kind}
        <FrequentTag count={m.frequent} />
        {m.known ? <span className="badge badge--known">Again · already in my cards</span> : null}
        {m.repeats > 1 ? <span className="badge badge--known">Again · in {m.repeats} classes</span> : null}
      </p>
      {sound ? (
        <p className="mistake__better">
          <span className="mistake__tag">Say</span> {m.said}
        </p>
      ) : (
        <p className="mistake__said">
          <span className="mistake__tag">Said</span> {m.said}
        </p>
      )}
      {/* In practice the button stays where it is after a reveal, so the keyboard focus is not lost. */}
      {hidden ? (
        <button
          type="button"
          className="link-btn"
          aria-expanded={open}
          aria-controls={fixId}
          onClick={() => setOpen(!open)}
        >
          <Icon name="eye" size={16} />{" "}
          {open ? "Hide the fix" : sound ? "Say it, then reveal" : "Say it better, then reveal"}
        </button>
      ) : null}
      <div className="mistake__fix" id={fixId} hidden={!open}>
        {open ? (
          <>
            {sound ? (
              <p className="mistake__heard">sounded like “{m.better}”</p>
            ) : (
              <p className="mistake__better">
                <span className="mistake__tag">Better</span> {m.better}
              </p>
            )}
            <p className="mistake__why">{m.why}</p>
            <Rules rules={m.rules} />
          </>
        ) : null}
      </div>
      <p className="mistake__from">
        <Link to={`${lessonPath(m.lesson)}#class-${m.part}`}>Class of {where}</Link>
      </p>
    </li>
  );
}

// A class of mine, reviewed from its recording: what I said and how to say it better, what I misread
// and mispronounced, what I didn't understand, the teacher's tips. The class's vocabulary are cards.
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import { Items } from "../components/Items";
import { FrequentTag, Rules } from "../components/FrequentTag";
import { Icon } from "../components/Icon";
import type { Lesson, Mistake } from "../content/content";
import { frequency, ruleCounts } from "../content/mistakes";

// Filter for the mistakes I keep making: they already have cards, so the class only alerts.
const KNOWN = "again";

// `what` names what the practice button hides: the page has two lists of fixes.
function Mistakes({ mistakes, label, what }: { mistakes: Mistake[]; label: string; what: string }) {
  const types = useMemo(
    () => [...new Set(mistakes.map((m) => m.type).filter(Boolean))] as string[],
    [mistakes],
  );
  const [type, setType] = useState<string | null>(null);
  // Try first: the better version stays hidden until asked for.
  const [hidden, setHidden] = useState(false);
  const known = mistakes.filter((m) => m.known).length;
  const shown =
    type === KNOWN
      ? mistakes.filter((m) => m.known)
      : type
        ? mistakes.filter((m) => m.type === type)
        : mistakes;
  return (
    <>
      <div className="toolbar">
        {types.length > 1 ? (
          <div className="segmented" role="group" aria-label={`Filter ${label}`}>
            <button type="button" aria-pressed={type === null} onClick={() => setType(null)}>
              All
            </button>
            {types.map((t) => (
              <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>
                {t}
              </button>
            ))}
            {known > 0 ? (
              <button type="button" aria-pressed={type === KNOWN} onClick={() => setType(KNOWN)}>
                again ({known})
              </button>
            ) : null}
          </div>
        ) : null}
        <button
          className="btn btn--secondary"
          type="button"
          aria-pressed={hidden}
          onClick={() => setHidden(!hidden)}
        >
          <Icon name="eye" /> {hidden ? `Show the ${what}` : `Hide the ${what} (practice)`}
        </button>
      </div>
      <ol className="mistakes" role="list">
        {shown.map((m, i) => (
          <Fix key={`${m.time ?? ""}-${i}-${hidden}`} mistake={m} hidden={hidden} />
        ))}
      </ol>
    </>
  );
}

function Fix({ mistake: m, hidden }: { mistake: Mistake; hidden: boolean }) {
  const [open, setOpen] = useState(!hidden);
  return (
    <li className="mistake">
      <p className="mistake__meta mono">
        {[m.time, m.type].filter(Boolean).join(" · ")}
        <FrequentTag count={frequency(m.rules, ruleCounts)} />
        {m.known ? <span className="badge badge--known">Again · already in my cards</span> : null}
      </p>
      <p className="mistake__said">
        <span className="mistake__tag">Said</span> {m.said}
      </p>
      {open ? (
        <>
          <p className="mistake__better">
            <span className="mistake__tag">Better</span> {m.better}
          </p>
          <p className="mistake__why">{m.why}</p>
          <Rules rules={m.rules} />
        </>
      ) : (
        <button type="button" className="link-btn" onClick={() => setOpen(true)}>
          <Icon name="eye" size={16} /> Say it better, then reveal
        </button>
      )}
    </li>
  );
}

export function ClassReview({ lesson }: { lesson: Lesson }) {
  const { hash } = useLocation();
  // My mistakes (/mistakes) link to a part of the class: #class-corrections, #class-reading…
  useEffect(() => {
    if (!hash.startsWith("#class-")) return;
    document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: "start" });
  }, [hash]);

  // A long page: a menu to jump to each part of the class.
  const sections = [
    { id: "corrections", label: "Corrections", has: lesson.mistakes?.length },
    { id: "reading", label: "Reading", has: lesson.reading?.length },
    { id: "pronunciation", label: "Pronunciation", has: lesson.pronunciation?.length },
    { id: "tips", label: "Tips", has: lesson.tips?.length },
    { id: "cards", label: "Cards", has: lesson.items?.length },
  ].filter((s) => s.has);
  return (
    <>
      {sections.length > 1 ? (
        <nav className="class-nav" aria-label="Sections of this class">
          {sections.map((s) => (
            <a key={s.id} href={`#class-${s.id}`}>
              {s.label}
            </a>
          ))}
        </nav>
      ) : null}

      {lesson.note ? <p className="hint">{lesson.note}</p> : null}

      {lesson.mistakes && lesson.mistakes.length > 0 ? (
        <section id="class-corrections" className="section section--tight">
          <h2 className="section__title section__title--sm">
            What I said, and how to say it ({lesson.mistakes.length})
          </h2>
          <Mistakes mistakes={lesson.mistakes} label="mistakes" what="corrections" />
        </section>
      ) : null}

      {lesson.reading && lesson.reading.length > 0 ? (
        <section id="class-reading" className="section section--tight">
          <h2 className="section__title section__title--sm">Reading aloud ({lesson.reading.length})</h2>
          <Mistakes mistakes={lesson.reading} label="reading" what="reading fixes" />
        </section>
      ) : null}

      {lesson.pronunciation && lesson.pronunciation.length > 0 ? (
        <section id="class-pronunciation" className="section section--tight">
          <h2 className="section__title section__title--sm">Pronunciation</h2>
          <ul className="mistakes" role="list">
            {lesson.pronunciation.map((p) => (
              <li key={p.word} className="mistake">
                {frequency(p.rules, ruleCounts) > 1 ? (
                  <p className="mistake__meta mono">
                    <FrequentTag count={frequency(p.rules, ruleCounts)} />
                  </p>
                ) : null}
                <p className="mistake__better">
                  {p.word} <span className="mistake__heard">sounded like “{p.heard}”</span>
                </p>
                <p className="mistake__why">{p.tip}</p>
                <Rules rules={p.rules} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {lesson.missed && lesson.missed.length > 0 ? (
        <section className="section section--tight">
          <h2 className="section__title section__title--sm">What I didn&apos;t understand</h2>
          <ol className="mistakes" role="list">
            {lesson.missed.map((m) => (
              <li key={m.what} className="mistake">
                {m.time ? <p className="mistake__meta mono">{m.time}</p> : null}
                <p className="mistake__better">{m.what}</p>
                <p className="mistake__why">{m.meaning}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {lesson.tips && lesson.tips.length > 0 ? (
        <section id="class-tips" className="section section--tight">
          <h2 className="section__title section__title--sm">Teacher&apos;s tips</h2>
          <ul className="questions">
            {lesson.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {lesson.homework && lesson.homework.length > 0 ? (
        <section className="section section--tight">
          <h2 className="section__title section__title--sm">Homework</h2>
          <ul className="questions">
            {lesson.homework.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {lesson.items && lesson.items.length > 0 ? (
        <section id="class-cards" className="section section--tight">
          <h2 className="section__title section__title--sm">The class&apos;s vocabulary, as cards</h2>
          <Items items={lesson.items} />
        </section>
      ) : null}
    </>
  );
}

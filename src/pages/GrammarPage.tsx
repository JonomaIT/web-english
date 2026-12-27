// My grammar concepts from Preply (/grammar), weakest first, and one concept (/grammar/:slug): the rule,
// examples, a practice of its recent mistakes (the fix stays hidden until I say it), then its cards to review.
// With no mistake to practise, the cards come right after the rule.
import { useId, useState } from "react";
import { Link, useParams } from "react-router";
import { Icon } from "../components/Icon";
import { classDate } from "../content/content";
import {
  band,
  conceptBySlug,
  conceptCardIds,
  concepts,
  grammar,
  type Concept,
  type ConceptMistake,
} from "../content/grammar";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function GrammarPage() {
  const { slug } = useParams();
  if (slug === undefined) return <ConceptList />;
  const concept = conceptBySlug.get(slug);
  if (!concept)
    return (
      <div className="section__head">
        <span className="eyebrow">Grammar</span>
        <h1 className="page-title">Concept not found</h1>
        <p className="lead">
          <Link to="/grammar">See every concept</Link>
        </p>
      </div>
    );
  return <ConceptView concept={concept} />;
}

function Meter({ value }: { value: number }) {
  const { level } = band(value);
  return (
    <span className={`meter meter--${level}`} aria-hidden="true">
      <span className="meter__fill" style={{ width: `${Math.max(value, 2)}%` }} />
    </span>
  );
}

function ConceptList() {
  const weakest = concepts[0];
  const { scores } = grammar;
  return (
    <>
      <div className="section__head">
        <span className="eyebrow">Grammar</span>
        <h1 className="page-title">
          Grammar to <span className="gradient-text">practise</span>
        </h1>
        <p className="lead">
          The grammar concepts {grammar.source} measures in my classes, the weakest first. Pick one: read the
          rule, fix my own mistakes out loud, then review its cards.
        </p>
        <p className="hint mono">
          {grammar.source} · grammar {scores.grammar}/100 · vocabulary {scores.vocabulary}/100 · conversation{" "}
          {scores.conversation}/100 · updated {classDate(grammar.updated)}
        </p>
      </div>
      {weakest ? (
        <div className="actions">
          <Link className="btn btn--primary" to={`/grammar/${weakest.slug}`}>
            Practise {weakest.name.toLowerCase()}
          </Link>
        </div>
      ) : null}
      <ol className="concepts" role="list" aria-label="Grammar concepts">
        {concepts.map((c) => {
          const cardCount = conceptCardIds(c).length;
          return (
            <li key={c.slug}>
              <Link className="concept-row" to={`/grammar/${c.slug}`}>
                <span className="concept-row__name">{c.name}</span>
                <span className="concept-row__meta mono">
                  {band(c.mastery).label}
                  {c.mistakes.length > 0 ? ` · ${plural(c.mistakes.length, "mistake")}` : ""}
                  {cardCount > 0 ? ` · ${plural(cardCount, "card")}` : ""}
                </span>
                <span className="concept-row__score mono">
                  <Meter value={c.mastery} />
                  {c.mastery}%
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** What to do after the practice, or instead of it. */
function nextStep(practice: boolean, hasCards: boolean): string {
  if (practice)
    return hasCards
      ? "Said them all? Now review the cards of this concept."
      : "Said them all? This concept has no cards yet.";
  return hasCards
    ? `No recent mistake of mine on ${grammar.source}: go straight to the cards.`
    : `No recent mistake of mine on ${grammar.source}, and no cards yet.`;
}

function ConceptView({ concept: c }: { concept: Concept }) {
  const ids = conceptCardIds(c);
  const practice = c.mistakes.length > 0;
  const { label } = band(c.mastery);
  return (
    <>
      <div className="section__head">
        <span className="eyebrow">
          <Link to="/grammar">Grammar</Link> · {label}
        </span>
        <h1 className="page-title">{c.name}</h1>
        <p className="concept-score mono">
          <Meter value={c.mastery} />
          {c.mastery}% mastered on {grammar.source}
        </p>
      </div>

      {c.about || c.examples?.length ? (
        <section className="card concept-about" aria-labelledby="concept-about">
          <h2 id="concept-about" className="section__title section__title--sm">
            The rule
          </h2>
          {c.about ? <p lang="pt-BR">{c.about}</p> : null}
          {c.examples?.length ? (
            <ul className="concept-about__examples" role="list">
              {c.examples.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {practice ? (
        <section className="section section--tight" aria-labelledby="concept-mistakes">
          <div className="section__head">
            <h2 id="concept-mistakes" className="section__title">
              Fix my mistakes
            </h2>
            <p className="hint">Read what I said, say it better out loud, then reveal the fix.</p>
          </div>
          <ol className="mistakes" role="list" aria-label="Mistakes">
            {c.mistakes.map((m, i) => (
              <Fix key={`${m.date}-${i}`} mistake={m} />
            ))}
          </ol>
        </section>
      ) : null}

      <div className={practice ? "concept-next concept-next--after" : "concept-next"}>
        <p className="hint">{nextStep(practice, ids.length > 0)}</p>
        <div className="actions">
          {ids.length > 0 ? (
            <Link className="btn btn--primary" to={`/study?concept=${c.slug}`}>
              Review {plural(ids.length, "card")}
            </Link>
          ) : null}
          <Link className="btn btn--secondary" to="/grammar">
            All concepts
          </Link>
        </div>
      </div>
    </>
  );
}

function Fix({ mistake: m }: { mistake: ConceptMistake }) {
  const [open, setOpen] = useState(false);
  const fixId = useId();
  return (
    <li className="mistake">
      <p className="mistake__meta mono">{classDate(m.date)}</p>
      <p className="mistake__said">
        <span className="mistake__tag">Said</span> {m.said}
      </p>
      <button
        type="button"
        className="link-btn concept-fix__toggle"
        aria-expanded={open}
        aria-controls={fixId}
        onClick={() => setOpen(!open)}
      >
        <Icon name="eye" size={16} /> {open ? "Hide the fix" : "Say it better, then reveal"}
      </button>
      <div className="mistake__fix" id={fixId} hidden={!open}>
        {open ? (
          <>
            <p className="mistake__better">
              <span className="mistake__tag">Better</span> {m.better}
            </p>
            <p className="mistake__why">{m.why}</p>
          </>
        ) : null}
      </div>
    </li>
  );
}

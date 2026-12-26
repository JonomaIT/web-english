import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useStudy } from "../app/studyContext";
import { cards, lessons } from "../content/content";
import { concepts } from "../content/grammar";
import { allMistakes } from "../content/mistakes";
import { DAY_GOAL, WEEK_GOAL, weekOf, type Week } from "../progress/activity";
import { formatInterval } from "../srs/scheduler";
import { buildQueue, newIntroducedToday } from "../study/queue";

const ALL_IDS = cards.map((c) => c.id);

function goalStatus(week: Week) {
  const today = week.doneToday
    ? "today done"
    : `${Math.min(week.todayCount, DAY_GOAL)}/${DAY_GOAL} cards today`;
  return `${today} · ${week.done}/${WEEK_GOAL} days this week`;
}

// Today's review, with the week's goal (5 days of 5 cards) in the status line. The main button is one
// short session (the rest of today's 5 cards, so a stopped day resumes where it was); the whole queue
// stays one click away. Settings, the sign-in and the backup are on their own page (/settings).
export default function HomePage() {
  const { progress, activity, settings } = useStudy();
  const [now] = useState(() => new Date());

  const queue = useMemo(
    () => buildQueue(ALL_IDS, progress, now, { newPerDay: settings.newPerDay, learnAheadMinutes: 0 }),
    [progress, now, settings.newPerDay],
  );
  const studied = Object.keys(progress.cards).length;
  const week = useMemo(() => weekOf(activity, now), [activity, now]);
  const toStudy = queue.due + queue.newLeft;
  // One short session at a time: what is left of today's 5 cards, or 5 more once the day counts.
  const left = week.doneToday ? DAY_GOAL : DAY_GOAL - Math.min(week.todayCount, DAY_GOAL);
  const session = Math.min(left, toStudy);
  const sessionLabel = week.doneToday
    ? `Review ${session} more`
    : week.todayCount > 0
      ? `Resume review · ${session} left`
      : `Start review · ${session} ${session === 1 ? "card" : "cards"}`;

  return (
    <>
      <section className="hero">
        <span className={`status${week.doneToday ? "" : " status--warn"}`}>{goalStatus(week)}</span>
        <h1 className="page-title">
          Say it in <span className="gradient-text">English</span>.
        </h1>
        <p className="lead">
          Read the Portuguese, say it out loud in English, then reveal the answer and its audio. Spaced
          repetition (FSRS) brings each card back right before you would forget it.
        </p>
        <div className="actions">
          {toStudy > 0 ? (
            <>
              <Link className="btn btn--primary" to={`/study?count=${session}`}>
                {sessionLabel}
              </Link>
              {toStudy > session ? (
                <Link className="btn btn--secondary" to="/study">
                  Review all · {toStudy}
                </Link>
              ) : null}
            </>
          ) : (
            <span className="hint">
              All caught up
              {queue.nextDueAt
                ? `: the next card comes back in ${formatInterval(queue.nextDueAt.getTime() - now.getTime())}`
                : ""}
              .
            </span>
          )}
          <Link className="btn btn--secondary" to="/lessons">
            Spoken English lessons
          </Link>
          {allMistakes.length > 0 ? (
            <Link className="btn btn--secondary" to="/mistakes">
              My mistakes · {allMistakes.length}
            </Link>
          ) : null}
          {concepts[0] ? (
            <Link className="btn btn--secondary" to={`/grammar/${concepts[0].slug}`}>
              Practise grammar · {concepts[0].name.toLowerCase()}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="stats" aria-label="Today">
        <div className="card stat">
          <p className="stat__value stat__value--1">{queue.due}</p>
          <p className="stat__label">due now</p>
        </div>
        <div className="card stat">
          <p className="stat__value stat__value--2">
            {queue.newLeft}
            <small>/{settings.newPerDay}</small>
          </p>
          <p className="stat__label">new left today ({newIntroducedToday(progress, now)} started)</p>
        </div>
        <div className="card stat">
          <p className="stat__value stat__value--3">
            {studied}
            <small>/{cards.length}</small>
          </p>
          <p className="stat__label">cards studied</p>
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <span className="eyebrow">Lessons</span>
          <h2 className="section__title">Spoken English</h2>
        </div>
        <ul className="lesson-grid" role="list">
          {lessons
            .filter((l) => l.kind === "story")
            .map((l) => (
              <li key={l.slug}>
                <Link className="card lesson-card" to={`/lessons/${l.slug}`}>
                  <span className="lesson-card__kind mono">story</span>
                  <span className="lesson-card__title">{l.title}</span>
                  <span className="lesson-card__meta mono">
                    {l.audio?.length ? `${l.audio.length} audio · ` : ""}
                    {l.blanks
                      ? `${l.blanks.length} blanks`
                      : l.items
                        ? `${l.items.length} expressions`
                        : "reading only"}
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </>
  );
}

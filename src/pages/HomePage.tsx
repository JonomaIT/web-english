import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useStudy } from "../app/studyContext";
import { PracticeGraph } from "../components/PracticeGraph";
import { cards, lessons } from "../content/content";
import { dayOf, streakOf } from "../progress/activity";
import { formatInterval } from "../srs/scheduler";
import { buildQueue, newIntroducedToday } from "../study/queue";

const ALL_IDS = cards.map((c) => c.id);

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

function streakStatus(current: number, practicedToday: boolean, reviewsToday: number) {
  if (practicedToday)
    return `${reviewsToday} card${reviewsToday === 1 ? "" : "s"} today · ${days(current)} in a row`;
  if (current > 0) return `practice today to keep your ${days(current)} in a row`;
  return "ready when you are";
}

// Today's review and the practice streak. Settings, the sign-in and the backup are on their own
// page (/settings).
export default function HomePage() {
  const { progress, activity, settings } = useStudy();
  const [now] = useState(() => new Date());

  const queue = useMemo(
    () => buildQueue(ALL_IDS, progress, now, { newPerDay: settings.newPerDay, learnAheadMinutes: 0 }),
    [progress, now, settings.newPerDay],
  );
  const studied = Object.keys(progress.cards).length;
  const reviewsToday = activity[dayOf(now)] ?? 0;
  const streak = useMemo(() => streakOf(activity, now), [activity, now]);
  const toStudy = queue.due + queue.newLeft;

  return (
    <>
      <section className="hero">
        <span className={`status${streak.current > 0 && !streak.practicedToday ? " status--warn" : ""}`}>
          {streakStatus(streak.current, streak.practicedToday, reviewsToday)}
        </span>
        <h1 className="page-title">
          Say it in <span className="gradient-text">English</span>.
        </h1>
        <p className="lead">
          Read the Portuguese, say it out loud in English, then reveal the answer and its audio. Spaced
          repetition (FSRS) brings each card back right before you would forget it.
        </p>
        <div className="actions">
          {toStudy > 0 ? (
            <Link className="btn btn--primary" to="/study">
              Start review · {toStudy}
            </Link>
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

      <section className="section" aria-labelledby="streak-title">
        <div className="section__head">
          <span className="eyebrow">Streak</span>
          <h2 className="section__title" id="streak-title">
            Practice every day
          </h2>
        </div>
        <div className="stats">
          <div className="card stat">
            <p className="stat__value stat__value--streak">{streak.current}</p>
            <p className="stat__label">
              {streak.current === 1 ? "day in a row" : "days in a row"}
              {streak.current > 0 && !streak.practicedToday ? " (today still open)" : ""}
            </p>
          </div>
          <div className="card stat">
            <p className="stat__value stat__value--2">{streak.longest}</p>
            <p className="stat__label">longest streak</p>
          </div>
          <div className="card stat">
            <p className="stat__value stat__value--3">{streak.activeDays}</p>
            <p className="stat__label">days practiced in the last year</p>
          </div>
        </div>
        <PracticeGraph
          days={activity}
          now={now}
          summary={`Practice in the last year: ${days(streak.activeDays)}, the longest streak ${days(streak.longest)}.`}
        />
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
                    {l.audio?.length ?? 0} audio ·{" "}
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

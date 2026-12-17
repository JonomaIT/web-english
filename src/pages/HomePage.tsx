import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useStudy } from "../app/studyContext";
import { PracticeGraph } from "../components/PracticeGraph";
import { cards, lessons } from "../content/content";
import { allMistakes } from "../content/mistakes";
import { DAY_GOAL, WEEK_GOAL, streakOf, weekOf, type Week } from "../progress/activity";
import { formatInterval } from "../srs/scheduler";
import { buildQueue, newIntroducedToday } from "../study/queue";

const ALL_IDS = cards.map((c) => c.id);
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

function goalStatus(week: Week, doneToday: boolean) {
  const today = doneToday ? "today done" : `${Math.min(week.todayCount, DAY_GOAL)}/${DAY_GOAL} cards today`;
  return `${today} · ${week.done}/${WEEK_GOAL} days this week`;
}

function weekHint(week: Week) {
  const left = WEEK_GOAL - week.done;
  if (left <= 0) return "Week goal met. Anything more is a bonus.";
  return `${days(left)} to go. A day counts with ${DAY_GOAL} cards answered, about 5 minutes.`;
}

// Today's review and the week's goal (5 days of 5 cards), with the streak as a bonus. Settings, the
// sign-in and the backup are on their own page (/settings).
export default function HomePage() {
  const { progress, activity, settings } = useStudy();
  const [now] = useState(() => new Date());

  const queue = useMemo(
    () => buildQueue(ALL_IDS, progress, now, { newPerDay: settings.newPerDay, learnAheadMinutes: 0 }),
    [progress, now, settings.newPerDay],
  );
  const studied = Object.keys(progress.cards).length;
  const week = useMemo(() => weekOf(activity, now), [activity, now]);
  const streak = useMemo(() => streakOf(activity, now), [activity, now]);
  const toStudy = queue.due + queue.newLeft;

  return (
    <>
      <section className="hero">
        <span className={`status${streak.doneToday ? "" : " status--warn"}`}>
          {goalStatus(week, streak.doneToday)}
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
          {allMistakes.length > 0 ? (
            <Link className="btn btn--secondary" to="/mistakes">
              My mistakes · {allMistakes.length}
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

      <section className="section" aria-labelledby="week-title">
        <div className="section__head">
          <span className="eyebrow">This week</span>
          <h2 className="section__title" id="week-title">
            <span className="week-goal__count">
              {week.done}/{WEEK_GOAL}
            </span>{" "}
            days this week
          </h2>
          <p className="hint">{weekHint(week)}</p>
        </div>
        <ol className="week-days" aria-label="This week, Sunday to Saturday">
          {week.days.map((d, i) => (
            <li
              key={d.day}
              className={`week-day${d.done ? " week-day--done" : ""}${d.today ? " week-day--today" : ""}${d.future ? " week-day--future" : ""}`}
            >
              <span className="week-day__name">{WEEKDAYS[i]}</span>
              <span className="week-day__mark" aria-hidden="true" />
              <span className="week-day__count mono">
                {d.future ? "" : d.done ? "done" : `${d.count}/${DAY_GOAL}`}
              </span>
            </li>
          ))}
        </ol>
        <p className="streak-line">
          Bonus: <strong className="streak-line__value">{days(streak.current)}</strong> in a row
          {streak.current > 0 && !streak.doneToday ? " (today still open)" : ""} · longest{" "}
          {days(streak.longest)} · {days(streak.activeDays)} in the last year
        </p>
        <PracticeGraph
          days={activity}
          now={now}
          summary={`Practice in the last year: ${days(streak.activeDays)} with ${DAY_GOAL} cards or more, the longest streak ${days(streak.longest)}.`}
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

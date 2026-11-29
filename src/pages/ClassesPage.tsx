import { Link } from "react-router";
import { lessonPath, lessons, type Lesson } from "../content/content";

const classes = lessons.filter((l) => l.kind === "class");

function formatDate(date: string | undefined): string {
  if (!date) return "class";
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function meta(l: Lesson): string {
  return [
    `${l.mistakes?.length ?? 0} fixes`,
    l.pronunciation ? `${l.pronunciation.length} sounds` : null,
    `${l.items?.length ?? 0} cards`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function ClassesPage() {
  return (
    <>
      <div className="section__head">
        <span className="eyebrow">Classes</span>
        <h1 className="page-title">My classes</h1>
        <p className="lead">
          Each class reviewed from its recording: what I said and how to say it better, the words I
          mispronounced, what I didn&apos;t understand, and the class&apos;s vocabulary as cards.
        </p>
      </div>
      {classes.length === 0 ? (
        <p className="muted">No class reviewed yet.</p>
      ) : (
        <ul className="lesson-grid" role="list">
          {classes.map((l) => (
            <li key={l.slug}>
              <Link className="card lesson-card" to={lessonPath(l)}>
                <span className="lesson-card__kind mono">{formatDate(l.date)}</span>
                <span className="lesson-card__title">{l.title}</span>
                <span className="lesson-card__meta mono">{meta(l)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

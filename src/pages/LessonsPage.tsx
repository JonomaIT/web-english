import { Link } from "react-router";
import { lessons, type Lesson } from "../content/content";

function meta(l: Lesson): string {
  if (l.kind === "vocabulary") return `${l.items?.length ?? 0} expressions · PDF`;
  if (l.kind === "video") {
    const minutes = Math.round((l.video?.duration ?? 0) / 60);
    return `${minutes} min · transcript · ${l.items?.length ?? 0} cards`;
  }
  const extras = [
    l.blanks ? `${l.blanks.length} blanks` : null,
    l.items ? `${l.items.length} expressions` : null,
    l.questions ? `${l.questions.length} question${l.questions.length === 1 ? "" : "s"}` : null,
  ].filter(Boolean);
  // A story with nothing to do but read (and listen): say so, as the home page does.
  if (extras.length === 0) extras.push("reading only");
  // A story in our own words has no recording and no PDF: say only what there is.
  const audio = l.audio?.length ? [`${l.audio.length} audio`] : [];
  return [...audio, ...extras, ...(l.pdf ? ["PDF"] : [])].join(" · ");
}

export default function LessonsPage() {
  const groups = [
    { title: "Stories", items: lessons.filter((l) => l.kind === "story") },
    { title: "Vocabulary reciting", items: lessons.filter((l) => l.kind === "vocabulary") },
    {
      title: "Videos",
      note: "Talks to understand from start to end: the video, its whole transcript and a tap for any word's Portuguese.",
      items: lessons.filter((l) => l.kind === "video"),
    },
  ].filter((g) => g.items.length > 0);
  return (
    <>
      <div className="section__head">
        <span className="eyebrow">Lessons</span>
        <h1 className="page-title">Spoken English</h1>
        <p className="lead">
          The course by Vinayak K Ramachandran, published here with his permission: listen, read along, fill
          the blanks and study each lesson&apos;s expressions as cards.
        </p>
      </div>
      {groups.map((g) => (
        <section key={g.title} className="section section--tight">
          <h2 className="section__title section__title--sm">{g.title}</h2>
          {"note" in g ? <p className="hint lesson-group__note">{g.note}</p> : null}
          <ul className="lesson-grid" role="list">
            {g.items.map((l) => (
              <li key={l.slug}>
                <Link className="card lesson-card" to={`/lessons/${l.slug}`}>
                  <span className="lesson-card__kind mono">{l.kind}</span>
                  <span className="lesson-card__title">{l.title}</span>
                  <span className="lesson-card__meta mono">{meta(l)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

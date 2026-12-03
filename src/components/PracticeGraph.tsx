import { useEffect, useMemo, useRef } from "react";
import { DAY_GOAL, grid, metGoal, type Cell, type Days } from "../progress/activity";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function label(cell: Cell) {
  const [y, m, d] = cell.day.split("-").map(Number);
  const date = `${MONTHS[m! - 1]} ${d}, ${y}`;
  if (cell.count === 0) return `No practice on ${date}`;
  const short = metGoal(cell.count) ? "" : ` (${DAY_GOAL} count the day)`;
  return `${plural(cell.count, "card")} on ${date}${short}`;
}

/** A month's name over its first week, unless the next month's name comes too soon to fit. */
function monthLabels(columns: Cell[][]) {
  const month = (i: number) => columns[i]![0]!.day.slice(5, 7);
  const starts = columns.map((_, i) => i === 0 || month(i) !== month(i - 1));
  return columns.map((_, i) => {
    if (!starts[i]) return "";
    const next = starts.indexOf(true, i + 1);
    const room = (next === -1 ? columns.length : next) - i;
    return room >= 3 ? MONTHS[Number(month(i)) - 1]! : "";
  });
}

// GitHub's contribution graph, for practice: one square per day. A pale square is a day short of the
// goal; from the goal on, greener with more cards answered.
export function PracticeGraph({ days, now, summary }: { days: Days; now: Date; summary: string }) {
  const columns = useMemo(() => grid(days, now), [days, now]);
  const months = useMemo(() => monthLabels(columns), [columns]);
  const scroller = useRef<HTMLDivElement>(null);

  // Narrow screens: start at today, the right end.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  return (
    <figure className="practice">
      <div className="practice__scroll" ref={scroller}>
        <div className="practice__graph" role="img" aria-label={summary}>
          <div className="practice__months" aria-hidden="true">
            {months.map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
          <div className="practice__weekdays" aria-hidden="true">
            {WEEKDAYS.map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="practice__days">
            {columns.flat().map((cell) => (
              <span
                key={cell.day}
                className={`practice__day practice__day--${cell.future ? "future" : cell.level}`}
                title={cell.future ? undefined : label(cell)}
              />
            ))}
          </div>
        </div>
      </div>
      <figcaption className="practice__legend" aria-hidden="true">
        Less
        {([0, 1, 2, 3, 4] as const).map((l) => (
          <span key={l} className={`practice__day practice__day--${l}`} />
        ))}
        More
      </figcaption>
    </figure>
  );
}

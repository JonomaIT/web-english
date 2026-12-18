// A mistake I keep making: the same rule broken in 2 or more mistakes, in any class (/mistakes and the
// class's page). The rules themselves go with the fix, so practice mode doesn't give them away.

/** "⚠ Frequente · 3×" on a mistake whose rule I keep breaking; nothing otherwise. */
export function FrequentTag({ count }: { count: number }) {
  if (count < 2) return null;
  return (
    <span className="badge badge--frequent" title={`Regra quebrada em ${count} erros`}>
      <span aria-hidden="true">⚠ </span>Frequente · {count}×
    </span>
  );
}

/** The rules a fix breaks, under its explanation. */
export function Rules({ rules }: { rules?: string[] }) {
  if (!rules?.length) return null;
  return (
    <p className="mistake__rule">
      <span className="mistake__tag">{rules.length > 1 ? "Regras" : "Regra"}</span> {rules.join(" · ")}
    </p>
  );
}

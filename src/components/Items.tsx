import { useState } from "react";
import { playCard } from "../audio/speak";
import { cardById, type VocabularyItem } from "../content/content";
import { Icon } from "./Icon";
import { Sentence } from "./Sentence";

/** A lesson's expressions: the example, its Portuguese on demand and its audio. */
export function Items({ items }: { items: VocabularyItem[] }) {
  const [shown, setShown] = useState<Set<string>>(new Set());
  return (
    <ol className="items">
      {items.map((it) => {
        const card = cardById.get(it.cardId);
        const open = shown.has(it.cardId);
        return (
          <li key={it.cardId} className="item">
            <p className="item__term">{it.term}</p>
            {it.definition ? <p className="item__definition">{it.definition}</p> : null}
            <Sentence className="item__en" text={it.en} />
            <div className="item__row">
              {open ? (
                <p className="item__pt">{it.pt}</p>
              ) : (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setShown(new Set(shown).add(it.cardId))}
                >
                  <Icon name="eye" size={16} /> Portuguese
                </button>
              )}
              {card ? (
                <span className="item__play">
                  <button
                    className="link-btn"
                    type="button"
                    onClick={() => playCard(card, "slow")}
                    aria-label={`Play slowly: ${it.en}`}
                  >
                    Slow
                  </button>
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => playCard(card)}
                    aria-label={`Play: ${it.en}`}
                  >
                    <Icon name="volume" />
                  </button>
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

import { levelLabel } from "../lib/rating";
import type { RatingResult } from "../types";

export function Factors({ rating }: { rating: RatingResult }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Þættir einkunnar</h2>
        <p className="muted">Versta metna gildið ræður. Þættir án tölu eru ekki teknir með.</p>
      </div>
      <div className="factor-grid">
        {rating.factors.map((item) => (
          <article key={item.id} className="factor" data-level={item.level}>
            <header>
              <h3>{item.title}</h3>
              <span className="mini-badge">{item.level === "MISSING" ? "VANTAR" : item.level}</span>
            </header>
            <p className="factor-value">{item.valueText}</p>
            <p className="factor-rule">{item.ruleText}</p>
            {item.note && <p className="muted">{item.note}</p>}
            {item.level !== "MISSING" && <p className="factor-meaning">{levelLabel(item.level)}</p>}
          </article>
        ))}
      </div>
      {rating.factors.length === 0 && <p>Engir þættir reiknaðir fyrir þessa klukkustund.</p>}
    </section>
  );
}

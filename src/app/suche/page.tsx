import Link from "next/link";
import { COLORS, type TravelMode } from "@/lib/domain";
import { bucketLabel, clock, detailLine, etaHeadline, etaSubline, euro, MODE_LABELS, weekdayShort } from "@/lib/format";
import { searchOffers } from "@/lib/search";
import { parseSearchParams, type RawParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

const SORTS = [
  { id: "time", label: "Schnellste zuerst" },
  { id: "price", label: "Günstigste" },
  { id: "rating", label: "Beste Bewertung" },
];
const WAYS = [
  { id: "all", label: "Alle" },
  { id: "pickup", label: "Im Laden abholen" },
  { id: "delivery", label: "Liefern lassen" },
];
const MODES: { id: TravelMode; label: string }[] = [
  { id: "walk", label: "Zu Fuß" },
  { id: "bike", label: "Rad" },
  { id: "transit", label: "Bus & Bahn" },
  { id: "car", label: "Auto" },
];
const DEADLINES = [
  { id: "1h", label: "In 1 Std." },
  { id: "today", label: "Heute" },
  { id: "tomorrow", label: "Morgen" },
  { id: "any", label: "Egal" },
];

export default async function SearchPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams;
  const params = parseSearchParams(raw);

  /** Link auf dieselbe Suche mit geänderten Parametern. */
  const href = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...raw, ...changes })) {
      const value = Array.isArray(v) ? v[0] : v;
      if (value) next.set(k, value);
    }
    return `/suche?${next.toString()}`;
  };

  if (!params.q) {
    return (
      <main className="start">
        <p>Bitte gib einen Suchbegriff ein. <Link href="/">Zur Startseite</Link></p>
      </main>
    );
  }

  const res = await searchOffers(params);
  const { results, now } = res;
  const cheapest = results.length ? Math.min(...results.map((r) => r.totalCents)) : 0;
  const hidden = res.totalBeforeFilters - results.length;
  const sortLabel = params.sort === "time" ? "Zeit bis in die Hand" : params.sort === "price" ? "Endpreis" : "Händlerbewertung";

  return (
    <>
      <div className="results-head">
        <div>
          <h1>
            {results.length} Angebote für „{params.q}“
          </h1>
          <div className="sub">
            Sortiert nach {sortLabel} · jetzt {weekdayShort(now)}, {clock(now)} · ab Elisenbrunnen, {MODE_LABELS[params.mode]}
          </div>
        </div>
        <nav className="segmented" aria-label="Sortierung">
          {SORTS.map((s) => (
            <Link key={s.id} href={href({ sort: s.id })} aria-current={params.sort === s.id}>
              {s.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="layout">
        <aside className="panel" aria-label="Filter">
          <div>
            <h2>Wie bekommst du es?</h2>
            <div className="options single">
              {WAYS.map((w) => (
                <Link key={w.id} href={href({ way: w.id })} aria-current={params.way === w.id}>
                  {w.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2>Anfahrt zum Laden</h2>
            <div className="options">
              {MODES.map((m) => (
                <Link key={m.id} href={href({ mode: m.id })} aria-current={params.mode === m.id}>
                  {m.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2>Spätestens in der Hand</h2>
            <div className="options">
              {DEADLINES.map((d) => (
                <Link key={d.id} href={href({ deadline: d.id })} aria-current={params.deadline === d.id}>
                  {d.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2>Farbe</h2>
            <div className="swatches">
              {COLORS.map((c) => (
                <Link
                  key={c.id}
                  className="swatch"
                  href={href({ color: params.color === c.id ? undefined : c.id })}
                  aria-current={params.color === c.id}
                  aria-label={`Farbe ${c.name}${params.color === c.id ? " (aktiv, zum Entfernen klicken)" : ""}`}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          </div>
          <div>
            <h2>Weitere Filter</h2>
            <div className="options single">
              <Link href={href({ open: params.openNowOnly ? undefined : "1" })} aria-current={!!params.openNowOnly}>
                Nur Läden, die ich heute noch erreiche
              </Link>
              <Link href={href({ minRating: params.minRating ? undefined : "4.5" })} aria-current={!!params.minRating}>
                Händler ab 4,5 ★
              </Link>
            </div>
          </div>
        </aside>

        <section className="list" aria-label="Ergebnisse">
          {results.length === 0 && <div className="empty">Keine Angebote gefunden. Versuch einen anderen Suchbegriff oder lockere die Filter.</div>}
          {results.map((r, i) => {
            const bucket = bucketLabel(r, now);
            const showBucket = params.sort === "time" && (i === 0 || bucketLabel(results[i - 1], now) !== bucket);
            const delta = r.totalCents - cheapest;
            return (
              <div key={r.offer.id} style={{ display: "contents" }}>
                {showBucket && <div className="bucket">{bucket}</div>}
                <article className={`row${i === 0 ? " first" : ""}`}>
                  <div className="eta">
                    <strong>{etaHeadline(r, now)}</strong>
                    <span>{etaSubline(r, now)}</span>
                    <span className="tag">{r.way === "pickup" ? "Abholen" : "Lieferung"}</span>
                  </div>
                  <div className="info">
                    <span className="title">{r.offer.product.title}</span>
                    <div className="seller">
                      <span className="logo">{r.offer.merchant.logo}</span>
                      <strong>{r.offer.merchant.name}</strong>
                      <span className="muted">
                        ★ {r.offer.merchant.rating.toFixed(1).replace(".", ",")} · {r.offer.merchant.reviewCount.toLocaleString("de-DE")}
                      </span>
                    </div>
                    <div className="muted">{detailLine(r, now)}</div>
                    <div className="seller">
                      <span className="dots" aria-label="Farben vorrätig">
                        {COLORS.map((c) => {
                          const has = r.offer.colorsInStock.includes(c.id);
                          return <span key={c.id} title={`${c.name} ${has ? "vorrätig" : "nicht vorrätig"}`} className={`dot${has ? "" : " out"}`} style={{ background: c.hex }} />;
                        })}
                      </span>
                      <span className="muted">Rückgabe: {r.offer.merchant.returnPolicy}</span>
                    </div>
                  </div>
                  <div className="price">
                    <strong>{euro(r.totalCents)}</strong>
                    <span className="delta">{delta === 0 ? "günstigste" : `+${euro(delta)}`}</span>
                    {r.way === "delivery" ? (
                      <a className="btn secondary" href={r.offer.url} rel="sponsored noopener" target="_blank">
                        Zum Shop*
                      </a>
                    ) : (
                      <a
                        className="btn secondary"
                        href={`https://www.openstreetmap.org/?mlat=${r.offer.store.location.lat}&mlon=${r.offer.store.location.lng}#map=18/${r.offer.store.location.lat}/${r.offer.store.location.lng}`}
                        target="_blank"
                        rel="noopener"
                      >
                        Zum Laden
                      </a>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
          {hidden > 0 && <div className="muted" style={{ textAlign: "center", padding: 12 }}>{hidden} Angebote durch Filter ausgeblendet</div>}
        </section>

        <aside className="panel note" aria-label="So rechnen wir">
          <b>So rechnen wir die Zeit</b>
          <span>Laden: Weg ab deinem Standort plus Zeit im Laden. Hat der Laden bei Ankunft zu, zählt die nächste Öffnung.</span>
          <span>Online: späteste Zustellung laut Shop, abhängig vom Bestellschluss.</span>
          <span>Fahrzeiten sind noch geschätzt (Luftlinie mit Umwegfaktor), eine Routing-API folgt.</span>
          <span>* Affiliate-Link. Alle Läden und Shops sind Testdaten.</span>
          <span>Datenquellen: {res.sources.join(", ")}</span>
        </aside>
      </div>
    </>
  );
}

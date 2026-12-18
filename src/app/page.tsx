import Link from "next/link";

const SUGGESTIONS = ["Handyhülle iPhone 14", "USB-C Ladekabel iPhone", "Netzteil 20 W"];

export default function StartPage() {
  return (
    <main className="start">
      <h1>Wann hast du es in der Hand?</h1>
      <p>
        Wir vergleichen den Bestand der Läden in deiner Nähe mit der Lieferzeit der Online-Shops und sortieren alles nach
        einer Frage: Wo bekommst du es am schnellsten?
      </p>
      <form className="searchform" action="/suche" method="get">
        <div className="searchrow">
          <input name="q" aria-label="Wonach suchst du?" placeholder="Wonach suchst du? z. B. Handyhülle iPhone 14" required />
          <button className="btn" type="submit">Suchen</button>
        </div>
        <div className="fieldrow">
          <label>
            Anfahrt zum Laden
            <select name="mode" defaultValue="walk">
              <option value="walk">Zu Fuß</option>
              <option value="bike">Rad</option>
              <option value="transit">Bus &amp; Bahn</option>
              <option value="car">Auto</option>
            </select>
          </label>
          <label>
            Spätestens in der Hand
            <select name="deadline" defaultValue="any">
              <option value="1h">In 1 Stunde</option>
              <option value="today">Heute</option>
              <option value="tomorrow">Morgen</option>
              <option value="any">Egal</option>
            </select>
          </label>
        </div>
      </form>
      <div className="suggestions">
        {SUGGESTIONS.map((s) => (
          <Link key={s} className="chip" href={`/suche?q=${encodeURIComponent(s)}`}>
            {s}
          </Link>
        ))}
      </div>
    </main>
  );
}

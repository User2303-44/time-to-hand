/**
 * Einfache Textsuche für das MVP: jedes Wort der Anfrage muss im Suchtext des
 * Produkts vorkommen. Synonyme fangen typische Alltagswörter ab. Später
 * übernimmt das eine Suchmaschine (Meilisearch), siehe Architektur-Doc.
 */

const SYNONYMS: Record<string, string> = {
  handyhülle: "hülle",
  handyhuelle: "hülle",
  handycase: "hülle",
  case: "hülle",
  cover: "hülle",
  schutzhülle: "hülle",
  huelle: "hülle",
  ladekabel: "kabel",
  ladegerät: "netzteil",
  ladegeraet: "netzteil",
};

const STOPWORDS = new Set(["für", "fuer", "und", "mit", "der", "die", "das", "ein", "eine"]);

export function normalize(text: string): string {
  return text.toLowerCase().normalize("NFC");
}

export function queryTerms(text: string): string[] {
  return normalize(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 0 && !STOPWORDS.has(t))
    .map((t) => SYNONYMS[t] ?? t);
}

/** Text, gegen den gesucht wird: Titel plus Stichwörter, mit aufgelösten Synonymen. */
export function searchTextFor(title: string, keywords: string[] = []): string {
  return queryTerms([title, ...keywords].join(" ")).join(" ");
}

export function matchesQuery(searchText: string, query: string): boolean {
  const terms = queryTerms(query);
  if (terms.length === 0) return false;
  return terms.every((t) => searchText.includes(t));
}

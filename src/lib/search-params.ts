import type { TravelMode } from "@/lib/domain";
import type { Deadline, SearchParams } from "@/lib/search";
import type { SortKey } from "@/lib/time-to-hand/rank";

export type RawParams = Record<string, string | string[] | undefined>;

const MODES: TravelMode[] = ["walk", "bike", "transit", "car"];
const SORTS: SortKey[] = ["time", "price", "rating"];
const DEADLINES: Deadline[] = ["1h", "today", "tomorrow", "any"];
const WAYS = ["all", "pickup", "delivery"] as const;

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function pick<T extends string>(v: string | undefined, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

/** Liest die Suchparameter aus der URL (Ergebnisseite und API nutzen dasselbe Format). */
export function parseSearchParams(raw: RawParams): SearchParams & Required<Pick<SearchParams, "mode" | "sort" | "deadline" | "way">> {
  const lat = Number(one(raw.lat));
  const lng = Number(one(raw.lng));
  const maxPrice = Number(one(raw.maxPrice));
  const minRating = Number(one(raw.minRating));
  return {
    q: (one(raw.q) ?? "").trim(),
    origin: Number.isFinite(lat) && Number.isFinite(lng) && one(raw.lat) && one(raw.lng) ? { lat, lng } : undefined,
    mode: pick(one(raw.mode), MODES, "walk"),
    sort: pick(one(raw.sort), SORTS, "time"),
    deadline: pick(one(raw.deadline), DEADLINES, "any"),
    way: pick(one(raw.way), WAYS, "all"),
    color: one(raw.color) || undefined,
    maxPriceCents: maxPrice > 0 ? Math.round(maxPrice * 100) : undefined,
    minRating: minRating > 0 ? minRating : undefined,
    openNowOnly: one(raw.open) === "1",
  };
}

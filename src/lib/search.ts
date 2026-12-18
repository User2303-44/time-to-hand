import type { GeoPoint, TravelMode } from "@/lib/domain";
import { DEFAULT_ORIGIN, TIMEZONE } from "@/lib/sources/fixtures/aachen";
import { getDataSources, type DataSources } from "@/lib/sources";
import { rankOffers, type RankFilters, type RankedResult, type SortKey } from "@/lib/time-to-hand/rank";
import { addDays, atLocalTime, localDateOf, parseClock } from "@/lib/time-to-hand/zoned-time";

export type Deadline = "1h" | "today" | "tomorrow" | "any";

export interface SearchParams {
  q: string;
  origin?: GeoPoint;
  mode?: TravelMode;
  way?: RankFilters["way"];
  sort?: SortKey;
  deadline?: Deadline;
  color?: string;
  maxPriceCents?: number;
  minRating?: number;
  openNowOnly?: boolean;
  radiusMeters?: number;
  now?: Date;
}

export interface SearchResponse {
  query: string;
  now: Date;
  mode: TravelMode;
  origin: GeoPoint;
  results: RankedResult[];
  /** Anzahl vor Filtern, für "x Angebote ausgeblendet". */
  totalBeforeFilters: number;
  sources: string[];
}

/** Aktuelle Zeit, oder die feste Demo-Zeit aus DEMO_NOW (passend zu den Wireframes). */
export function currentTime(): Date {
  const demo = process.env.DEMO_NOW;
  return demo ? new Date(demo) : new Date();
}

export function deadlineToDate(deadline: Deadline | undefined, now: Date): Date | undefined {
  const today = localDateOf(now, TIMEZONE);
  switch (deadline) {
    case "1h":
      return new Date(now.getTime() + 60 * 60_000);
    case "today":
      return atLocalTime(today, parseClock("23:59"), TIMEZONE);
    case "tomorrow":
      return atLocalTime(addDays(today, 1), parseClock("23:59"), TIMEZONE);
    default:
      return undefined;
  }
}

export async function searchOffers(params: SearchParams, sources: DataSources = getDataSources()): Promise<SearchResponse> {
  const now = params.now ?? currentTime();
  const origin = params.origin ?? DEFAULT_ORIGIN;
  const mode = params.mode ?? "walk";
  const query = { text: params.q, origin, radiusMeters: params.radiusMeters ?? 10_000 };

  const [storeOffers, onlineOffers] = await Promise.all([
    Promise.all(sources.inventory.map((s) => s.findStoreOffers(query))).then((r) => r.flat()),
    Promise.all(sources.online.map((s) => s.findOnlineOffers(query))).then((r) => r.flat()),
  ]);

  const uniqueStores = [...new Map(storeOffers.map((o) => [o.store.id, o.store])).values()];
  const travel = await sources.travel.travelTimes(origin, uniqueStores, mode);

  const base = { now, mode, storeOffers, onlineOffers, travel };
  const all = rankOffers(base);
  const results = rankOffers({
    ...base,
    sort: params.sort ?? "time",
    filters: {
      way: params.way ?? "all",
      inHandBy: deadlineToDate(params.deadline, now),
      color: params.color,
      maxTotalCents: params.maxPriceCents,
      minRating: params.minRating,
      reachableNowOnly: params.openNowOnly,
    },
  });

  return {
    query: params.q,
    now,
    mode,
    origin,
    results,
    totalBeforeFilters: all.length,
    sources: [...sources.inventory.map((s) => s.name), ...sources.online.map((s) => s.name), sources.travel.name],
  };
}

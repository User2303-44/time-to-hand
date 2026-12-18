import type { OnlineOffer, StoreOffer, TravelMode } from "@/lib/domain";
import type { TravelEstimate } from "@/lib/sources/types";
import { fastestDelivery, type OnlineDelivery } from "./online-delivery";
import { computeStorePickup, type StorePickup } from "./store-pickup";
import { diffMinutes } from "./zoned-time";

export interface PickupResult {
  way: "pickup";
  offer: StoreOffer;
  travel: TravelEstimate;
  mode: TravelMode;
  pickup: StorePickup;
  inHandAt: Date;
  minutesToHand: number;
  shippingCents: 0;
  totalCents: number;
}

export interface DeliveryResult {
  way: "delivery";
  offer: OnlineOffer;
  delivery: OnlineDelivery;
  inHandAt: Date;
  minutesToHand: number;
  shippingCents: number;
  totalCents: number;
}

export type RankedResult = PickupResult | DeliveryResult;

export type SortKey = "time" | "price" | "rating";

export interface RankFilters {
  way?: "all" | "pickup" | "delivery";
  /** Nur Ergebnisse, die spätestens dann in der Hand sind. */
  inHandBy?: Date;
  color?: string;
  maxTotalCents?: number;
  minRating?: number;
  /** Nur Läden, die man vor Ladenschluss noch erreicht (ohne Warten auf morgen). */
  reachableNowOnly?: boolean;
}

export interface RankInput {
  now: Date;
  mode: TravelMode;
  storeOffers: StoreOffer[];
  onlineOffers: OnlineOffer[];
  travel: Map<string, TravelEstimate>; // Schlüssel: Store-ID
  filters?: RankFilters;
  sort?: SortKey;
}

/** Bewertet alle Angebote nach Zeit bis in die Hand und sortiert sie. */
export function rankOffers(input: RankInput): RankedResult[] {
  const { now, mode, filters = {}, sort = "time" } = input;
  const results: RankedResult[] = [];

  for (const offer of input.storeOffers) {
    const travel = input.travel.get(offer.store.id);
    if (!travel) continue;
    const pickup = computeStorePickup({
      now,
      travelMinutes: travel.minutes,
      handlingMinutes: offer.store.handlingMinutes,
      openingHours: offer.store.openingHours,
      timezone: offer.store.timezone,
    });
    if (!pickup) continue;
    results.push({
      way: "pickup",
      offer,
      travel,
      mode,
      pickup,
      inHandAt: pickup.inHandAt,
      minutesToHand: Math.round(diffMinutes(pickup.inHandAt, now)),
      shippingCents: 0,
      totalCents: offer.priceCents,
    });
  }

  for (const offer of input.onlineOffers) {
    const delivery = fastestDelivery(now, offer.shippingOptions, offer.timezone);
    if (!delivery) continue;
    results.push({
      way: "delivery",
      offer,
      delivery,
      inHandAt: delivery.deliveredBy,
      minutesToHand: Math.round(diffMinutes(delivery.deliveredBy, now)),
      shippingCents: delivery.option.costCents,
      totalCents: offer.priceCents + delivery.option.costCents,
    });
  }

  return results.filter((r) => passes(r, filters)).sort(comparators[sort]);
}

function passes(r: RankedResult, f: RankFilters): boolean {
  if (f.way && f.way !== "all" && r.way !== f.way) return false;
  if (f.inHandBy && r.inHandAt > f.inHandBy) return false;
  if (f.color && !r.offer.colorsInStock.includes(f.color)) return false;
  if (f.maxTotalCents !== undefined && r.totalCents > f.maxTotalCents) return false;
  if (f.minRating !== undefined && r.offer.merchant.rating < f.minRating) return false;
  if (f.reachableNowOnly && r.way === "pickup" && !r.pickup.reachableBeforeClosing) return false;
  return true;
}

const byTime = (a: RankedResult, b: RankedResult) => a.inHandAt.getTime() - b.inHandAt.getTime();
const comparators: Record<SortKey, (a: RankedResult, b: RankedResult) => number> = {
  time: (a, b) => byTime(a, b) || a.totalCents - b.totalCents,
  price: (a, b) => a.totalCents - b.totalCents || byTime(a, b),
  rating: (a, b) => b.offer.merchant.rating - a.offer.merchant.rating || byTime(a, b),
};

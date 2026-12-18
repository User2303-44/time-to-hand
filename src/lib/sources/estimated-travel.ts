import type { GeoPoint, TravelMode } from "@/lib/domain";
import { distanceMeters } from "@/lib/geo";
import type { TravelEstimate, TravelTimeProvider } from "./types";

/**
 * Schätzt Fahrzeiten aus der Luftlinie, solange keine Routing-API angebunden ist.
 * Umwegfaktor plus feste Zuschläge (Warten auf den Bus, Parkplatz suchen).
 */
const PROFILE: Record<TravelMode, { kmh: number; detour: number; overheadMinutes: number }> = {
  walk: { kmh: 4.8, detour: 1.3, overheadMinutes: 0 },
  bike: { kmh: 14, detour: 1.3, overheadMinutes: 2 },
  transit: { kmh: 18, detour: 1.4, overheadMinutes: 6 },
  car: { kmh: 20, detour: 1.4, overheadMinutes: 7 },
};

export function estimateTravel(origin: GeoPoint, destination: GeoPoint, mode: TravelMode): TravelEstimate {
  const meters = distanceMeters(origin, destination);
  const p = PROFILE[mode];
  let minutes = p.overheadMinutes + ((meters * p.detour) / 1000 / p.kmh) * 60;
  if (mode === "transit") {
    // Auf kurzen Strecken ist man zu Fuß schneller als mit dem Bus.
    minutes = Math.min(minutes, estimateTravel(origin, destination, "walk").minutes);
  }
  return { minutes: Math.max(1, Math.round(minutes)), meters: Math.round(meters) };
}

export class EstimatedTravelTimeProvider implements TravelTimeProvider {
  readonly name = "estimated";

  async travelTimes(origin: GeoPoint, destinations: { id: string; location: GeoPoint }[], mode: TravelMode) {
    return new Map(destinations.map((d) => [d.id, estimateTravel(origin, d.location, mode)]));
  }
}

import type { GeoPoint, OnlineOffer, StoreOffer, TravelMode } from "@/lib/domain";

/**
 * Schnittstellen zu den Datenquellen. Das MVP nutzt Testdaten (fixtures) bzw.
 * dieselben Testdaten aus Postgres. Später kommen hier echte Anbindungen dazu,
 * ohne dass sich Rechenwerk oder Oberfläche ändern:
 *   - LocalInventorySource: Shopify POS, weitere Kassensysteme, Händler-App
 *   - OnlineOfferSource:    Affiliate-Feeds (z. B. Awin, Creators API, Merchant API)
 *   - TravelTimeProvider:   Routing-API mit Cache
 */

export interface OfferQuery {
  /** Suchtext, z. B. "Handyhülle iPhone 14". */
  text: string;
  /** Standort der suchenden Person. */
  origin: GeoPoint;
  /** Läden weiter weg werden nicht abgefragt. */
  radiusMeters: number;
}

/** Liefert vorrätige Produkte aus lokalen Läden. */
export interface LocalInventorySource {
  readonly name: string;
  findStoreOffers(query: OfferQuery): Promise<StoreOffer[]>;
}

/** Liefert Online-Angebote samt Versandoptionen und Bestellschluss. */
export interface OnlineOfferSource {
  readonly name: string;
  findOnlineOffers(query: OfferQuery): Promise<OnlineOffer[]>;
}

export interface TravelEstimate {
  minutes: number;
  meters: number;
}

/** Fahrzeiten vom Standort zu mehreren Zielen für ein Verkehrsmittel. */
export interface TravelTimeProvider {
  readonly name: string;
  travelTimes(
    origin: GeoPoint,
    destinations: { id: string; location: GeoPoint }[],
    mode: TravelMode,
  ): Promise<Map<string, TravelEstimate>>;
}

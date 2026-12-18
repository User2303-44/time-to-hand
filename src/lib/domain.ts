/**
 * Gemeinsames Domänenmodell. Alle Datenquellen (Testdaten, Postgres, später
 * Shopify POS und Affiliate-Feeds) liefern Angebote in genau dieser Form.
 */

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sonntag (wie Date#getDay)

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Uhrzeit als "HH:MM" in der Zeitzone des Ladens bzw. Shops. */
export type ClockTime = string;

export interface OpeningInterval {
  weekday: Weekday;
  opens: ClockTime;
  closes: ClockTime;
}

export type TravelMode = "walk" | "bike" | "transit" | "car";

export interface Merchant {
  id: string;
  name: string;
  /** Kürzel für das Logo-Feld, bis echte Logos da sind. */
  logo: string;
  rating: number;
  reviewCount: number;
  returnPolicy: string;
}

export interface ProductRef {
  id: string;
  title: string;
  category: string;
}

export interface Store {
  id: string;
  name: string;
  address: string;
  location: GeoPoint;
  timezone: string;
  openingHours: OpeningInterval[];
  /** Zeit im Laden (Suchen, Kasse), wird auf den Weg aufgeschlagen. */
  handlingMinutes: number;
}

/** Ein Produkt, das in einem lokalen Laden vorrätig ist. */
export interface StoreOffer {
  kind: "store";
  id: string;
  product: ProductRef;
  merchant: Merchant;
  store: Store;
  priceCents: number;
  colorsInStock: string[];
  /** Woher der Bestand stammt, z. B. "fixtures", "postgres", später "shopify-pos". */
  source: string;
  inventoryUpdatedAt: string;
}

export type ShippingKind = "courier" | "same_day" | "parcel";

export interface ShippingOption {
  id: string;
  label: string;
  kind: ShippingKind;
  /** Bestellschluss am Versandtag. */
  cutoff: ClockTime;
  /** Tage, an denen der Shop zu diesem Bestellschluss verschickt. */
  shipWeekdays: Weekday[];
  /** Kurier: Zustellung spätestens so viele Minuten nach der Bestellung. */
  courierMinutes?: number;
  /** Paket: Laufzeit in Zustelltagen nach dem Versandtag. */
  transitDays?: number;
  /** Tage, an denen zugestellt wird (Paket). */
  deliveryWeekdays?: Weekday[];
  /** Zustellfenster am Zustelltag (Same Day und Paket). */
  windowStart?: ClockTime;
  windowEnd?: ClockTime;
  costCents: number;
}

/** Ein Produkt, das ein Online-Shop liefert (Affiliate-Angebot). */
export interface OnlineOffer {
  kind: "online";
  id: string;
  product: ProductRef;
  merchant: Merchant;
  timezone: string;
  priceCents: number;
  colorsInStock: string[];
  shippingOptions: ShippingOption[];
  /** Affiliate-Link zum Shop. */
  url: string;
  source: string;
}

export type Offer = StoreOffer | OnlineOffer;

export const COLORS: { id: string; name: string; hex: string }[] = [
  { id: "schwarz", name: "Schwarz", hex: "#2b2b2b" },
  { id: "blau", name: "Blau", hex: "#2c3a5a" },
  { id: "salbei", name: "Salbei", hex: "#9fae96" },
  { id: "sand", name: "Sand", hex: "#d8c7a6" },
  { id: "rot", name: "Rot", hex: "#b23a32" },
];

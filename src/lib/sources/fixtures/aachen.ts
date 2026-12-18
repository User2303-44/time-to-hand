/**
 * Testdaten für die Pilotstadt Aachen, passend zu den Wireframes.
 * Alle Läden und Shops sind fiktiv. Diese Daten sind die einzige Quelle:
 * Die Fixture-Datenquelle liest sie direkt, `npm run db:seed` schreibt sie nach Postgres.
 */
import type { GeoPoint, Merchant, OpeningInterval, ShippingOption, Weekday } from "@/lib/domain";

export const TIMEZONE = "Europe/Berlin";

export const DEFAULT_ORIGIN: GeoPoint & { label: string } = {
  label: "Aachen · Elisenbrunnen",
  lat: 50.77436,
  lng: 6.08597,
};

const MON_SAT: Weekday[] = [1, 2, 3, 4, 5, 6];
const MON_FRI: Weekday[] = [1, 2, 3, 4, 5];

function hours(days: Weekday[], opens: string, closes: string): OpeningInterval[] {
  return days.map((weekday) => ({ weekday, opens, closes }));
}

export interface FixtureProduct {
  id: string;
  title: string;
  category: string;
  keywords: string[];
}

export const PRODUCTS: FixtureProduct[] = [
  { id: "p-silikon-magsafe-14", title: "Silikon-Hülle für iPhone 14, MagSafe", category: "Handyhüllen", keywords: ["handyhülle", "silikon", "apple"] },
  { id: "p-clear-magsafe-14", title: "Clear Case für iPhone 14, MagSafe", category: "Handyhüllen", keywords: ["handyhülle", "transparent", "apple"] },
  { id: "p-silikon-14", title: "Silikon-Hülle für iPhone 14", category: "Handyhüllen", keywords: ["handyhülle", "silikon", "apple"] },
  { id: "p-leder-14", title: "Hülle Lederoptik für iPhone 14", category: "Handyhüllen", keywords: ["handyhülle", "leder", "apple"] },
  { id: "p-outdoor-14", title: "Outdoor-Hülle für iPhone 14, stoßfest", category: "Handyhüllen", keywords: ["handyhülle", "robust", "apple"] },
  { id: "p-silikon-14-2er", title: "Silikon-Hülle für iPhone 14, 2er-Set", category: "Handyhüllen", keywords: ["handyhülle", "silikon", "apple"] },
  { id: "p-usbc-kabel-1m", title: "USB-C auf Lightning Ladekabel, 1 m", category: "Kabel", keywords: ["iphone", "apple", "laden"] },
  { id: "p-netzteil-20w", title: "USB-C Netzteil 20 W", category: "Ladegeräte", keywords: ["ladegerät", "iphone", "schnellladen"] },
];

export const MERCHANTS: (Merchant & { type: "store" | "online"; website?: string })[] = [
  { id: "m-elektro-ralf", type: "store", name: "Elektro-Ralf", logo: "ER", rating: 4.7, reviewCount: 214, returnPolicy: "14 Tage, Geld zurück" },
  { id: "m-case-corner", type: "store", name: "Case Corner", logo: "CC", rating: 4.4, reviewCount: 132, returnPolicy: "14 Tage Umtausch" },
  { id: "m-handydoc", type: "store", name: "HandyDoc", logo: "HD", rating: 4.2, reviewCount: 87, returnPolicy: "nur Umtausch, 14 Tage" },
  { id: "m-kabel-co", type: "store", name: "Kabel & Co.", logo: "K&C", rating: 4.5, reviewCount: 301, returnPolicy: "30 Tage, Geld zurück" },
  { id: "m-shop-c", type: "online", name: "[Online-Shop C]", logo: "C", rating: 4.8, reviewCount: 3410, returnPolicy: "30 Tage, kostenlos", website: "https://example.com/shop-c" },
  { id: "m-shop-d", type: "online", name: "[Online-Shop D]", logo: "D", rating: 4.1, reviewCount: 1022, returnPolicy: "14 Tage, 4,95 € Rücksendung", website: "https://example.com/shop-d" },
  { id: "m-shop-e", type: "online", name: "[Online-Shop E]", logo: "E", rating: 4.5, reviewCount: 8760, returnPolicy: "30 Tage, kostenlos", website: "https://example.com/shop-e" },
  { id: "m-shop-f", type: "online", name: "[Online-Shop F]", logo: "F", rating: 4.6, reviewCount: 512, returnPolicy: "14 Tage, kostenlos", website: "https://example.com/shop-f" },
  { id: "m-marktplatz-g", type: "online", name: "[Marktplatz G]", logo: "G", rating: 3.9, reviewCount: 24118, returnPolicy: "30 Tage, Rücksendung selbst zahlen", website: "https://example.com/marktplatz-g" },
];

export interface FixtureStore {
  id: string;
  merchantId: string;
  name: string;
  address: string;
  location: GeoPoint;
  handlingMinutes: number;
  openingHours: OpeningInterval[];
}

export const STORES: FixtureStore[] = [
  {
    id: "s-elektro-ralf-kraemerstr",
    merchantId: "m-elektro-ralf",
    name: "Elektro-Ralf",
    address: "Krämerstraße 12, 52062 Aachen",
    location: { lat: 50.77555, lng: 6.08372 },
    handlingMinutes: 4,
    openingHours: hours(MON_SAT, "10:00", "20:00"),
  },
  {
    id: "s-case-corner-aquis",
    merchantId: "m-case-corner",
    name: "Case Corner (Aquis Plaza)",
    address: "Adalbertstraße 100, 52062 Aachen",
    location: { lat: 50.77385, lng: 6.09380 },
    handlingMinutes: 4,
    openingHours: hours(MON_SAT, "10:00", "20:00"),
  },
  {
    id: "s-handydoc-pontstr",
    merchantId: "m-handydoc",
    name: "HandyDoc",
    address: "Pontstraße 41, 52062 Aachen",
    location: { lat: 50.77960, lng: 6.07990 },
    handlingMinutes: 4,
    openingHours: [...hours(MON_FRI, "10:00", "19:00"), ...hours([6], "10:00", "16:00")],
  },
  {
    id: "s-kabel-co-arkaden",
    merchantId: "m-kabel-co",
    name: "Kabel & Co. (Aachen Arkaden)",
    address: "Trierer Straße 1, 52078 Aachen",
    location: { lat: 50.76550, lng: 6.11650 },
    handlingMinutes: 4,
    openingHours: hours(MON_SAT, "09:30", "20:00"),
  },
];

export interface FixtureInventory {
  storeId: string;
  productId: string;
  priceCents: number;
  /** Farbe → Stückzahl. 0 = nicht vorrätig. */
  stock: Record<string, number>;
}

export const INVENTORY: FixtureInventory[] = [
  { storeId: "s-elektro-ralf-kraemerstr", productId: "p-silikon-magsafe-14", priceCents: 2499, stock: { schwarz: 3, blau: 1, rot: 2, salbei: 0 } },
  { storeId: "s-elektro-ralf-kraemerstr", productId: "p-usbc-kabel-1m", priceCents: 1999, stock: { weiss: 6 } },
  { storeId: "s-elektro-ralf-kraemerstr", productId: "p-netzteil-20w", priceCents: 2299, stock: { weiss: 2 } },
  { storeId: "s-case-corner-aquis", productId: "p-clear-magsafe-14", priceCents: 1999, stock: { schwarz: 2, salbei: 4, sand: 1 } },
  { storeId: "s-handydoc-pontstr", productId: "p-silikon-14", priceCents: 2199, stock: { schwarz: 5, salbei: 1, sand: 2, blau: 0 } },
  { storeId: "s-kabel-co-arkaden", productId: "p-leder-14", priceCents: 2249, stock: { schwarz: 2, blau: 1 } },
  { storeId: "s-kabel-co-arkaden", productId: "p-usbc-kabel-1m", priceCents: 1499, stock: { weiss: 12 } },
];

export interface FixtureOnlineOffer {
  id: string;
  merchantId: string;
  productId: string;
  priceCents: number;
  colors: string[];
  url: string;
  shippingOptionIds: string[];
}

export const SHIPPING_OPTIONS: (ShippingOption & { merchantId: string })[] = [
  { id: "so-c-kurier", merchantId: "m-shop-c", label: "Express-Kurier", kind: "courier", cutoff: "14:45", shipWeekdays: MON_SAT, courierMinutes: 100, costCents: 990 },
  { id: "so-c-dhl", merchantId: "m-shop-c", label: "DHL", kind: "parcel", cutoff: "16:00", shipWeekdays: MON_FRI, transitDays: 1, windowStart: "09:00", windowEnd: "18:00", costCents: 0 },
  { id: "so-d-sameday", merchantId: "m-shop-d", label: "Same Day", kind: "same_day", cutoff: "15:30", shipWeekdays: MON_SAT, windowStart: "18:00", windowEnd: "21:00", costCents: 490 },
  { id: "so-e-dhl", merchantId: "m-shop-e", label: "DHL", kind: "parcel", cutoff: "18:00", shipWeekdays: MON_FRI, transitDays: 1, deliveryWeekdays: MON_SAT, windowStart: "10:00", windowEnd: "14:00", costCents: 0 },
  { id: "so-f-hermes", merchantId: "m-shop-f", label: "Hermes", kind: "parcel", cutoff: "20:00", shipWeekdays: MON_FRI, transitDays: 1, deliveryWeekdays: MON_SAT, windowStart: "08:00", windowEnd: "20:00", costCents: 395 },
  { id: "so-g-standard", merchantId: "m-marktplatz-g", label: "Standard (Versand aus Polen)", kind: "parcel", cutoff: "23:00", shipWeekdays: MON_SAT, transitDays: 2, deliveryWeekdays: MON_SAT, windowStart: "08:00", windowEnd: "20:00", costCents: 0 },
];

export const ONLINE_OFFERS: FixtureOnlineOffer[] = [
  { id: "o-c-silikon-magsafe", merchantId: "m-shop-c", productId: "p-silikon-magsafe-14", priceCents: 1999, colors: ["schwarz", "blau", "salbei", "sand"], url: "https://example.com/shop-c/silikon-magsafe-14", shippingOptionIds: ["so-c-kurier", "so-c-dhl"] },
  { id: "o-d-silikon", merchantId: "m-shop-d", productId: "p-silikon-14", priceCents: 1999, colors: ["schwarz", "blau", "sand", "rot"], url: "https://example.com/shop-d/silikon-14", shippingOptionIds: ["so-d-sameday"] },
  { id: "o-e-silikon-magsafe", merchantId: "m-shop-e", productId: "p-silikon-magsafe-14", priceCents: 1799, colors: ["schwarz", "blau", "salbei", "sand", "rot"], url: "https://example.com/shop-e/silikon-magsafe-14", shippingOptionIds: ["so-e-dhl"] },
  { id: "o-e-kabel", merchantId: "m-shop-e", productId: "p-usbc-kabel-1m", priceCents: 1299, colors: ["weiss"], url: "https://example.com/shop-e/usbc-kabel", shippingOptionIds: ["so-e-dhl"] },
  { id: "o-f-outdoor", merchantId: "m-shop-f", productId: "p-outdoor-14", priceCents: 2709, colors: ["schwarz"], url: "https://example.com/shop-f/outdoor-14", shippingOptionIds: ["so-f-hermes"] },
  { id: "o-g-silikon-2er", merchantId: "m-marktplatz-g", productId: "p-silikon-14-2er", priceCents: 1249, colors: ["schwarz", "blau", "salbei"], url: "https://example.com/marktplatz-g/silikon-2er", shippingOptionIds: ["so-g-standard"] },
  { id: "o-g-netzteil", merchantId: "m-marktplatz-g", productId: "p-netzteil-20w", priceCents: 899, colors: ["weiss"], url: "https://example.com/marktplatz-g/netzteil-20w", shippingOptionIds: ["so-g-standard"] },
];

/** Stand des Bestands in den Testdaten. */
export const INVENTORY_UPDATED_AT = "2026-12-18T14:15:00+01:00";

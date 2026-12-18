import type { Pool } from "pg";
import type { OnlineOffer, ShippingOption, StoreOffer, Weekday } from "@/lib/domain";
import { queryTerms } from "./search-text";
import type { LocalInventorySource, OfferQuery, OnlineOfferSource } from "./types";

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : undefined);
const likePatterns = (text: string) => queryTerms(text).map((t) => `%${t.replace(/[%_\\]/g, "\\$&")}%`);

/** Lokaler Bestand aus Postgres. Läden im Umkreis per PostGIS (ST_DWithin). */
export class PostgresInventorySource implements LocalInventorySource {
  readonly name = "postgres";
  constructor(private readonly pool: Pool) {}

  async findStoreOffers(query: OfferQuery): Promise<StoreOffer[]> {
    const patterns = likePatterns(query.text);
    if (patterns.length === 0) return [];
    const { rows } = await this.pool.query(
      `SELECT s.id AS store_id, s.name AS store_name, s.address, s.timezone, s.handling_minutes, s.inventory_source,
              ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lng,
              m.id AS merchant_id, m.name AS merchant_name, m.logo, m.rating, m.review_count, m.return_policy,
              p.id AS product_id, p.title, p.category,
              min(i.price_cents) AS price_cents,
              array_agg(i.color ORDER BY i.color) FILTER (WHERE i.quantity > 0) AS colors,
              max(i.updated_at) AS updated_at,
              (SELECT json_agg(json_build_object('weekday', h.weekday, 'opens', to_char(h.opens, 'HH24:MI'), 'closes', to_char(h.closes, 'HH24:MI')))
                 FROM opening_hours h WHERE h.store_id = s.id) AS opening_hours
         FROM stores s
         JOIN merchants m ON m.id = s.merchant_id
         JOIN store_inventory i ON i.store_id = s.id
         JOIN products p ON p.id = i.product_id
        WHERE ST_DWithin(s.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3)
          AND p.search_text ILIKE ALL ($4::text[])
        GROUP BY s.id, m.id, p.id
       HAVING bool_or(i.quantity > 0)`,
      [query.origin.lng, query.origin.lat, query.radiusMeters, patterns],
    );
    return rows.map((r) => ({
      kind: "store",
      id: `${r.store_id}:${r.product_id}`,
      product: { id: r.product_id, title: r.title, category: r.category },
      merchant: { id: r.merchant_id, name: r.merchant_name, logo: r.logo, rating: Number(r.rating), reviewCount: r.review_count, returnPolicy: r.return_policy },
      store: {
        id: r.store_id,
        name: r.store_name,
        address: r.address,
        location: { lat: Number(r.lat), lng: Number(r.lng) },
        timezone: r.timezone,
        openingHours: (r.opening_hours ?? []).map((h: { weekday: number; opens: string; closes: string }) => ({ ...h, weekday: h.weekday as Weekday })),
        handlingMinutes: r.handling_minutes,
      },
      priceCents: r.price_cents,
      colorsInStock: r.colors ?? [],
      source: r.inventory_source,
      inventoryUpdatedAt: new Date(r.updated_at).toISOString(),
    }));
  }
}

/** Online-Angebote aus Postgres (später befüllt aus Affiliate-Feeds). */
export class PostgresOnlineSource implements OnlineOfferSource {
  readonly name = "postgres";
  constructor(private readonly pool: Pool) {}

  async findOnlineOffers(query: OfferQuery): Promise<OnlineOffer[]> {
    const patterns = likePatterns(query.text);
    if (patterns.length === 0) return [];
    const { rows } = await this.pool.query(
      `SELECT o.id, o.price_cents, o.colors, o.url, o.timezone, o.source,
              m.id AS merchant_id, m.name AS merchant_name, m.logo, m.rating, m.review_count, m.return_policy,
              p.id AS product_id, p.title, p.category,
              json_agg(json_build_object(
                'id', so.id, 'label', so.label, 'kind', so.kind, 'cutoff', to_char(so.cutoff, 'HH24:MI'),
                'ship_weekdays', so.ship_weekdays, 'courier_minutes', so.courier_minutes, 'transit_days', so.transit_days,
                'delivery_weekdays', so.delivery_weekdays, 'window_start', to_char(so.window_start, 'HH24:MI'),
                'window_end', to_char(so.window_end, 'HH24:MI'), 'cost_cents', so.cost_cents)) AS shipping
         FROM online_offers o
         JOIN merchants m ON m.id = o.merchant_id
         JOIN products p ON p.id = o.product_id
         JOIN online_offer_shipping os ON os.offer_id = o.id
         JOIN shipping_options so ON so.id = os.shipping_option_id
        WHERE p.search_text ILIKE ALL ($1::text[])
        GROUP BY o.id, m.id, p.id`,
      [patterns],
    );
    return rows.map((r) => ({
      kind: "online",
      id: r.id,
      product: { id: r.product_id, title: r.title, category: r.category },
      merchant: { id: r.merchant_id, name: r.merchant_name, logo: r.logo, rating: Number(r.rating), reviewCount: r.review_count, returnPolicy: r.return_policy },
      timezone: r.timezone,
      priceCents: r.price_cents,
      colorsInStock: r.colors,
      shippingOptions: r.shipping.map(toShippingOption),
      url: r.url,
      source: r.source,
    }));
  }
}

function toShippingOption(s: Record<string, any>): ShippingOption {
  return {
    id: s.id,
    label: s.label,
    kind: s.kind,
    cutoff: s.cutoff,
    shipWeekdays: s.ship_weekdays,
    courierMinutes: s.courier_minutes ?? undefined,
    transitDays: s.transit_days ?? undefined,
    deliveryWeekdays: s.delivery_weekdays ?? undefined,
    windowStart: hhmm(s.window_start),
    windowEnd: hhmm(s.window_end),
    costCents: s.cost_cents,
  };
}

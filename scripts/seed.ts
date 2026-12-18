/**
 * Schreibt die Testdaten aus src/lib/sources/fixtures/aachen.ts nach Postgres.
 * Danach läuft die App mit DATA_SOURCE=postgres auf denselben Daten.
 */
import { Client } from "pg";
import * as data from "../src/lib/sources/fixtures/aachen";
import { searchTextFor } from "../src/lib/sources/search-text";

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL ?? "postgres://tth:tth@localhost:5432/time_to_hand" });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("TRUNCATE online_offer_shipping, online_offers, shipping_options, store_inventory, opening_hours, stores, products, merchants CASCADE");

    for (const m of data.MERCHANTS) {
      await client.query(
        "INSERT INTO merchants (id, type, name, logo, rating, review_count, return_policy, website) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
        [m.id, m.type, m.name, m.logo, m.rating, m.reviewCount, m.returnPolicy, m.website ?? null],
      );
    }
    for (const p of data.PRODUCTS) {
      await client.query("INSERT INTO products (id, title, category, search_text) VALUES ($1,$2,$3,$4)", [p.id, p.title, p.category, searchTextFor(p.title, p.keywords)]);
    }
    for (const s of data.STORES) {
      await client.query(
        "INSERT INTO stores (id, merchant_id, name, address, location, timezone, handling_minutes) VALUES ($1,$2,$3,$4, ST_SetSRID(ST_MakePoint($5,$6),4326)::geography, $7, $8)",
        [s.id, s.merchantId, s.name, s.address, s.location.lng, s.location.lat, data.TIMEZONE, s.handlingMinutes],
      );
      for (const h of s.openingHours) {
        await client.query("INSERT INTO opening_hours (store_id, weekday, opens, closes) VALUES ($1,$2,$3,$4)", [s.id, h.weekday, h.opens, h.closes]);
      }
    }
    for (const inv of data.INVENTORY) {
      for (const [color, quantity] of Object.entries(inv.stock)) {
        await client.query(
          "INSERT INTO store_inventory (store_id, product_id, color, quantity, price_cents, updated_at) VALUES ($1,$2,$3,$4,$5,$6)",
          [inv.storeId, inv.productId, color, quantity, inv.priceCents, data.INVENTORY_UPDATED_AT],
        );
      }
    }
    for (const so of data.SHIPPING_OPTIONS) {
      await client.query(
        `INSERT INTO shipping_options (id, merchant_id, label, kind, cutoff, ship_weekdays, courier_minutes, transit_days, delivery_weekdays, window_start, window_end, cost_cents)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [so.id, so.merchantId, so.label, so.kind, so.cutoff, so.shipWeekdays, so.courierMinutes ?? null, so.transitDays ?? null, so.deliveryWeekdays ?? null, so.windowStart ?? null, so.windowEnd ?? null, so.costCents],
      );
    }
    for (const o of data.ONLINE_OFFERS) {
      await client.query(
        "INSERT INTO online_offers (id, merchant_id, product_id, price_cents, colors, url, timezone) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [o.id, o.merchantId, o.productId, o.priceCents, o.colors, o.url, data.TIMEZONE],
      );
      for (const sid of o.shippingOptionIds) {
        await client.query("INSERT INTO online_offer_shipping (offer_id, shipping_option_id) VALUES ($1,$2)", [o.id, sid]);
      }
    }
    await client.query("COMMIT");
    console.log(`Testdaten Aachen geladen: ${data.STORES.length} Läden, ${data.PRODUCTS.length} Produkte, ${data.ONLINE_OFFERS.length} Online-Angebote.`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

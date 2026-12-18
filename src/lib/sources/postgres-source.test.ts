import { Pool } from "pg";
import { afterAll, describe, expect, it } from "vitest";
import { searchOffers } from "@/lib/search";
import { EstimatedTravelTimeProvider } from "./estimated-travel";
import { FixtureInventorySource, FixtureOnlineSource } from "./fixture-source";
import { PostgresInventorySource, PostgresOnlineSource } from "./postgres-source";

// Läuft nur, wenn eine Datenbank mit Seed erreichbar ist (TEST_DATABASE_URL).
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Postgres-Datenquelle", () => {
  const pool = new Pool({ connectionString: url });
  afterAll(() => pool.end());
  const travel = new EstimatedTravelTimeProvider();
  const now = new Date("2026-12-18T14:20:00+01:00");

  it("liefert dieselben Ergebnisse wie die Testdaten im Code", async () => {
    const pg = await searchOffers({ q: "Handyhülle iPhone 14", now }, { inventory: [new PostgresInventorySource(pool)], online: [new PostgresOnlineSource(pool)], travel });
    const fx = await searchOffers({ q: "Handyhülle iPhone 14", now }, { inventory: [new FixtureInventorySource()], online: [new FixtureOnlineSource()], travel });
    const view = (r: typeof pg) => r.results.map((x) => [x.offer.id, x.inHandAt.toISOString(), x.totalCents, [...x.offer.colorsInStock].sort()]);
    expect(view(pg)).toEqual(view(fx));
  });

  it("Umkreissuche per PostGIS blendet weit entfernte Läden aus", async () => {
    const res = await new PostgresInventorySource(pool).findStoreOffers({ text: "Hülle iPhone 14", origin: { lat: 50.77436, lng: 6.08597 }, radiusMeters: 1500 });
    expect(res.map((r) => r.merchant.name).sort()).toEqual(["Case Corner", "Elektro-Ralf", "HandyDoc"]);
  });
});

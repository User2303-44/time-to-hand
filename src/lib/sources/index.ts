import { getPool } from "@/lib/db";
import { EstimatedTravelTimeProvider } from "./estimated-travel";
import { FixtureInventorySource, FixtureOnlineSource } from "./fixture-source";
import { PostgresInventorySource, PostgresOnlineSource } from "./postgres-source";
import type { LocalInventorySource, OnlineOfferSource, TravelTimeProvider } from "./types";

export interface DataSources {
  inventory: LocalInventorySource[];
  online: OnlineOfferSource[];
  travel: TravelTimeProvider;
}

/**
 * Stellt die Datenquellen zusammen. Echte Anbindungen (Shopify POS,
 * Affiliate-Feeds, Routing-API) werden hier ergänzt, z. B.:
 *   inventory: [new ShopifyPosSource(...), new PostgresInventorySource(pool)]
 */
export function getDataSources(): DataSources {
  const travel = new EstimatedTravelTimeProvider();
  if ((process.env.DATA_SOURCE ?? "fixtures") === "postgres") {
    const pool = getPool();
    return { inventory: [new PostgresInventorySource(pool)], online: [new PostgresOnlineSource(pool)], travel };
  }
  return { inventory: [new FixtureInventorySource()], online: [new FixtureOnlineSource()], travel };
}

export type * from "./types";

import type { Merchant, OnlineOffer, ProductRef, StoreOffer } from "@/lib/domain";
import { distanceMeters } from "@/lib/geo";
import * as data from "./fixtures/aachen";
import { matchesQuery, searchTextFor } from "./search-text";
import type { LocalInventorySource, OfferQuery, OnlineOfferSource } from "./types";

const products = new Map(data.PRODUCTS.map((p) => [p.id, { ...p, searchText: searchTextFor(p.title, p.keywords) }]));
const merchants = new Map(data.MERCHANTS.map((m) => [m.id, m]));
const stores = new Map(data.STORES.map((s) => [s.id, s]));
const shipping = new Map(data.SHIPPING_OPTIONS.map((s) => [s.id, s]));

function productRef(id: string): ProductRef {
  const p = products.get(id)!;
  return { id: p.id, title: p.title, category: p.category };
}

function merchant(id: string): Merchant {
  const { type: _type, website: _website, ...m } = merchants.get(id)!;
  return m;
}

function productMatches(productId: string, text: string): boolean {
  return matchesQuery(products.get(productId)!.searchText, text);
}

/** Lokaler Bestand aus den Testdaten im Code. Ersetzt später durch Shopify POS. */
export class FixtureInventorySource implements LocalInventorySource {
  readonly name = "fixtures";

  async findStoreOffers(query: OfferQuery): Promise<StoreOffer[]> {
    return data.INVENTORY.filter((inv) => productMatches(inv.productId, query.text))
      .map((inv) => ({ inv, store: stores.get(inv.storeId)! }))
      .filter(({ store }) => distanceMeters(query.origin, store.location) <= query.radiusMeters)
      .map(({ inv, store }) => ({
        kind: "store" as const,
        id: `${inv.storeId}:${inv.productId}`,
        product: productRef(inv.productId),
        merchant: merchant(store.merchantId),
        store: {
          id: store.id,
          name: store.name,
          address: store.address,
          location: store.location,
          timezone: data.TIMEZONE,
          openingHours: store.openingHours,
          handlingMinutes: store.handlingMinutes,
        },
        priceCents: inv.priceCents,
        colorsInStock: Object.entries(inv.stock).filter(([, n]) => n > 0).map(([c]) => c),
        source: this.name,
        inventoryUpdatedAt: data.INVENTORY_UPDATED_AT,
      }))
      .filter((o) => o.colorsInStock.length > 0);
  }
}

/** Online-Angebote aus den Testdaten im Code. Ersetzt später durch Affiliate-Feeds. */
export class FixtureOnlineSource implements OnlineOfferSource {
  readonly name = "fixtures";

  async findOnlineOffers(query: OfferQuery): Promise<OnlineOffer[]> {
    return data.ONLINE_OFFERS.filter((o) => productMatches(o.productId, query.text)).map((o) => ({
      kind: "online" as const,
      id: o.id,
      product: productRef(o.productId),
      merchant: merchant(o.merchantId),
      timezone: data.TIMEZONE,
      priceCents: o.priceCents,
      colorsInStock: o.colors,
      shippingOptions: o.shippingOptionIds.map((id) => {
        const { merchantId: _m, ...opt } = shipping.get(id)!;
        return opt;
      }),
      url: o.url,
      source: this.name,
    }));
  }
}

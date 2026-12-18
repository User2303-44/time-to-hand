import { NextResponse, type NextRequest } from "next/server";
import { searchOffers } from "@/lib/search";
import { parseSearchParams } from "@/lib/search-params";

export const dynamic = "force-dynamic";

/** GET /api/search?q=Handyhülle+iPhone+14&mode=walk&sort=time&deadline=today */
export async function GET(req: NextRequest) {
  const params = parseSearchParams(Object.fromEntries(req.nextUrl.searchParams));
  if (!params.q) return NextResponse.json({ error: "Parameter q fehlt" }, { status: 400 });
  const res = await searchOffers(params);
  return NextResponse.json({
    query: res.query,
    now: res.now.toISOString(),
    mode: res.mode,
    origin: res.origin,
    sources: res.sources,
    totalBeforeFilters: res.totalBeforeFilters,
    results: res.results.map((r) => ({
      way: r.way,
      offerId: r.offer.id,
      product: r.offer.product,
      merchant: r.offer.merchant,
      inHandAt: r.inHandAt.toISOString(),
      minutesToHand: r.minutesToHand,
      priceCents: r.offer.priceCents,
      shippingCents: r.shippingCents,
      totalCents: r.totalCents,
      colorsInStock: r.offer.colorsInStock,
      ...(r.way === "pickup"
        ? {
            store: { id: r.offer.store.id, name: r.offer.store.name, address: r.offer.store.address, location: r.offer.store.location },
            travel: { mode: r.mode, ...r.travel },
            waitUntilOpening: r.pickup.waitUntilOpening?.toISOString() ?? null,
            closesAt: r.pickup.closesAt.toISOString(),
          }
        : {
            url: r.offer.url,
            shipping: { id: r.delivery.option.id, label: r.delivery.option.label, kind: r.delivery.option.kind },
            orderBy: r.delivery.orderBy.toISOString(),
            deliveredFrom: r.delivery.deliveredFrom.toISOString(),
          }),
    })),
  });
}

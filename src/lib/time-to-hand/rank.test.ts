import { describe, expect, it } from "vitest";
import { searchOffers } from "@/lib/search";
import { EstimatedTravelTimeProvider } from "@/lib/sources/estimated-travel";
import { FixtureInventorySource, FixtureOnlineSource } from "@/lib/sources/fixture-source";

const sources = { inventory: [new FixtureInventorySource()], online: [new FixtureOnlineSource()], travel: new EstimatedTravelTimeProvider() };
const now = new Date("2026-12-18T14:20:00+01:00");

describe("Suche mit Testdaten Aachen", () => {
  it("sortiert Läden und Online-Shops gemeinsam nach Zeit bis in die Hand", async () => {
    const res = await searchOffers({ q: "Handyhülle iPhone 14", now }, sources);
    expect(res.results).toHaveLength(9);
    const names = res.results.map((r) => r.offer.merchant.name);
    expect(names[0]).toBe("Elektro-Ralf");
    expect(names.slice(-1)[0]).toBe("[Marktplatz G]");
    const times = res.results.map((r) => r.inHandAt.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it("Filter: nur liefern, heute noch", async () => {
    const res = await searchOffers({ q: "Handyhülle iPhone 14", now, way: "delivery", deadline: "today" }, sources);
    expect(res.results.map((r) => r.offer.merchant.name)).toEqual(["[Online-Shop C]", "[Online-Shop D]"]);
    expect(res.totalBeforeFilters).toBe(9);
  });

  it("Sortierung nach Endpreis inkl. Versand", async () => {
    const res = await searchOffers({ q: "Handyhülle iPhone 14", now, sort: "price" }, sources);
    const totals = res.results.map((r) => r.totalCents);
    expect([...totals].sort((a, b) => a - b)).toEqual(totals);
    expect(res.results[0].offer.merchant.name).toBe("[Marktplatz G]");
  });

  it("Farbfilter blendet Läden ohne Bestand in der Farbe aus", async () => {
    const res = await searchOffers({ q: "Handyhülle iPhone 14", now, color: "rot", way: "pickup" }, sources);
    expect(res.results.map((r) => r.offer.merchant.name)).toEqual(["Elektro-Ralf"]);
  });

  it("Auto statt zu Fuß verändert die Ladenzeiten", async () => {
    const walk = await searchOffers({ q: "Hülle iPhone 14", now, way: "pickup" }, sources);
    const car = await searchOffers({ q: "Hülle iPhone 14", now, way: "pickup", mode: "car" }, sources);
    const kcWalk = walk.results.find((r) => r.offer.merchant.id === "m-kabel-co")!;
    const kcCar = car.results.find((r) => r.offer.merchant.id === "m-kabel-co")!;
    expect(kcCar.minutesToHand).toBeLessThan(kcWalk.minutesToHand);
  });

  it("unbekannter Suchbegriff liefert nichts", async () => {
    const res = await searchOffers({ q: "Waschmaschine", now }, sources);
    expect(res.results).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";
import type { OpeningInterval, Weekday } from "@/lib/domain";
import { computeStorePickup } from "./store-pickup";

const TZ = "Europe/Berlin";
const monSat = (opens: string, closes: string): OpeningInterval[] =>
  ([1, 2, 3, 4, 5, 6] as Weekday[]).map((weekday) => ({ weekday, opens, closes }));

const base = { handlingMinutes: 4, openingHours: monSat("10:00", "20:00"), timezone: TZ };

describe("computeStorePickup", () => {
  it("offener Laden: Weg + Zeit im Laden", () => {
    const now = new Date("2026-12-18T14:20:00+01:00"); // Freitag
    const r = computeStorePickup({ ...base, now, travelMinutes: 8 })!;
    expect(r.inHandAt.toISOString()).toBe(new Date("2026-12-18T14:32:00+01:00").toISOString());
    expect(r.openNow).toBe(true);
    expect(r.reachableBeforeClosing).toBe(true);
    expect(r.waitUntilOpening).toBeNull();
  });

  it("Ankunft kurz vor Ladenschluss reicht nicht: nächster Öffnungstag", () => {
    const now = new Date("2026-12-18T19:45:00+01:00");
    const r = computeStorePickup({ ...base, now, travelMinutes: 13 })!; // Ankunft 19:58, fertig 20:02
    expect(r.reachableBeforeClosing).toBe(false);
    expect(r.waitUntilOpening?.toISOString()).toBe(new Date("2026-12-19T10:00:00+01:00").toISOString());
    expect(r.inHandAt.toISOString()).toBe(new Date("2026-12-19T10:04:00+01:00").toISOString());
  });

  it("Samstagabend: Sonntag geschlossen, weiter am Montag", () => {
    const now = new Date("2026-12-19T21:00:00+01:00");
    const r = computeStorePickup({ ...base, now, travelMinutes: 5 })!;
    expect(r.inHandAt.toISOString()).toBe(new Date("2026-12-21T10:04:00+01:00").toISOString());
    expect(r.openNow).toBe(false);
  });

  it("vor Öffnung: Warten bis zur Öffnung", () => {
    const now = new Date("2026-12-18T09:30:00+01:00");
    const r = computeStorePickup({ ...base, now, travelMinutes: 10 })!;
    expect(r.inHandAt.toISOString()).toBe(new Date("2026-12-18T10:04:00+01:00").toISOString());
  });

  it("Mittagspause mit zwei Öffnungsfenstern", () => {
    const hours: OpeningInterval[] = [
      { weekday: 5, opens: "09:00", closes: "13:00" },
      { weekday: 5, opens: "14:30", closes: "18:30" },
    ];
    const now = new Date("2026-12-18T12:50:00+01:00");
    const r = computeStorePickup({ ...base, openingHours: hours, now, travelMinutes: 15 })!;
    expect(r.inHandAt.toISOString()).toBe(new Date("2026-12-18T14:34:00+01:00").toISOString());
  });

  it("Sommerzeit: Öffnungszeiten gelten in Ortszeit", () => {
    const now = new Date("2026-07-03T09:00:00+02:00"); // Freitag, MESZ
    const r = computeStorePickup({ ...base, now, travelMinutes: 5 })!;
    expect(r.inHandAt.toISOString()).toBe(new Date("2026-07-03T10:04:00+02:00").toISOString());
  });

  it("keine Öffnungszeiten: null", () => {
    expect(computeStorePickup({ ...base, openingHours: [], now: new Date(), travelMinutes: 5 })).toBeNull();
  });
});

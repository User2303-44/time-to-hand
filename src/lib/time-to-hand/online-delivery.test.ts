import { describe, expect, it } from "vitest";
import type { ShippingOption, Weekday } from "@/lib/domain";
import { computeDelivery, fastestDelivery } from "./online-delivery";

const TZ = "Europe/Berlin";
const MON_SAT: Weekday[] = [1, 2, 3, 4, 5, 6];
const MON_FRI: Weekday[] = [1, 2, 3, 4, 5];
const iso = (s: string) => new Date(s).toISOString();
const friday1420 = new Date("2026-12-18T14:20:00+01:00");

const courier: ShippingOption = { id: "k", label: "Kurier", kind: "courier", cutoff: "14:45", shipWeekdays: MON_SAT, courierMinutes: 100, costCents: 990 };
const sameDay: ShippingOption = { id: "s", label: "Same Day", kind: "same_day", cutoff: "15:30", shipWeekdays: MON_SAT, windowStart: "18:00", windowEnd: "21:00", costCents: 490 };
const dhl: ShippingOption = { id: "d", label: "DHL", kind: "parcel", cutoff: "18:00", shipWeekdays: MON_FRI, transitDays: 1, deliveryWeekdays: MON_SAT, windowStart: "10:00", windowEnd: "14:00", costCents: 0 };

describe("computeDelivery", () => {
  it("Kurier vor Bestellschluss: jetzt + Kurierzeit", () => {
    const d = computeDelivery(friday1420, courier, TZ)!;
    expect(d.orderToday).toBe(true);
    expect(iso(d.orderBy.toISOString())).toBe(iso("2026-12-18T14:45:00+01:00"));
    expect(d.deliveredBy.toISOString()).toBe(iso("2026-12-18T16:00:00+01:00"));
  });

  it("Kurier nach Bestellschluss: nächster Versandtag", () => {
    const d = computeDelivery(new Date("2026-12-18T15:00:00+01:00"), courier, TZ)!;
    expect(d.orderToday).toBe(false);
    expect(d.orderBy.toISOString()).toBe(iso("2026-12-19T14:45:00+01:00"));
    expect(d.deliveredBy.toISOString()).toBe(iso("2026-12-19T09:40:00+01:00"));
  });

  it("Same Day: Zeitfenster am selben Abend", () => {
    const d = computeDelivery(friday1420, sameDay, TZ)!;
    expect(d.deliveredFrom.toISOString()).toBe(iso("2026-12-18T18:00:00+01:00"));
    expect(d.deliveredBy.toISOString()).toBe(iso("2026-12-18T21:00:00+01:00"));
  });

  it("Paket Freitag: Zustellung Samstag im Zeitfenster", () => {
    const d = computeDelivery(friday1420, dhl, TZ)!;
    expect(d.deliveredBy.toISOString()).toBe(iso("2026-12-19T14:00:00+01:00"));
  });

  it("Paket Freitag nach Bestellschluss: Versand Montag, Zustellung Dienstag", () => {
    const d = computeDelivery(new Date("2026-12-18T18:30:00+01:00"), dhl, TZ)!;
    expect(d.orderBy.toISOString()).toBe(iso("2026-12-21T18:00:00+01:00"));
    expect(d.deliveredBy.toISOString()).toBe(iso("2026-12-22T14:00:00+01:00"));
  });

  it("Paket mit 2 Zustelltagen überspringt den Sonntag", () => {
    const d = computeDelivery(friday1420, { ...dhl, transitDays: 2 }, TZ)!;
    expect(d.deliveredBy.toISOString()).toBe(iso("2026-12-21T14:00:00+01:00"));
  });
});

describe("fastestDelivery", () => {
  it("wählt die Option mit der frühesten spätesten Zustellung", () => {
    expect(fastestDelivery(friday1420, [dhl, sameDay, courier], TZ)!.option.id).toBe("k");
    expect(fastestDelivery(new Date("2026-12-18T15:00:00+01:00"), [dhl, sameDay, courier], TZ)!.option.id).toBe("s");
  });
});

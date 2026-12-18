import type { ShippingOption } from "@/lib/domain";
import { addDays, addMinutes, atLocalTime, localDateOf, parseClock, weekdayOf, type LocalDate } from "./zoned-time";

export interface OnlineDelivery {
  option: ShippingOption;
  /** Bis wann bestellt werden muss, damit diese Zustellung gilt. */
  orderBy: Date;
  /** Früheste Zustellung (Beginn des Zeitfensters). */
  deliveredFrom: Date;
  /** Späteste Zustellung laut Shop. Danach wird sortiert. */
  deliveredBy: Date;
  /** Bestellschluss heute noch erreichbar. */
  orderToday: boolean;
}

/**
 * Rechnet für eine Versandoption aus, wann die Lieferung spätestens da ist.
 * - Kurier: Bestellung bis Bestellschluss, Zustellung binnen `courierMinutes`.
 * - Same Day: Bestellung bis Bestellschluss, Zustellung im Zeitfenster am selben Tag.
 * - Paket: Versand am Bestelltag, Zustellung nach `transitDays` Zustelltagen im Zeitfenster.
 * Ist der Bestellschluss heute vorbei, zählt der nächste Versandtag.
 *
 * Feiertage sind noch nicht berücksichtigt (TODO: Feiertagskalender NRW).
 */
export function computeDelivery(now: Date, option: ShippingOption, timezone: string, lookaheadDays = 14): OnlineDelivery | null {
  const today = localDateOf(now, timezone);
  const cutoffMinutes = parseClock(option.cutoff);

  for (let offset = 0; offset <= lookaheadDays; offset++) {
    const shipDay = addDays(today, offset);
    if (!option.shipWeekdays.includes(weekdayOf(shipDay))) continue;
    const orderBy = atLocalTime(shipDay, cutoffMinutes, timezone);
    if (orderBy <= now) continue;

    const orderToday = offset === 0;
    const window = deliveryWindow(now, option, shipDay, orderToday, timezone);
    if (!window) return null;
    return { option, orderBy, orderToday, ...window };
  }
  return null;
}

function deliveryWindow(now: Date, option: ShippingOption, shipDay: LocalDate, orderToday: boolean, tz: string) {
  switch (option.kind) {
    case "courier": {
      const minutes = option.courierMinutes ?? 120;
      // Bestellt man an einem späteren Tag, startet der Kurier frühestens zu Fensterbeginn.
      const start = orderToday ? now : atLocalTime(shipDay, parseClock(option.windowStart ?? "08:00"), tz);
      return { deliveredFrom: start, deliveredBy: addMinutes(start, minutes) };
    }
    case "same_day": {
      return {
        deliveredFrom: atLocalTime(shipDay, parseClock(option.windowStart ?? "18:00"), tz),
        deliveredBy: atLocalTime(shipDay, parseClock(option.windowEnd ?? "22:00"), tz),
      };
    }
    case "parcel": {
      const deliveryDays = option.deliveryWeekdays ?? [1, 2, 3, 4, 5, 6];
      let remaining = option.transitDays ?? 1;
      let day = shipDay;
      for (let guard = 0; remaining > 0 && guard < 30; guard++) {
        day = addDays(day, 1);
        if (deliveryDays.includes(weekdayOf(day))) remaining--;
      }
      if (remaining > 0) return null;
      return {
        deliveredFrom: atLocalTime(day, parseClock(option.windowStart ?? "08:00"), tz),
        deliveredBy: atLocalTime(day, parseClock(option.windowEnd ?? "20:00"), tz),
      };
    }
  }
}

/** Schnellste Versandoption eines Angebots (nach spätester Zustellung). */
export function fastestDelivery(now: Date, options: ShippingOption[], timezone: string): OnlineDelivery | null {
  let best: OnlineDelivery | null = null;
  for (const o of options) {
    const d = computeDelivery(now, o, timezone);
    if (d && (!best || d.deliveredBy < best.deliveredBy)) best = d;
  }
  return best;
}

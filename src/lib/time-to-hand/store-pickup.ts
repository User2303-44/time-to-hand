import type { OpeningInterval } from "@/lib/domain";
import { addDays, addMinutes, atLocalTime, localDateOf, parseClock, weekdayOf } from "./zoned-time";

export interface StorePickupInput {
  now: Date;
  travelMinutes: number;
  handlingMinutes: number;
  openingHours: OpeningInterval[];
  timezone: string;
  /** Wie viele Tage im Voraus nach einer Öffnungszeit gesucht wird. */
  lookaheadDays?: number;
}

export interface StorePickup {
  /** Ankunft am Laden. */
  arrivalAt: Date;
  /** Zeitpunkt, zu dem man das Produkt in der Hand hält. */
  inHandAt: Date;
  /** Öffnungsbeginn, falls man bei Ankunft warten müsste (sonst null). */
  waitUntilOpening: Date | null;
  /** Ladenschluss des Öffnungsfensters, in dem abgeholt wird. */
  closesAt: Date;
  /** Laden hat jetzt geöffnet. */
  openNow: boolean;
  /** Abholung klappt, wenn man sofort losgeht (ohne auf eine Öffnung zu warten). */
  reachableBeforeClosing: boolean;
}

/**
 * Rechnet aus, wann man ein vorrätiges Produkt aus einem Laden in der Hand hält:
 * Ankunft = jetzt + Weg. Hat der Laden dann offen und bleibt lange genug offen
 * (Ladenschluss ≥ Ankunft + Zeit im Laden), ist es Ankunft + Zeit im Laden.
 * Sonst zählt das nächste Öffnungsfenster, in dem man es schafft.
 * Gibt null zurück, wenn innerhalb von `lookaheadDays` keine Öffnung passt.
 */
export function computeStorePickup(input: StorePickupInput): StorePickup | null {
  const { now, travelMinutes, handlingMinutes, openingHours, timezone } = input;
  const lookahead = input.lookaheadDays ?? 7;
  const arrivalAt = addMinutes(now, travelMinutes);
  const today = localDateOf(now, timezone);

  let openNow = false;
  for (const w of windowsOn(today, openingHours, timezone)) {
    if (w.opens <= now && now < w.closes) openNow = true;
  }

  for (let offset = 0; offset <= lookahead; offset++) {
    const day = addDays(today, offset);
    for (const w of windowsOn(day, openingHours, timezone)) {
      const start = arrivalAt > w.opens ? arrivalAt : w.opens;
      const inHandAt = addMinutes(start, handlingMinutes);
      if (inHandAt <= w.closes) {
        const waits = start.getTime() !== arrivalAt.getTime();
        return {
          arrivalAt,
          inHandAt,
          waitUntilOpening: waits ? w.opens : null,
          closesAt: w.closes,
          openNow,
          reachableBeforeClosing: !waits,
        };
      }
    }
  }
  return null;
}

function windowsOn(day: ReturnType<typeof localDateOf>, hours: OpeningInterval[], tz: string) {
  const weekday = weekdayOf(day);
  return hours
    .filter((h) => h.weekday === weekday)
    .map((h) => ({ opens: atLocalTime(day, parseClock(h.opens), tz), closes: atLocalTime(day, parseClock(h.closes), tz) }))
    .sort((a, b) => a.opens.getTime() - b.opens.getTime());
}

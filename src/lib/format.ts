import type { TravelMode } from "@/lib/domain";
import { TIMEZONE } from "@/lib/sources/fixtures/aachen";
import type { RankedResult } from "@/lib/time-to-hand/rank";
import { diffMinutes, localDateOf, addDays } from "@/lib/time-to-hand/zoned-time";

export const MODE_LABELS: Record<TravelMode, string> = {
  walk: "zu Fuß",
  bike: "mit dem Rad",
  transit: "mit Bus & Bahn",
  car: "mit dem Auto",
};

export function euro(cents: number): string {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function clock(d: Date): string {
  return new Intl.DateTimeFormat("de-DE", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit" }).format(d);
}

export function weekdayShort(d: Date): string {
  return new Intl.DateTimeFormat("de-DE", { timeZone: TIMEZONE, weekday: "short" }).format(d);
}

export function dayLabel(d: Date, now: Date): string {
  const target = localDateOf(d, TIMEZONE);
  const today = localDateOf(now, TIMEZONE);
  const same = (a: typeof today, b: typeof today) => a.year === b.year && a.month === b.month && a.day === b.day;
  if (same(target, today)) return "heute";
  if (same(target, addDays(today, 1))) return "morgen";
  return new Intl.DateTimeFormat("de-DE", { timeZone: TIMEZONE, weekday: "short", day: "2-digit", month: "2-digit" }).format(d);
}

export function distance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

/** Zeit-Bucket für die Zwischenüberschriften der Ergebnisliste. */
export function bucketLabel(r: RankedResult, now: Date): string {
  const minutes = diffMinutes(r.inHandAt, now);
  if (minutes < 60) return "In unter 1 Stunde";
  const day = dayLabel(r.inHandAt, now);
  if (day === "heute") return "Heute noch";
  if (day === "morgen") return `Morgen, ${new Intl.DateTimeFormat("de-DE", { timeZone: TIMEZONE, weekday: "long" }).format(r.inHandAt)}`;
  return "In 2 oder mehr Tagen";
}

/** Große Zeitangabe links in der Ergebniszeile. */
export function etaHeadline(r: RankedResult, now: Date): string {
  if (r.way === "pickup") {
    if (r.pickup.waitUntilOpening) return `${dayLabel(r.inHandAt, now)} ${clock(r.inHandAt)}`;
    return `${r.minutesToHand} Min.`;
  }
  const d = r.delivery;
  if (d.option.kind === "courier") return `bis ${clock(d.deliveredBy)}`;
  const span = `${shortHour(d.deliveredFrom)}–${shortHour(d.deliveredBy)}`;
  return dayLabel(d.deliveredBy, now) === "heute" ? `${span} Uhr` : `${weekdayShort(d.deliveredBy)} ${span}`;
}

/** "10" statt "10:00", aber "10:30" bleibt. */
function shortHour(d: Date): string {
  const t = clock(d);
  return t.endsWith(":00") ? String(Number(t.slice(0, 2))) : t;
}

export function etaSubline(r: RankedResult, now: Date): string {
  if (r.way === "pickup") {
    const mode = MODE_LABELS[r.mode];
    if (r.pickup.waitUntilOpening) return `öffnet ${dayLabel(r.pickup.waitUntilOpening, now)} ${clock(r.pickup.waitUntilOpening)}`;
    return `${r.travel.minutes} Min. ${mode} + Abholung`;
  }
  return `${dayLabel(r.delivery.deliveredBy, now)}, ${r.delivery.option.label}`;
}

export function detailLine(r: RankedResult, now: Date): string {
  if (r.way === "pickup") {
    const s = r.offer.store;
    return `${s.address} · ${distance(r.travel.meters)} · offen bis ${clock(r.pickup.closesAt)} · Bestand live`;
  }
  const d = r.delivery;
  const order = d.orderToday ? `Bestellen bis ${clock(d.orderBy)}` : `Bestellen bis ${dayLabel(d.orderBy, now)} ${clock(d.orderBy)}`;
  const cost = d.option.costCents > 0 ? `inkl. ${euro(d.option.costCents)} Versand` : "kostenloser Versand";
  return `${order} · ${cost}`;
}

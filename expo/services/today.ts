/**
 * What is different today.
 *
 * Places and lines are fixed at birth, so on their own they never change. Three things
 * do change every day, and this module works them out from the real sky:
 *
 * - the sky right now: where each planet is, seen from home, this minute;
 * - today's moments: the minute a planet is back in the same compass direction from
 *   home as it was at birth (once a day for most planets, at a different time each day);
 * - countdowns: how many days an active window has left, or how long until the next.
 *
 * Pure functions of (birth, home, time), testable outside the app.
 */

import { norm180, readCity, type BirthMoment, type PlacePlanet } from './places';
import { planetDirections, type Home, type PlanetDirection } from './compass';
import { placeTiming, type TimingWindow } from './places-timing';
import type { City } from '@/data/cities';

type Spot = Pick<Home, 'lat' | 'lon'>;

/** A Date as the engine's moment type (UT, so no offset). Minutes may be fractional. */
export function momentFromDate(d: Date): BirthMoment {
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes() + d.getUTCSeconds() / 60,
    utcOffsetMinutes: 0,
  };
}

/** Where each planet is right now, seen from `home`. */
export function skyNow(home: Spot, now: Date = new Date()): PlanetDirection[] {
  return planetDirections(momentFromDate(now), home);
}

export interface Moment {
  planet: PlacePlanet;
  /** The instant the planet is back in its birth direction. */
  at: Date;
  /** The shared compass direction, degrees clockwise from north. */
  azimuth: number;
  /** True when the planet is above the horizon at that instant. */
  visible: boolean;
}

const STEP_MIN = 4;
const MIN = 60000;

/**
 * Every instant in [from, from + hours) when a planet's direction from `home` equals
 * its direction at birth, soonest first. The sky turns once a day, so most planets get
 * one moment per day; near the poles a planet can circle without ever reaching its
 * birth direction, and then it simply has none.
 */
export function alignmentMoments(birth: BirthMoment, home: Spot, from: Date = new Date(), hours = 24): Moment[] {
  const natal = new Map(planetDirections(birth, home).map((d) => [d.planet, d.azimuth]));
  const at = (t: number) => planetDirections(momentFromDate(new Date(t)), home);
  const gap = (dirs: PlanetDirection[], planet: PlacePlanet) =>
    norm180(dirs.find((d) => d.planet === planet)!.azimuth - natal.get(planet)!);

  const start = from.getTime();
  const steps = Math.ceil((hours * 60) / STEP_MIN);
  const out: Moment[] = [];
  let prev = at(start);

  for (let i = 1; i <= steps; i++) {
    const t1 = start + i * STEP_MIN * MIN;
    const next = at(t1);
    for (const planet of natal.keys()) {
      const a = gap(prev, planet);
      const b = gap(next, planet);
      // A real crossing changes sign through zero. The jump at ±180° (the opposite
      // direction) also changes sign, but with both ends far from zero.
      if (a === 0 || (a < 0) !== (b < 0)) {
        if (Math.abs(a) > 90 || Math.abs(b) > 90) continue;
        let lo = t1 - STEP_MIN * MIN;
        let hi = t1;
        let gLo = a;
        for (let k = 0; k < 6; k++) {
          const mid = (lo + hi) / 2;
          const g = gap(at(mid), planet);
          if ((g < 0) === (gLo < 0)) {
            lo = mid;
            gLo = g;
          } else {
            hi = mid;
          }
        }
        const when = new Date(Math.round((lo + hi) / 2 / MIN) * MIN);
        const dir = at(when.getTime()).find((d) => d.planet === planet)!;
        out.push({ planet, at: when, azimuth: natal.get(planet)!, visible: dir.altitude > 0 });
      }
    }
    prev = next;
  }
  return out.sort((x, y) => x.at.getTime() - y.at.getTime());
}

const DAY = 86400000;

function noonOf(d: Date): number {
  const n = new Date(d);
  n.setHours(12, 0, 0, 0);
  return n.getTime();
}

/** Whole days from today to the day of `date` (0 = today), by local calendar day. */
export function daysUntil(date: Date, now: Date = new Date()): number {
  return Math.round((noonOf(date) - noonOf(now)) / DAY);
}

/** "today", "tomorrow", "in 5 days". */
export function inDays(n: number): string {
  if (n <= 0) return 'today';
  return n === 1 ? 'tomorrow' : `in ${n} days`;
}

/** "last day", "1 day left", "5 days left" — for a window ending on `end`. */
export function daysLeft(end: Date, now: Date = new Date()): string {
  const n = daysUntil(end, now);
  if (n <= 0) return 'last day';
  return n === 1 ? '1 day left' : `${n} days left`;
}

/** "in 5 min", "in 2 h 10 min", "now" — for something later today. */
export function inTime(at: Date, now: Date = new Date()): string {
  const mins = Math.round((at.getTime() - now.getTime()) / MIN);
  if (mins <= 0) return 'now';
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `in ${h} h` : `in ${h} h ${m} min`;
}

/** "4:12 PM" in the device's own time zone. */
export function clockTime(at: Date): string {
  const h = at.getHours();
  const m = at.getMinutes();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export interface CityStatus {
  /** The planet whose line runs closest to the city, or null when none is in range. */
  planet: PlacePlanet | null;
  /** The window that includes today, if any. */
  now: TimingWindow | null;
  /** The next window to start. */
  next: TimingWindow | null;
  /** Days until it matters: 0 when active now, else days to `next`, else Infinity. */
  sortKey: number;
}

/** When a saved city is next active for this person, by its closest line. */
export function cityStatus(birth: BirthMoment, city: City, now: Date = new Date()): CityStatus {
  const hit = readCity(birth, city)[0];
  if (!hit) return { planet: null, now: null, next: null, sortKey: Infinity };
  const timing = placeTiming(birth, hit.planet, now);
  return {
    planet: hit.planet,
    now: timing.now,
    next: timing.next,
    sortKey: timing.now ? 0 : timing.next ? Math.max(1, daysUntil(timing.next.start, now)) : Infinity,
  };
}

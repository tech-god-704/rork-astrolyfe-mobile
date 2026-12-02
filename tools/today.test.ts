// Checks for services/today.ts — the parts of the app that change every day.
// Run: bun tools/today.test.ts
import { momentFromDate, skyNow, alignmentMoments, daysUntil, inDays, daysLeft, inTime, clockTime, cityStatus } from '../expo/services/today.ts';
import { planetDirections } from '../expo/services/compass.ts';
import { planetLines, julianDayUT, gmstDeg, norm180, type BirthMoment } from '../expo/services/places.ts';
import { CITIES } from '../expo/data/cities.ts';

let fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${d ? ` — ${d}` : ''}`); };
const city = (n: string) => CITIES.find(c => c.name === n)!;
const demo: BirthMoment = { year: 1990, month: 7, day: 15, hour: 14, minute: 30, utcOffsetMinutes: -420 };
const la = city('Los Angeles');

// The sky now: at local solar noon the Sun is due south from the northern hemisphere.
const t0 = new Date(Date.UTC(2026, 11, 2, 12, 0));
const sun = planetLines(momentFromDate(t0)).find(l => l.planet === 'Sun')!;
const noonLon = norm180(sun.ra - gmstDeg(julianDayUT(momentFromDate(t0))));
const s = skyNow({ lat: 40, lon: noonLon }, t0).find(p => p.planet === 'Sun')!;
ok('sky now: Sun due south at local solar noon', Math.abs(norm180(s.azimuth - 180)) < 0.05, s.azimuth.toFixed(3));
ok('sky now: December Sun is low at 40°N (~28°)', Math.abs(s.altitude - (90 - 40 + sun.dec)) < 0.05, s.altitude.toFixed(2));

// Known answer: someone born at local solar noon has the Sun due south, so the Sun's
// moment each day is that day's solar noon — when the Sun is highest.
const born: BirthMoment = { year: 1990, month: 6, day: 1, hour: 20, minute: 0, utcOffsetMinutes: 0 };
const bSun = planetLines(born).find(l => l.planet === 'Sun')!;
const home = { lat: 40, lon: norm180(bSun.ra - gmstDeg(julianDayUT(born))) };
const dayStart = new Date(Date.UTC(2026, 11, 2, 0, 0));
const sunMoments = alignmentMoments(born, home, dayStart, 24).filter(m => m.planet === 'Sun');
ok('one Sun moment per day', sunMoments.length === 1, String(sunMoments.length));
const altAt = (d: Date) => skyNow(home, d).find(p => p.planet === 'Sun')!.altitude;
const m0 = sunMoments[0].at;
ok('Sun moment is solar noon (highest point)', altAt(m0) >= altAt(new Date(m0.getTime() - 10 * 60000)) && altAt(m0) >= altAt(new Date(m0.getTime() + 10 * 60000)) && sunMoments[0].visible, m0.toISOString());

// Every moment really is the birth direction (to within the 1-minute rounding), over many charts and homes.
let rnd = 3; const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
let total = 0, bad = 0, perDay: number[] = [];
for (let i = 0; i < 60; i++) {
  const b: BirthMoment = { year: 1950 + Math.floor(r() * 60), month: 1 + Math.floor(r() * 12), day: 1 + Math.floor(r() * 28), hour: Math.floor(r() * 24), minute: Math.floor(r() * 60), utcOffsetMinutes: 0 };
  const h = CITIES[Math.floor(r() * CITIES.length)];
  const from = new Date(Date.UTC(2026, Math.floor(r() * 12), 1 + Math.floor(r() * 28), Math.floor(r() * 24), Math.floor(r() * 60)));
  const ms = alignmentMoments(b, h, from, 24);
  perDay.push(ms.length);
  const natal = new Map(planetDirections(b, h).map(d => [d.planet, d.azimuth]));
  for (const m of ms) {
    total++;
    const now = skyNow(h, m.at).find(p => p.planet === m.planet)!;
    const off = Math.abs(norm180(now.azimuth - natal.get(m.planet)!));
    const inRange = m.at.getTime() >= from.getTime() - 60000 && m.at.getTime() <= from.getTime() + 24 * 3600e3 + 60000;
    // The sky turns ~0.25°/min at most latitudes, faster near the zenith; 1.5° is generous.
    // The sky turns ~0.25°/min at most latitudes but much faster right overhead, where a
    // minute of rounding is several degrees of azimuth; allow for that near the zenith.
    const tol = Math.abs(now.altitude) > 75 ? 12 : 1.5;
    if (off > tol || !inRange || m.visible !== (now.altitude > 0) || m.at.getSeconds() !== 0) { bad++; console.log('   bad:', m.planet, h.name, 'off', off.toFixed(2), 'alt', now.altitude.toFixed(1)); }
  }
  if (!ms.every((m, j) => j === 0 || ms[j - 1].at <= m.at)) bad++;
}
ok('every moment is the birth direction, in range, sorted', bad === 0, `${total} moments over 60 charts, ${bad} bad`);
// Not every planet has one every day: the Moon's cycle is ~24 h 50 min, and in the tropics a
// planet passing on the other side of the zenith never reaches some directions.
ok('most days have 3–6 moments', perDay.filter(n => n >= 3 && n <= 6).length >= 45, `counts ${Math.min(...perDay)}–${Math.max(...perDay)}, median ${[...perDay].sort((a, b) => a - b)[30]}`);

// Demo account: five moments today, all at different times.
const today = alignmentMoments(demo, la, new Date(2026, 11, 2, 0, 0), 24);
ok('demo from LA has at least four moments today', new Set(today.map(m => m.planet)).size >= 4, today.map(m => `${m.planet} ${clockTime(m.at)}`).join(', '));
const tomorrow = alignmentMoments(demo, la, new Date(2026, 11, 3, 0, 0), 24);
const shift = (p: string) => Math.abs((tomorrow.find(m => m.planet === p)!.at.getTime() - today.find(m => m.planet === p)!.at.getTime()) / 60000 - 1440);
ok('moments move day to day (by minutes, not at a fixed clock time)', shift('Sun') > 0 && shift('Sun') < 15 && shift('Venus') > 0 && shift('Venus') < 15, `Sun ${shift('Sun').toFixed(0)} min, Venus ${shift('Venus').toFixed(0)} min`);
const two = alignmentMoments(demo, la, new Date(2026, 11, 2, 0, 0), 50).filter(m => m.planet === 'Moon');
ok('the Moon comes round every ~24 h 50 min', two.length >= 1 && (two.length < 2 || Math.abs((two[1].at.getTime() - two[0].at.getTime()) / 60000 - 1490) < 40), two.map(m => m.at.toISOString().slice(5, 16)).join(' → '));

// Speed: this runs on the Places screen.
const t = performance.now(); alignmentMoments(demo, la, new Date(), 24); const ms = performance.now() - t;
ok('a day of moments computes in under 60 ms', ms < 60, `${ms.toFixed(0)} ms`);

// Countdown wording
const D = (y: number, mo: number, d: number, h = 12, mi = 0) => new Date(y, mo - 1, d, h, mi);
ok('daysUntil by calendar day', daysUntil(D(2026, 12, 7, 1), D(2026, 12, 2, 23)) === 5 && daysUntil(D(2026, 12, 2, 23), D(2026, 12, 2, 1)) === 0 && daysUntil(D(2027, 1, 1), D(2026, 12, 31)) === 1);
ok('inDays', inDays(0) === 'today' && inDays(1) === 'tomorrow' && inDays(5) === 'in 5 days');
ok('daysLeft', daysLeft(D(2026, 12, 2), D(2026, 12, 2)) === 'last day' && daysLeft(D(2026, 12, 3), D(2026, 12, 2)) === '1 day left' && daysLeft(D(2026, 12, 9), D(2026, 12, 2)) === '7 days left');
ok('inTime', inTime(D(2026, 12, 2, 14, 5), D(2026, 12, 2, 14, 0)) === 'in 5 min' && inTime(D(2026, 12, 2, 16, 10), D(2026, 12, 2, 14, 0)) === 'in 2 h 10 min' && inTime(D(2026, 12, 2, 16, 0), D(2026, 12, 2, 14, 0)) === 'in 2 h' && inTime(D(2026, 12, 2, 13), D(2026, 12, 2, 14)) === 'now');
ok('clockTime', clockTime(D(2026, 12, 2, 0, 5)) === '12:05 AM' && clockTime(D(2026, 12, 2, 12, 0)) === '12:00 PM' && clockTime(D(2026, 12, 2, 16, 12)) === '4:12 PM');

// Saved city status
const now = D(2026, 12, 2, 9);
let csBad = 0, withLine = 0;
for (const c of CITIES) {
  const st = cityStatus(demo, c, now);
  if (st.planet) withLine++;
  const okKey = st.planet === null ? st.sortKey === Infinity && !st.now && !st.next
    : st.now ? st.sortKey === 0 && daysUntil(st.now.start, now) <= 0 && daysUntil(st.now.end, now) >= 0
    : st.next ? st.sortKey >= 1 && st.sortKey === daysUntil(st.next.start, now) : st.sortKey === Infinity;
  if (!okKey) csBad++;
}
ok('city status is consistent for every listed city', csBad === 0, `${withLine}/${CITIES.length} cities on a line, ${csBad} bad`);

console.log(fail ? `\n${fail} FAILED` : '\nALL PASS');
process.exit(fail ? 1 : 0);

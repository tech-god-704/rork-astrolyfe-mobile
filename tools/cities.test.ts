// Checks for data/cities.ts: free-text birthplace matching and the coordinates-only zone fallback.
// Run: bun tools/cities.test.ts
import { matchCity, zoneNear, searchCities, CITIES } from '../expo/data/cities.ts';
const cases: [string, string | null][] = [
  ['Los Angeles, CA', 'Los Angeles'], ['los angeles', 'Los Angeles'], ['Los Angeles, CA, USA', 'Los Angeles'],
  ['Los Angeles, United States', 'Los Angeles'], ['Portland, ME', null], ['Portland, OR', 'Portland'],
  ['Birmingham, AL', null], ['Paris, TX', null], ['Paris, France', 'Paris'], ['London, Ontario', null],
  ['London, UK', 'London'], ['London', 'London'], ['Washington, D.C.', 'Washington, D.C.'], ['Washington, D.C., USA', 'Washington, D.C.'],
  ['Sao Paulo', 'São Paulo'], ['bogota', 'Bogotá'], ['Bogota, Colombia', 'Bogotá'], ['Reykjavik, Iceland', 'Reykjavík'],
  ['Washington, DC', 'Washington, D.C.'], ['Washington DC', 'Washington, D.C.'], ['washington d.c.', 'Washington, D.C.'], ['Washington', null],
  ['Washington, PA', null], ['New York, NY', 'New York'], ['New York NY USA', 'New York'], ['San José, Costa Rica', 'San José'],
  ['Perth, WA', 'Perth'], ['Perth, Scotland', null], ['Tokyo, Japan', 'Tokyo'], ['Smallville, KS', null], ['', null],
];
let bad = 0;
for (const [t, want] of cases) { const got = matchCity(t)?.name ?? null; if (got !== want) { bad++; console.log('FAIL', JSON.stringify(t), '->', got, 'want', want); } }
// every picker output "Name, Country" must match back to itself
for (const c of CITIES) if (matchCity(`${c.name}, ${c.country}`)?.name !== c.name) { bad++; console.log('FAIL picker', c.name); }
// Search: accents optional, best match first.
const first = (q: string) => searchCities(q)[0]?.name ?? null;
const sc: [string, string | null][] = [['cancun', 'Cancún'], ['sao paulo', 'São Paulo'], ['bogota', 'Bogotá'], ['reykjavik', 'Reykjavík'], ['medellin', 'Medellín'],
  ['washington dc', 'Washington, D.C.'], ['lond', 'London'], ['new', 'New York'], ['zz', null], ['a', null]];
for (const [q, want] of sc) { const got = first(q); if (got !== want) { bad++; console.log('FAIL search', q, '->', got, 'want', want); } }
if (!searchCities('to').slice(0, 2).every(c => c.name.startsWith('To'))) { bad++; console.log('FAIL search order for "to"', searchCities('to').map(c => c.name)); }
if (!searchCities('japan').some(c => c.name === 'Tokyo')) { bad++; console.log('FAIL country search'); }
// zoneNear: LA coords yes; South Bend (41.68,-86.25) and Bullhead City (35.15,-114.57) no
if (zoneNear(34.0522, -118.2437) !== 'America/Los_Angeles') { bad++; console.log('FAIL LA zone'); }
if (zoneNear(41.68, -86.25) !== null) { bad++; console.log('FAIL South Bend', zoneNear(41.68, -86.25)); }
if (zoneNear(35.15, -114.57) !== null) { bad++; console.log('FAIL Bullhead', zoneNear(35.15, -114.57)); }
console.log(bad ? `${bad} FAILED` : `ALL PASS (${cases.length} cases + ${CITIES.length} picker round-trips + 3 zone checks)`);
process.exit(bad ? 1 : 0);

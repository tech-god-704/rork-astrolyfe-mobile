# AstroLyfe store assets — manifest

Captured 2026-12-11 from commit `c91c8be` (`main`). Attach these with `DESIGN_AI_HANDOFF.md`, or send `DESIGN_AI_SOURCE_PACKAGE.zip`, which contains all of them.

## UI captures (`screenshots-raw/iphone/`)

All are 1320 × 2868, RGB PNG, dark mode, from the app's own code running as its web build at the iPhone 17 Pro Max viewport (440 × 956 pt at 3×), with fictional demo data. They are real UI, but have no iOS status bar, and headings use a web sans-serif instead of the iPhone's Avenir Next.

| File | Size | Screen | Use |
| --- | --- | --- | --- |
| 01-power-city-map.png | 1.5 MB | Places: Power City card + start of map | Screenshot 01 |
| 02-love-cities-map.png | 1.1 MB | Places: Love map + Zurich/Reykjavík cards | Screenshot 02 |
| 03-couple-best-time-together.png | 1.3 MB | Couple: love city together + best dates together | Screenshot 03 |
| 04-from-home-compass.png | 0.8 MB | From home compass + "Love: head west or east" | Screenshot 04 |
| 05-today-countdown.png | 1.8 MB | Places top: Today card with countdowns | Screenshot 05 |
| 06-travel-calendar.png | 0.7 MB | Travel calendar + Check a city | Screenshot 06 |
| alt-07-insights-reports.png | 1.0 MB | Insights reports list | Backup (crop out the Daily forecast tile) |
| alt-08-compass-cities.png | 0.8 MB | Compass direction cards with cities | Backup |
| alt-09-welcome.png | 1.8 MB | Welcome screen with the galaxy eye | Brand mood only |

`screenshots-raw/CONTACT_SHEET_RAW.png` (1320 × 2904): all nine at a glance.

## Brand (`assets/`)

| File | Size | Note |
| --- | --- | --- |
| app-icon-1024.png | 2.1 MB, 1024 × 1024 | Official app icon (copy of `expo/assets/images/icon.png`) |

Fonts are not included: the app uses Apple's system fonts (Avenir Next, SF Pro), which can't be redistributed. The handoff names free fallbacks (Manrope, Nunito Sans, Inter).

## Missing or limited

- **No native iPhone captures.** For pixel-perfect fonts and a real status bar, capture the same six states on an iPhone 16/17 Pro Max from TestFlight build 18 (checklist in the handoff, section 4) and save them as `screenshots-raw/iphone-native/` with the same names.
- **No soulmate portrait capture.** The demo data has no portrait image, so the Soulmate tab shows "Your portrait is being drawn". It is left out of the campaign on purpose.
- **No iPad or Duo captures.** iPad support was turned on after these were made (2026-12-11, `supportsTablet: true`); the owner has already uploaded iPad screenshots. No Duo-specific layouts exist yet.

# App Store listing — AstroLyfe

Ready-to-paste App Store Connect copy for the resubmission after the Guideline
4.3(b) rejection (see `HANDOFF.md`). Every field below is within Apple's length
limit — counts checked, not estimated.

**The listing matters as much as the build.** A reviewer reads the name,
subtitle and screenshots before opening the app. If they still say "Horoscope &
Zodiac", the app is judged as one more horoscope app no matter what is inside.

---

## Name — 30 max

```
AstroLyfe: Soulmate & Places
```
28/30. Alternatives: `AstroLyfe: Love & Places Map` (28), `AstroLyfe: Where You Belong` (27).

Replaces the rejected **"AstroLyfe: Horoscope & Zodiac"**. The on-device name is
already just `AstroLyfe` (`expo/app.json`), which Apple accepts as a match.

## Subtitle — 30 max

```
Your love & power cities map
```
28/30. Alternative: `Find the cities made for you` (28).

## Promotional text — 170 max

```
Find the cities your birth chart lights up for love, career and home, see your soulmate portrait, and discover where you and your person both thrive.
```
149/170. Promotional text can be changed at any time without a new review.

## Keywords — 100 max, comma-separated

```
astrocartography,soulmate,love map,couple,relocation,travel,cities,birth chart,where to live,compass
```
100/100. Deliberately leaves out `horoscope` and `zodiac` — those are the words
that put the app in the saturated bucket. Don't repeat words from the name; Apple
indexes those already.

## Description — 4000 max

```
Where in the world do you belong?

The moment you were born, every planet sat directly overhead somewhere on Earth. Those spots trace lines around the globe, and where a line crosses a city, that part of your life comes through more strongly. AstroLyfe calculates your lines from your exact birth moment and turns them into a map you can actually use.

TODAY
• See which parts of your life are active today and how many days are left
• Your moments: the exact minute each day a planet is back where it was when you were born, with a live countdown
• Save the cities you care about and watch the countdown to their next active dates

POWER PLACES
• Your Power City: the one place where your lines cross most strongly
• Your top cities for love, career, home, luck and drive
• A live map of your lines across the world
• Check any city and see what it does for you, including the rising sign you would have if you lived there
• When to go: the dates each place is most active, worked out from the real movement of the planets
• Your travel calendar: the year ahead, in date order, for love, career, home, luck and drive

FROM HOME COMPASS
• Stand where you live and see which direction each part of your life lies in
• The real cities along each line, how far away they are, and what time it is there now
• Change home whenever you move; it stays on your phone

COUPLE MAP
• Add your partner, crush or best friend
• See both of your love lines on one map
• Find your love city together, and the places where you both thrive
• Best dates to go together: every stretch this year when both of your love lines are active at once
• Their details stay on your phone

SOULMATE
• Your soulmate portrait
• How you love, from your Venus placement
• The cities where you are most likely to meet

PERSONAL CITY REPORTS
• Your World Map, Love Cities, Career Cities, Home & Peace Cities and Travel Timing
• Travel Timing shows when your places are switched on, from the real movement of the planets

Everything is calculated on your phone from real planetary positions for your exact birth date, time and place — not a paragraph written for your sign.

An active AstroLyfe account is required to use the app.
```

**Do not add** "subscribe on our website", a price, or a link to the funnel.
The app qualifies under Guideline **3.1.3(f)** (free companion to a paid web
service) only while there is no purchasing in the app **and no call to action to
purchase outside it** — and App Store metadata counts. Stating that an account is
required is fine; telling people where to buy one is not.

## URLs — must match the app

The app's legal and support links live in `expo/constants/links.ts`. App Store
Connect must point at the **same** pages:

| Field | URL |
| --- | --- |
| Privacy Policy URL | `https://astro-life.lovable.app/privacy` |
| Support URL | `https://astro-life.lovable.app/support` |
| Terms (in the app, and EULA if custom) | `https://astro-life.lovable.app/terms` |

> An earlier checklist in this project said to use
> `soulmate.astrolyfe.co/privacy-policy.php`. That is out of date — the links were
> moved off the sales funnel on purpose (see the comment in `links.ts`). Check what
> App Store Connect currently has and correct it if needed.

## Category

- **Primary:** Lifestyle
- **Secondary:** Travel — defensible, since Places and Travel Timing are about
  where to live and when to go. Optional; Lifestyle alone is fine.

## Screenshots

Lead with what sets it apart from horoscope apps: places, directions and dates.
**No daily-horoscope or zodiac-sign screens anywhere in the set** — screenshots are
the first thing a reviewer compares against the saturated category.

| # | Screen | Caption |
| --- | --- | --- |
| 1 | Places — first open, with the "How AstroLyfe works" card (Where / Which way / When) | Where you belong, which way to go, and when |
| 1a | Places — the Today card with a moment countdown, Power City below | What's active for you today |
| 1b | Places — Power City card with the map below (alternative first shot) | The cities your chart lights up |
| 2 | Places — "From home" compass rose and the first direction card | Which way to go from home |
| 3 | Places — map with the Love chip selected | Your lines, around the world |
| 4 | Places — "Check a city" result with "you'd rise as…" and its "Best time to go" | Check any city on Earth — and when to go |
| 5 | Couple — love city together + two-colour map | Where you two thrive |
| 6 | Soulmate — portrait and love cities | Your soulmate, and where you'll meet |
| 7 | Insights — the city reports list | Personal city reports |

Capture them from the **demo account** so the content is consistent (its reports
were generated from its own chart — see `HANDOFF.md`). Required size is the 6.9"
display (1320 × 2868); a 6.5" set is still accepted.

## How to describe the difference (checked Oct 2026)

A check of 17 iOS astrology apps' store descriptions (see `HANDOFF.md`, section 4)
found that astrocartography maps, couple map overlays and dated travel windows
each already exist in at least one app (Maphrodite, CartoStar, Linea, Vibe
Travel). Local space lines exist in CartoStar and Astro Gold. So **never claim
AstroLyfe is the "only" or "first" app** with any single feature — a reviewer
can check, and an untrue claim hurts more than it helps.

What is accurate, and is the case to make:
- It is a **relocation and travel-timing tool**, not a horoscope app: no daily
  sign feed, no sign picker, no compatibility score.
- It combines **where** (map), **which way from where you live** (compass) and
  **when** (dates) in one place, for one person or a couple.
- **Best dates for two people together** — no examined listing offers it.
- Everything is calculated on the device from the exact birth moment.

## App Review notes

Paste into **App Review Information → Notes** (2,617/4,000 characters). Keep the demo
password in the Sign-In fields only, never in Notes or in this repo.

```
AstroLyfe is a relocation and travel-timing map. From a person's exact birth date, time and place, it calculates where on Earth each planet was overhead at that moment (astrocartography), matches those lines to real cities, and shows where to go, which direction to head from home, and when.

WHAT CHANGED SINCE THE 4.3(b) REJECTION OF BUILD 14
We took the feedback seriously and rebuilt the app around places and dates instead of horoscopes:
• The app now opens on Places, a map of the user's cities, not a daily horoscope.
• Removed the daily horoscope tab, the zodiac-sign picker and the sun-sign compatibility score.
• Renamed the listing from "Horoscope & Zodiac" to "Soulmate & Places" and rewrote the description, keywords and screenshots.
• New: a From home compass showing which direction each part of life lies from where the user lives, with the real cities on each line, their distance and local time.
• New: dated travel windows from a year-ahead scan of real planetary movement, a travel calendar, and a Today card with live countdowns.
• New: Couple Map, including the best dates for two people to travel together.
• New: full iPad support, in all orientations and multitasking.
A personal daily reading still exists as a secondary screen inside Insights. It is calculated from the user's own chart and is not part of the main navigation.

HOW TO REVIEW (about 5 minutes)
Sign in with the demo account above. It has an active subscription and full birth details, so every feature is unlocked.
1. Places: the Today card, Power City and world line map. Tap the life-area chips (Love, Career, Home, Luck, Drive), scroll to "Your travel calendar" and tap a row, and search any city under "Check a city".
2. Places > "From home": the compass and the cities in each direction.
3. Couple: enter any partner (for example 1992-03-03, 09:15, London) and tap "Map us" to see the love city you share and the best time to go together.
4. Soulmate, then Insights for the personal city reports.
5. You > Delete Account. Please test this last: it permanently deletes the demo account and its data.

OTHER NOTES
• Purchases (Guideline 3.1.3(f)): AstroLyfe is a free companion app to our paid web service. Subscriptions are sold only on our website. The app contains no in-app purchases and no links or prompts to buy.
• The maps, compass, dates and Today card are calculated on the device from real planetary positions, not from text written for each zodiac sign.
• A partner added to the Couple Map is stored only on the device and is never sent to our servers.

Thank you for taking another look.
```

## Age rating

Answer the questionnaire honestly for astrology content. None of the sensitive
categories apply; the usual result is 4+ or 12+.

## App Privacy

Declare what the web funnel and app store server-side: email, name, date of
birth, birth time and place, quiz answers, and the soulmate portrait. The funnel
quiz stores an **ethnicity preference** (`ethnicity_pref`) — that is sensitive
data and must be declared, and covered by the privacy policy.

The Couple Map partner's details are **not** collected: they stay on the device
and are never sent to a server, which Apple treats as not collected.

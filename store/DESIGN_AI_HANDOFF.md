# AstroLyfe: App Store creative handoff for the Design AI

Prepared 2026-12-11 from repository `tech-god-704/rork-astrolyfe-mobile`, branch `main`, commit `c91c8bef363518c3727feca29a9e8de1053dadab`. Everything below was checked in the code or captured from the running app. Attach the files listed in section 4 (or the whole `DESIGN_AI_SOURCE_PACKAGE.zip`) when you paste this brief.

---

## 1. 🚀 Mission, priority and limits

Design, art-direct, render, and export SIX extraordinary, App Store-ready portrait screenshots for **AstroLyfe: Soulmate & Places**, plus premium Search Results and Product Page Header artwork. Treat this as an elite iOS product-launch campaign, not six generic Canva templates or plain screenshots inside phone frames. The images must look polished, eye-catching, trustworthy, and persuasive at App Store viewing sizes. Preserve genuine UI, brand identity and functional truth. Deliver REAL downloadable full-resolution PNGs and a ZIP, not just descriptions, code, previews, or prompts. Make screenshot 01 the strongest possible statement of the app's value; coordinate 01–03 without making them depend on one another. Do not invent features or promise unsupported outcomes.

How to work:
- This brief and the attached captures are the source of truth. Do not redo the competitor research or ask for the repository; everything you need is here.
- Use only tools you really have. If you cannot export real PNG files, say so plainly and hand back the best usable render setup (for example a single HTML/CSS file per frame at exact pixel size). Never claim finished PNGs exist when they do not.
- Do not modify app code, push, deploy or publish anything. Finish and show the visuals first; saving to Dropbox happens only after the approval step in section 14.
- **Why this matters:** Apple rejected an earlier version under Guideline 4.3(b) as "one more astrology/horoscope app". These screenshots must read instantly as a **relocation, travel-timing and couples map** tool. No horoscope, zodiac-sign or fortune imagery anywhere.

---

## 2. 📱 Product facts and user value

| | |
| --- | --- |
| Store name (to be set) | AstroLyfe: Soulmate & Places |
| Subtitle (to be set) | Your love & power cities map |
| On-device name | AstroLyfe |
| Bundle ID | app.rork.v5cjeo8w8teyc01wvntgb |
| Version | 1.2.2 (TestFlight build 18 is being built from this commit) |
| Platform | iPhone and iPad (iPad turned on 2026-12-11). Expo SDK 54 / React Native, expo-router |
| Category | Lifestyle (primary), Travel (secondary) |
| Language | English (U.S.) only |
| Developer | Quntm Technology Group LLC |

**What it does, in one line:** from a person's exact birth date, time and place, AstroLyfe works out where on Earth each planet was overhead at that moment, and turns it into a practical map: which cities are best for love, career, home, luck and drive; which direction to head from home; and the dates each place is most active, alone or as a couple.

**Who it is for:** mostly women about 22–45 in the US, UK, Canada and Australia who already enjoy astrology and are planning a move, a big trip, a honeymoon or a remote-work base; couples choosing where to travel together; singles curious about where and when they might meet someone. (Reasoned from the product and the category, not measured.)

**Pain it removes:** "I like astrology, but horoscopes don't help me decide anything." AstroLyfe answers practical questions: where should I go, which way, and when.

**Journey (first open to payoff):**
1. Takes the soulmate quiz on the AstroLyfe website and creates an account there (birth date, time, city).
2. Signs in to the app. Places opens with a one-time "How AstroLyfe works" card: Where, Which way, When.
3. Sees their **Power City** and top cities for each life area on a world line map.
4. Switches to **From home** to see which direction each life area lies from where they live, with real cities on each line.
5. Adds a partner on **Couple** and gets their love city together plus the **best dates to go together**.

**Six benefits, ranked (value × distinctiveness × proof × thumbnail clarity):**
1. Your Power City and best cities for love, career, home, luck and drive (Power City card + map).
2. Love cities on a real world map, nearest first, "Right on your line".
3. Couple Map: your love city together and the best dates to go together.
4. From home compass: which way to go, with real cities, distance and local time.
5. Today card: what's active today, days left, and a live countdown to your next "moment".
6. Travel calendar: the year ahead in date order, each with its strongest city.

**Business model (affects copy):** the app is free to download and contains **no in-app purchases**. Using it requires an active AstroLyfe account; subscriptions are sold only on the website. Under Apple Guideline 3.1.3(f) the art must **never** show a price, "subscribe", a website, a "free trial", or the word "free". Don't imply that everything costs nothing.

**Real trust signals you may use:** everything is calculated on the phone from real planet positions for the person's exact birth moment (verified in `expo/services/places.ts`, `places-timing.ts`, `compass.ts`). Plain-English results ("Love: head west or east", "Where romance, attraction and beauty come easier").

**Limitations to respect:** needs birth time and city for most features; iPhone only; English only; the soulmate portrait is delivered later by email and is not shown in these captures.

---

## 3. 🔐 Locked feature truth table

Only ✅ items, and ⚠️ items with their qualification, may appear in images or copy.

### ✅ Verified and marketable
| Feature | What the user sees | Source | Capture |
| --- | --- | --- | --- |
| Power City | "YOUR POWER CITY · Zanzibar City · 3 of your lines cross here", life-area tags, "Live here and you'd rise as Aries", "Active now · until Dec 24" | `expo/components/PowerPlaces.tsx`, `expo/services/places.ts` | 01 |
| Life areas | Love, Career & recognition, Home & belonging, Luck & growth, Drive & energy chips | `expo/constants/placeThemes.ts` | 01, 02 |
| World line map | Lines on a dotted world grid with labelled cities | `expo/components/LineMap.tsx`, `expo/lib/lineMapLayout.ts` | 01, 02 |
| Love cities list | "Zurich · Right on your line · Your love line passes under 10 mi away", star to save | `PowerPlaces.tsx` | 02 |
| When to go | "Your love places peak: Jun 18 – Jul 9, 2027 · Jupiter brings luck to your love places" | `expo/services/places-timing.ts`, `expo/components/TimingNote.tsx` | 02 |
| Couple Map | "YOUR LOVE CITY TOGETHER · Reykjavík", "Best time to go together: Feb 3 – 4, 2027", "MORE DATES TOGETHER" pills, two-colour line map, "Where you both thrive" | `expo/app/(app)/compatibility/index.tsx` | 03 |
| From home compass | Compass rose N/E/S/W with planet glyphs, "Love: head west or east", cities with distance (mi + direction) and local time, "Lines up today at 11:56 PM · in 5 h 31 min" | `expo/components/HomeCompass.tsx`, `expo/services/compass.ts` | 04, alt-08 |
| Today card | "TODAY · Friday, Dec 11", "Home places are active · 13 days left", "Next: Drive places · in 10 days", "Your drive moment · 8:03 PM · in 1 h 38 min" | `expo/components/TodayCard.tsx`, `expo/services/today.ts` | 05 |
| Travel calendar | "Your travel calendar", dated rows "Now · until Dec 24", "Dec 21 – 26", each "Strongest in Seattle/Vancouver/Zurich…" | `expo/components/TravelCalendar.tsx` | 06 |
| Check a city | Search any of 111 listed world cities | `expo/data/cities.ts` | 06 (search box) |
| City reports | Insights: "5 of 6 reports ready", World Map, Love Cities, Career Cities, Home & Peace, Travel Timing | `expo/app/(app)/insights/index.tsx` | alt-07 |

### ⚠️ Conditional (say it only with the qualification)
- **Needs an account:** every screen requires signing in with an active AstroLyfe account. Never write "free".
- **Needs birth time and city:** the maps, compass and dates need an exact birth moment. Fine to imply ("from your exact birth moment").
- **Soulmate portrait:** delivered later as an image ("Your portrait is being drawn… we'll email you"). Do not show a portrait; none is in the captures.
- **Dates and times in captures** are real for the demo chart on 2026-12-11. Show them as they are; never put specific dates in headlines.
- **Light mode exists** (`expo/constants/colors.ts`, LIGHT_COLORS), but every capture is dark mode. Keep the campaign dark.
- **Save places:** works, stored on this phone only.

### 🚫 Do not show, do not claim
- Daily horoscope, zodiac-sign wheels or sign badges, tarot, palm reading, crystal balls, fortune telling, "predictions". (The Daily forecast exists but is deliberately hidden from the main tabs; keep it out of the art.)
- The astrologer chat ("Ask"): disabled, no backend.
- "AI", "accurate", "100% accurate", "scientific", "NASA data", or any precision number. The engine is tested, but a reviewer can't check a number in a screenshot.
- "Private", "secure", "no data collected", "private by design" (the welcome screen has a "Private by design" badge, but it isn't a verified privacy claim for marketing).
- "The only app", "first app", "#1", awards, star ratings, user counts, press logos, reviews.
- Prices, "free", "trial", "subscribe", website URLs, the quiz.
- Apple Watch, widgets, Siri, Android: none ship.
- Promises of outcomes ("find your soulmate", "guaranteed love", "you will be happier there").

---

## 4. 🔗 Repository and raw asset manifest

Repository: https://github.com/tech-god-704/rork-astrolyfe-mobile (branch `main`, commit `c91c8be`). App code is in `expo/`.

**How the captures were made (read this):** the app was run from this exact commit as its web build in Chromium at the iPhone 17 Pro Max viewport (440 × 956 pt at 3×), signed in as a demo account against a local copy of the backend with demo data (fictional person born 1990-07-15 14:30, Los Angeles; partner "Alex" born 1992-03-03 09:15, London). They are the app's real UI, real layout, real colours and real computed results. **Two differences from the iPhone:** (1) there is no iOS status bar at the top; (2) on iPhone, headings render in **Avenir Next** and body text in **SF Pro**, while these captures use a similar web sans-serif. If the owner supplies native iPhone captures of the same six states (see the checklist below), use those instead, same filenames.

| File | Pixels | Device | Screen and state | Mode | Status | Why it's useful | Code |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `screenshots-raw/iphone/01-power-city-map.png` | 1320×2868 | iPhone 6.9" viewport | Places, scrolled: Power City card (Zanzibar City), life-area chips, start of the love map | Dark | Authentic (web build) | Hero proof | `expo/components/PowerPlaces.tsx` |
| `screenshots-raw/iphone/02-love-cities-map.png` | 1320×2868 | same | Places, Love chip on: line map with Zurich/Milan/Kathmandu, "Your love places peak", Zurich and Reykjavík cards | Dark | Authentic (web build) | Map + real cities | `PowerPlaces.tsx`, `LineMap.tsx` |
| `screenshots-raw/iphone/03-couple-best-time-together.png` | 1320×2868 | same | Couple: "You + Alex", love city together Reykjavík, best time to go together, more dates, two-colour map | Dark | Authentic (web build) | The differentiator | `expo/app/(app)/compatibility/index.tsx` |
| `screenshots-raw/iphone/04-from-home-compass.png` | 1320×2868 | same | Places → From home: Los Angeles, compass rose, "Love: head west or east", Phoenix/Austin/Dallas with distance and local time | Dark | Authentic (web build) | Which way | `expo/components/HomeCompass.tsx` |
| `screenshots-raw/iphone/05-today-countdown.png` | 1320×2868 | same | Places top: "Power Places" title, TODAY card with three rows, Power City below | Dark | Authentic (web build) | Daily reason to open | `expo/components/TodayCard.tsx` |
| `screenshots-raw/iphone/06-travel-calendar.png` | 1320×2868 | same | Places: "Your travel calendar" with five dated rows, "Check a city" search | Dark | Authentic (web build) | When to go | `expo/components/TravelCalendar.tsx` |
| `screenshots-raw/iphone/alt-07-insights-reports.png` | 1320×2868 | same | Insights: 5 of 6 reports ready, Birth chart and Daily forecast tiles, report list | Dark | Authentic (web build) | Backup only; contains "Daily forecast" and "Birth chart" tiles, so crop to the reports list if used | `expo/app/(app)/insights/index.tsx` |
| `screenshots-raw/iphone/alt-08-compass-cities.png` | 1320×2868 | same | From home, scrolled: Love and Career direction cards with city lists | Dark | Authentic (web build) | Extra compass detail | `HomeCompass.tsx` |
| `screenshots-raw/iphone/alt-09-welcome.png` | 1320×2868 | same | Welcome screen: galaxy-eye art, "Your world. Mapped." | Dark | Authentic (web build) | Brand mood reference; not a screenshot slot | `expo/app/(auth)/welcome.tsx` |
| `screenshots-raw/CONTACT_SHEET_RAW.png` | 1320×2904 | — | All nine captures side by side | — | Preview | Quick overview | — |
| `assets/app-icon-1024.png` | 1024×1024 | — | App icon: purple galaxy eye on black | — | Official asset | Logo, landscape hero art | `expo/assets/images/icon.png` |

No reconstruction blueprints are needed: every screen in the campaign has a real capture.

**Native capture checklist (optional, for the owner, improves fidelity):** on an iPhone 16/17 Pro Max (native screenshots are 1320 × 2868), install TestFlight build 18, sign in with the App Review demo account, keep Dark mode, and screenshot: (1) Places scrolled to the Power City card; (2) Places with the Love chip and map; (3) Couple after mapping a partner; (4) Places → From home; (5) Places top with the Today card; (6) Places scrolled to "Your travel calendar". Save them as the same filenames in `store/screenshots-raw/iphone-native/`.

---

## 5. 🎨 Brand specification

Identity sentence: **a midnight-violet star map that feels like a premium travel companion: calm, glowing, precise, never mystical-kitsch.**

Tokens (source `expo/constants/colors.ts`):

| Role | Dark (use this) | Light (reference) |
| --- | --- | --- |
| Canvas | `#010102` black, `#050311` black-violet | `#FDFCFF` |
| Hero gradient | `#150C33` → `rgba(59,33,113,0.76)` → `#09051B` | `#EDE7F9` → `rgba(192,154,235,0.24)` → `#FFFFFF` |
| Card surface | `rgba(9,5,27,0.76)` glass; solid `#09051B` | `rgba(255,255,255,0.82)` |
| Card border | `rgba(218,200,242,0.14)`; Power City card `rgba(217,148,242,0.35)` | `rgba(97,56,163,0.14)` |
| Text primary | `#FEFCFF` | `#1A1024` |
| Text secondary | `rgba(237,228,253,0.76)` | `rgba(26,16,36,0.72)` |
| Text muted | `rgba(218,200,242,0.50)` | `rgba(26,16,36,0.50)` |
| Brand violet (buttons) | `#6138A3` | `#6138A3` |
| Violet bright / lavender | `#9662C6` / `#C09AEB` / ice `#EDE4FD` | `#7C4DC4` |
| Accent magenta (Love) | `#D994F2`, glow `rgba(217,148,242,0.32)` | `#A83FC7` |
| Career | `#B993E1` | `#7C4DC4` |
| Home / blue | `#6FB2FA` | `#2F6FD6` |
| Luck / success | `#61D1B7` | `#1C9A7C` |
| Drive | `#D994F2` | `#A83FC7` |
| Danger | `#FF647C` | `#DC2F4E` |
| Map surface / lines | `rgba(9,5,27,0.9)` / `rgba(218,200,242,0.08)` and `0.18` | `#F2ECFB` |
| Text on violet button | `#FFFFFF` | `#FFFFFF` |

Type (source `expo/constants/theme.ts`): on iPhone the app uses **Avenir Next** for headings (weights 800–900 in titles such as "Power Places", "Zanzibar City") and **SF Pro** (system) for body. Eyebrow labels are 10 pt, weight 900, letter-spacing 1.4, uppercase, magenta `#D994F2`. Do not ship Apple font files. For marketing headlines render with Avenir Next if your environment has it; otherwise use **Manrope ExtraBold/800** or **Nunito Sans Black/900** (free Google Fonts, closest geometric match). Body/support lines: **Inter 500–600**.

Shapes and materials: cards 20–22 px radius (pt) with 1 px light borders; pills fully rounded (999); glass cards on near-black with soft violet glow (`rgba(121,76,185,0.30)` shadow); icons are thin-stroke line icons (Lucide set: Heart, Briefcase, Home, Sparkles, Flame, Navigation, CalendarClock, MapPin, Compass). Planet lines on maps are thin curves: solid = "Public life", dashed = "Home life", dotted = "You & partners".

Brand invariants: black-to-deep-violet space, magenta/lavender glow, white bold headlines, the galaxy-eye icon, thin glowing lines.
You may exaggerate *outside* the UI: deeper nebula gradients, star dust, large soft glows, a continuous glowing planet line that travels across frames, gentle 3D tilt on UI panels.
Never: distort or retype UI text, invent buttons or states, add fake notifications or status messages, shrink a screen until its text is unreadable, recolour the UI, or add zodiac symbols.

---

## 6. 🏆 Competitor evidence and persuasion strategy

Sources: appgazers App Store catalog (US storefront, checked 2026-12-11), SimilarWeb via Apify (Sep–Nov 2026), third-party revenue estimates found by web search (2026-12-09). **Competitor screenshots could not be viewed from this environment (Apple's image host is blocked), so no screenshot headlines are quoted.** Positioning below comes from their official names, subtitles and descriptions.

| App | Link | Positioning (official subtitle/description) | Lesson | Gap for AstroLyfe |
| --- | --- | --- | --- | --- |
| Astrocartography – Pathfinder | https://apps.apple.com/us/app/astrocartography-pathfinder/id6744743546 | "Discover places you thrive"; themes for love, career, vitality; 3D globe; "future forecasts for timing travels"; "Privacy-first. No login required." 4.6★ from 166 US ratings. | Lead with the outcome ("places you thrive"), not the technique. | Built around a globe for one person; AstroLyfe adds directions from home and dates for two. |
| Astrocartography AI: CartoStar | https://apps.apple.com/us/app/astrocartography-ai-cartostar/id6759610673 | "Find your Best Places to Live"; AI readings, 3D globe, parans, local space lines, "Duo & compatibility mode". 4.5★ from 21 ratings. | "Best places to live" is the clearest category phrase. | Pro-astrologer jargon (parans, ayanamsa). AstroLyfe speaks plainly: "Love: head west or east". |
| Linea: Astrocartography zodiac | https://apps.apple.com/us/app/linea-astrocartography-zodiac/id1636472913 | "Astromatrix signs, birth chart"; mixes maps with zodiac content. 4.2★ from 191 ratings. | — | Its stored 1–2★ reviews (42 of 50 sampled) repeat "free", "money", "trial", "subscription", "doesn't work", "accurate". |
| Nebula (OBRIO) | https://asknebula.com | Horoscopes, soulmate sketch, psychic chat; web quiz funnels with paid ads. Web visits about 651K → 829K → 1.27M (Sep–Nov 2026, SimilarWeb estimate). | Quiz-led, emotional soulmate hook works. | It's a horoscope app; AstroLyfe must look like the opposite: places and dates. |
| Co–Star | https://www.costarastrology.com | Daily horoscopes, friend compatibility. About 600K web visits a month, 64% from search (SimilarWeb estimate). | Short, confident, plain lines. | Daily feed = the saturated look Apple rejected. Avoid every cue of it. |

Supported objections from low reviews (patterns, not anecdotes, unless marked):
1. **"Hard to understand without prior knowledge"** (Linea 4–5★ band terms "prior knowledge", "hard", "interpretation"; one review). AstroLyfe answers with plain-English cards ("Where romance, attraction and beauty come easier", "Love: head west or east") — show these real lines large.
2. **"Is it accurate / does it work?"** (Linea 1★ terms "accurate", "doesn't", "work", repeated). AstroLyfe shows its working: real cities, distances, dates. Show the specifics; do not claim accuracy.
3. **Payment and trial anger** (Linea 1★ "free", "money", "trial", "subscription"; CartoStar "predatory" in one review). **AstroLyfe can't claim to solve this** (an account is required). Just never use "free" or bait wording.

Sharpest truthful position: **"Where to go, which way, and when — for you, or for the two of you."** Several apps map cities; none of the 17+ listings checked offers *best dates for two people together*, and none frames directions from where you live with real cities on each line. Do not say "only".

Why the first three earn attention: 01 shows a concrete result (a named city made for you), 02 shows the mechanism you can see (lines crossing real cities on a map), 03 shows the thing couples can't get elsewhere (your dates together). Category keywords to use naturally in copy: cities, love, travel, places to live, map, compass, couple, dates. Screenshot text is not a ranking factor we can rely on; write for people.

---

## 7. ✨ Three art directions; one default

**A. "Galaxy Eye Atlas" — RECOMMENDED DEFAULT**
- Colours: `#010102` canvas, radial nebula `#150C33` → `#3B2171` from top-centre, magenta glow `#D994F2`, lavender ice `#EDE4FD`.
- Headline: white `#FEFCFF`, Avenir Next Heavy (fallback Manrope 800), left-aligned, tight leading; magenta eyebrow pill above.
- Framing: borderless enlarged UI panels (no full phone bezel), 44 px radius, 1 px lavender rim `rgba(218,200,242,0.18)`, soft violet outer glow; one key card lifted forward with a magenta rim.
- Depth: star dust, one thin glowing planet line (solid/dashed like the app map) that flows from frame to frame across 01–06.
- Feel: premium, calm, a night-sky travel map. Tradeoff: dark-on-dark needs disciplined contrast so the UI doesn't sink into the background.

**B. "Midnight Travel Poster"**
- Colours: deep violet `#150C33` duotone with lavender `#C09AEB` and blue `#6FB2FA` accents; grain texture.
- Headline: very large condensed sans, centred, poster-style city names as background type ("REYKJAVÍK").
- Framing: full iPhone bezel, slight 6° tilt, cropped off the bottom edge.
- Feel: wanderlust, adventurous. Tradeoff: big city typography can compete with the real UI and may look like a travel-booking app.

**C. "Lavender Daylight"**
- Colours: light tokens `#FDFCFF`, `#EDE7F9`, purple `#6138A3`, magenta `#A83FC7`.
- Headline: purple Avenir Next Heavy on pale lilac; UI panels in dark mode as glowing "night windows".
- Feel: fresh, stands out in a dark-heavy category. Tradeoff: clashes with the dark captures and the dark galaxy-eye icon; weaker brand continuity.

Scores (brand fidelity / clarity / thumbnail impact / distinctiveness / feasibility / trust): A = high/high/high/medium-high/high/high; B = medium/medium/high/high/medium/medium; C = medium/high/medium/high/medium/high.
**Choose A.** It matches the icon and every capture exactly, keeps the real UI the hero, and its single flowing planet line gives the set a signature look no generic astrology template has. Render only direction A.

---

## 8. 🧠 Copy and visual system

- One proven benefit per frame. Headlines 3–6 words in plain words; optional support line of 8 words or fewer.
- Every claim must be visible in the UI on the same frame.
- Banned words: horoscope, zodiac, sign, fortune, predict, destiny guaranteed, AI, accurate, free, trial, private, only, first, #1, best app.
- Headline 84–96 px on the 1320 × 2868 master (Avenir Next Heavy / Manrope 800), support line 38–42 px (Inter 500, `rgba(237,228,253,0.76)`), eyebrow pill 28 px, weight 800, letter-spacing 0.12 em, magenta text on `rgba(217,148,242,0.14)` fill.
- Layout per frame: top 20–24% for eyebrow + headline + support line; 70%+ real UI; one spotlight at most.
- Contrast: white on near-black; keep text off busy star fields (add a dark scrim behind text if needed). Aim for 7:1.
- Vary composition across the six: oversized hero card, map close-up, layered couple card, centred compass, stacked Today rows, calendar list.
- 01–03 read as a set (same headline position, the planet line flowing left to right through them) but each stands alone.

---

## 9. 🎞️ The six screenshot cards

### 01 — HERO: your Power City
1. **Role:** dream outcome + proof. Lever: personal discovery ("a city made for me"). Hesitation: "what does this app actually give me?"
2. **Render exactly:** eyebrow pill `YOUR POWER CITY` · headline **`Find the cities made for you`** · support line `Love, career, home and more, from your birth moment`
3. **A/B hooks (text only):** A (pain) `Stop guessing where to move` · B (mechanism) `Where your lines cross real cities`
4. **Feature/outcome:** the Power City (where most of your lines cross) and its life-area tags; the user learns a real, named city suits them.
5. **Source:** `01-power-city-map.png` — the Power City card ("Zanzibar City · Tanzania · 3 of your lines cross here…", tags Career/Luck/Home, "Live here and you'd rise as Aries", "Active now · until Dec 24") plus the chips and the top of the love map below it.
6. **Spotlight:** the whole Power City card, enlarged; the "YOUR POWER CITY" badge and city name must be readable at thumbnail size.
7. **Composition:** borderless panel. Crop the capture from just above the "World map / From home" toggle down to the map (roughly y = 600–2400 of the source), scale so the Power City card spans ~88% of canvas width, centred horizontally, top of panel at ~26% height. Headline block top-left at 96 px side margin, 140 px from top. The planet line enters from the left edge at ~40% height, passes behind the card and exits right toward frame 02.
8. **Visual:** canvas `#010102`; radial glow `#3B2171` at 50%/30% fading to black; card rim `rgba(217,148,242,0.35)` + glow `rgba(217,148,242,0.32)` 60 px blur; headline Avenir Next Heavy/Manrope 800 92 px `#FEFCFF`.
9. **Truth:** no "free", no outcome promise ("you will be happy there"). The city shown is the demo person's; fine as an example.
10. **Proof:** `expo/components/PowerPlaces.tsx` (Power City card), `expo/services/places.ts` (lines, crossings, relocated rising).
11. **Why it works small:** a big named city on a glowing card says "your result" before anyone reads.

### 02 — CORE: love cities on the map
1. **Role:** how it works. Lever: visible mechanism. Hesitation: "is this just vague astrology?"
2. **Render:** eyebrow `LOVE CITIES` · headline **`See where love comes easier`** · support `Real cities on your love line, nearest first`
3. **A/B:** A `No more vague readings` · B `Your love line, across the world`
4. **Feature/outcome:** Love chip selected; the love line drawn across the world map through Zurich, Milan and Kathmandu; cards list cities "Right on your line" with distance.
5. **Source:** `02-love-cities-map.png` — "Where romance, attraction and beauty come easier.", the line map, "Your love places peak: Jun 18 – Jul 9, 2027", Zurich card ("Right on your line · Home feels beautiful and warm here… · Your love line passes under 10 mi away") and Reykjavík card.
6. **Spotlight:** the map (enlarge ~1.25× so "Zurich", "Milan", "Kathmandu" labels are legible), with the Zurich card overlapping its lower edge, lifted forward.
7. **Composition:** two layered panels: map panel full width at 30–58% height; Zurich card overlaps the bottom of the map at 55–72%, offset 40 px right, slight drop shadow. Headline top-left as in 01. The planet line continues from 01 and visibly "becomes" the dotted love line on the map.
8. **Visual:** same canvas; love accent `#D994F2` for the eyebrow and the card rim; map panel keeps its own `rgba(9,5,27,0.9)` surface.
9. **Truth:** don't claim you will meet someone there. "Comes easier" is the app's own wording.
10. **Proof:** `expo/components/LineMap.tsx`, `expo/components/PowerPlaces.tsx`, `expo/constants/placeThemes.ts`.
11. **Why it works small:** a world map with a line through labelled cities explains the idea in one glance.

### 03 — DIFFERENTIATOR: dates together
1. **Role:** standout advantage. Lever: couples, shared plans. Hesitation: "every astrology app has compatibility scores".
2. **Render:** eyebrow `COUPLE MAP` · headline **`Best dates to go together`** · support `Your love city as a couple, and when to go`
3. **A/B:** A `Skip the compatibility scores` · B `When both your love lines light up`
4. **Feature/outcome:** add a partner; get the love city you share (Reykjavík), the best time to go together, and more dates, plus both people's lines on one map.
5. **Source:** `03-couple-best-time-together.png` — "TWO CHARTS, ONE MAP · Couple Map · You + Alex", card "YOUR LOVE CITY TOGETHER · Reykjavík · Both of your Venus lines run near here…", "Best time to go together: Feb 3 – 4, 2027 · Both of your love lines are active at once", "MORE DATES TOGETHER" pills (Jan 20 – 25, 2027 / Mar 13 – 17, 2027 / May 2 – 6, 2027), and the two-colour map ("You" magenta, "Alex" blue).
6. **Spotlight:** the "Best time to go together" row and the three date pills — enlarge the card so the dates are the brightest text in the frame.
7. **Composition:** card panel tilted −3° at 28–62% height, ~90% width; the two-colour map panel behind it, offset down-right, 70% opacity edge fade. Two planet lines (magenta and blue `#6FB2FA`) enter from left and cross at the Reykjavík card.
8. **Visual:** introduce the blue `#6FB2FA` only here (partner colour); everything else as 01–02.
9. **Truth:** the partner is fictional ("Alex"). No "soulmate guaranteed", no "perfect match", no percentage scores.
10. **Proof:** `expo/app/(app)/compatibility/index.tsx`, `sharedWindows()` in `expo/services/places-timing.ts`.
11. **Why it works small:** two coloured lines meeting at one city plus big dates reads as "plan a trip together", which no horoscope app shows.

### 04 — CONVENIENCE: which way from home
1. **Role:** practical everyday use. Lever: grounded, useful. Hesitation: "I can't move across the world".
2. **Render:** eyebrow `FROM HOME` · headline **`Which way to go from home`** · support `Real cities in each direction, with distance`
3. **A/B:** A `No need to move abroad` · B `Your love line runs west or east`
4. **Feature/outcome:** from where the person lives (Los Angeles), the compass shows the direction of each life area and the real cities along each line, with miles and local time.
5. **Source:** `04-from-home-compass.png` — "FROM HOME · Los Angeles, United States", compass rose (N/E/S/W) with planet glyphs and coloured lines, legend Love/Career/Home/Luck/Drive, card "Love: head west or east · Where romance, attraction and beauty come easier. · Lines up today at 11:56 PM · in 5 h 31 min", rows Phoenix 355 mi E 11:25 AM, Austin 1,220 mi E, Dallas 1,240 mi E.
6. **Spotlight:** the compass rose, large and centred; the "Love: head west or east" card below with the first two city rows.
7. **Composition:** compass cropped as a circle-friendly square panel, centred at 30–58% height, ~80% width; soft circular magenta glow behind it. The love direction card overlaps the bottom at 58–80%. Headline top-left.
8. **Visual:** same canvas; ring colour `rgba(192,154,235,0.42)`; glow `rgba(217,148,242,0.25)`.
9. **Truth:** "with distance" is shown; don't claim travel times or "near you" deals.
10. **Proof:** `expo/components/HomeCompass.tsx`, `expo/services/compass.ts`.
11. **Why it works small:** a compass is instantly readable and nothing like a horoscope.

### 05 — DEPTH: what's active today
1. **Role:** daily reason to open. Lever: timeliness. Hesitation: "I'll look once and never again".
2. **Render:** eyebrow `TODAY` · headline **`Know what's active today`** · support `Days left, what's next, and live countdowns`
3. **A/B:** A `Never miss your best days` · B `Your next moment, counting down`
4. **Feature/outcome:** the Today card: which life areas are active now and days left, what starts next, and the next "moment" (the minute a planet returns to its birth direction from home) with a countdown.
5. **Source:** `05-today-countdown.png` — "Power Places · The cities your birth chart lights up.", card "TODAY · Friday, Dec 11": "Home places are active · 13 days left · Jupiter brings luck to your home places", "Next: Drive places · in 10 days · Dec 21 – 26", "Your drive moment · 8:03 PM · in 1 h 38 min · Mars is back in the west-northwest, where it was when you were born."
6. **Spotlight:** the TODAY card, enlarged so "13 days left" and "in 1 h 38 min" (magenta) pop.
7. **Composition:** single large card panel at 26–64% height, ~92% width, straight (no tilt); a subtle clock-like arc of light behind the third row. Below it, a faded glimpse of the Power City card to show depth.
8. **Visual:** same canvas; the magenta numbers are the only saturated colour.
9. **Truth:** no "notifications" claims in the art (reminders exist but aren't shown). Times are the demo's.
10. **Proof:** `expo/components/TodayCard.tsx`, `expo/services/today.ts`.
11. **Why it works small:** a card with countdowns signals "live, personal, today".

### 06 — CLOSE: your year of travel
1. **Role:** final high-value outcome. Lever: planning, control. Hesitation: "when should I actually go?"
2. **Render:** eyebrow `TRAVEL CALENDAR` · headline **`Plan your year by place`** · support `Dated windows from the real sky`
3. **A/B:** A `Stop guessing when to go` · B `Every active date, in order`
4. **Feature/outcome:** the next five active windows across all life areas in date order, each with the city where it's strongest.
5. **Source:** `06-travel-calendar.png` — "Your travel calendar · When each part of your life is most active over the next year.", rows "Now · until Dec 24 · Jupiter brings luck to your home places · Strongest in Seattle", "Dec 21 – 26 · The Sun shines on your drive places · Strongest in Vancouver", "Dec 23 – Feb 4, 2027 · Jupiter brings luck to your love places · Strongest in Zurich", "Dec 28 – Jan 2, 2027", "Dec 29 – Jan 3, 2027", then "Check a city" search.
6. **Spotlight:** the calendar card; first three rows largest. Optionally a small app icon + "AstroLyfe" wordmark at the bottom as the close.
7. **Composition:** calendar panel at 26–74% height, ~90% width; the planet line from 01–05 ends here, looping into the app icon (240 px) placed bottom-centre at ~86% height.
8. **Visual:** same canvas; row icons keep their life-area colours (blue home, magenta drive/love, green luck, lavender career).
9. **Truth:** "from the real sky" = calculated from real planet positions (verified). No promise that trips will go well.
10. **Proof:** `expo/components/TravelCalendar.tsx`, `travelCalendar()` in `expo/services/places-timing.ts`.
11. **Why it works small:** a dated list with city names says "this plans my trips".

---

## 10. 🌄 Landscape art

### A. Search Results — `SearchResults_3840x2560.png` (3:2; safe area 2168 × 1030 at x 836, y 765)
- **Headline:** `Where in the world do you belong?` · support: `Your love and power cities, mapped`
- **Inside the safe area:** left 45% = eyebrow `ASTROLYFE` + headline (Avenir Next Heavy/Manrope 800, ~120 px) + support (~52 px); right 55% = three real UI panels fanned: Power City card (from 01) front, Couple "Best time to go together" card (from 03) behind-left, compass (from 04) behind-right. All text that matters stays inside the box.
- **Edges:** full-bleed black-violet nebula; a wide glowing planet arc spans the whole canvas, crossing behind the panels; faint dotted world-map grid from the app's map style.
- **Thumbnail test:** shrink to 25%: the headline and "Zanzibar City" card must still read.

### B. Product Page Header — `ProductPageHeader_3840x1646.png` (21:9; safe area 1646 × 661 at x 1097, y 493)
- **Message:** `Where to go. Which way. When.`
- **Inside the safe area:** the galaxy-eye icon art (`assets/app-icon-1024.png`, rounded, ~560 px) on the left third, glowing; the three-part message right of it (~96 px, three short lines).
- **Edges:** an ultra-wide atmospheric scene: night-sky gradient `#010102` → `#150C33` → `#3B2171`, a glowing planet line running edge to edge through the eye, faint city lights dotted along the line toward both edges.
- **Complements the portrait set:** brand and promise only, no phone UI; the screenshots supply the proof.

Optional 16:9 universal art: omit.

---

## 11. 📐 Export and device matrix

- **IPAD_DELIVERABLE_STATUS = REQUIRED — REAL IPAD UI, ALREADY SUPPLIED** — iPad support was turned on after this brief was first written (`expo/app.json`: `"supportsTablet": true`), and the owner has already made and uploaded the 13-inch iPad screenshots. Do not make iPad images unless asked; never stretch iPhone frames to iPad sizes.
- **DUO_DELIVERABLE_STATUS = UNVERIFIED** — the brief's 2026-11-15 reference says Apple requires Duo screenshots for submissions from April 2027 (and its table refers to the iOS 27.1 SDK). This submission is December 2026 on Expo SDK 54, and no Duo-specific layouts or captures exist. Recheck Apple's page at export time; if it is not required, write `OMITTED` in the README. Never stretch iPhone frames into Duo sizes.
- Portrait/landscape: portrait only. Dark mode campaign. English (U.S.) only.

```
1_iPhone-Large_1320x2868/01.png … 06.png        required masters
2_iPhone-Medium_1206x2622/01.png … 06.png       reflowed from masters (Apple lists a medium size)
3_iPhone-FaceID_1284x2778/01.png … 06.png       optional; skip if time is short (Apple can scale)
6_Header-and-Search-Assets/SearchResults_3840x2560.png
6_Header-and-Search-Assets/ProductPageHeader_3840x1646.png
CONTACT_SHEET_PREVIEW.png
README-WHERE-TO-UPLOAD.txt   (list OMITTED: 4_iPad-13 (owner already uploaded iPad screenshots); 5_iPhone-Duo (not required / unverified))
APP_STORE_CREATIVE_PACKAGE.zip
```

All PNGs: exact pixel size, RGB (sRGB), no alpha, no watermark, crisp text, nothing important cut off. Confirm the slots against Apple's current specs before export:
https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/ and https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications/

---

## 12. 🛠️ Rendering, inspection and repair

1. **Build:** one HTML/CSS (or SVG) template at 1320 × 2868 with the background, line motif, headline block and UI panel slots; place the real capture PNGs as images (cropped with CSS), real text as live type; export with a headless browser at exact size. Generative images only for optional background nebula/stars, never UI or text.
2. **Inspect:** make a contact sheet of the six masters + two landscapes; check full-size crops for clipped letters, missing fonts, unreadable UI, off-brand colours, busy backgrounds, safe-area violations.
3. **Fix** only what's wrong; then produce 1206 × 2622 (and optionally 1284 × 2778) by reflowing the template, not by squashing.
4. **Check automatically:** every file exists, exact width/height, RGB with no alpha, valid PNG, landscape focal content inside the safe boxes, ZIP opens and lists every file. Then look at each at thumbnail size and confirm every claim is visible in its UI.

No three-way renders, no repeated near-identical exports.

---

## 13. 🍎 App Review, claims and rights

- Guideline 2.3.3 (https://developer.apple.com/help/app-review/guideline-reference/2-3-3-screenshots/): screenshots must show the app in use; more than half of each set must be real UI. Here all six are built on real UI — keep it prominent; overlays must not hide it.
- Guideline 4.3(b) history: nothing that looks like a horoscope/zodiac app (section 3, 🚫 list).
- Guideline 3.1.3(f): no prices, "subscribe", "free", trial, URLs or calls to buy anywhere in the art.
- Artwork must suit a 4+ audience; no third-party logos, celebrity names, press quotes, reviews, star ratings, rankings or awards.
- Demo data only (fictional person and partner "Alex"); no real customer data.
- Don't claim Apple approval, conversion gains or uploads that didn't happen. Later, A/B test the 01 headline with Apple's Product Page Optimization using the A/B hooks above — don't render variants now.
- Guidelines: https://developer.apple.com/app-store/review/guidelines/ · Duo/size news: https://developer.apple.com/news/?id=kkphp5qo

---

## 14. 🔒 Approval, then Dropbox (mandatory)

Target Dropbox parent folder (checked in the originating account on 2026-11-15):
- Dropbox API path: `/Very important. Dropbox_/🎨 All Design Assets/📸 Screenshots`
- Mac sync path, for reference only (never use as an API path): `/Users/coltonwood/Dropbox/Very important. Dropbox_/🎨 All Design Assets/📸 Screenshots`
- Never assume Dropbox is connected in your session. If a connector returns its own namespace path or ID, use that.

After the images exist:
1. Show the six master previews (or the contact sheet), both landscape assets, the actual full-size PNGs and the ZIP. Name anything omitted or blocked. Upload nothing yet.
2. Ask exactly: "🎨 Your final App Store screenshots for AstroLyfe: Soulmate & Places are ready. Are you happy with these designs, and would you like me to save the approved full-resolution screenshots, Search Results/Header artwork, and complete ZIP into your Dropbox folder at /Very important. Dropbox_/🎨 All Design Assets/📸 Screenshots/AstroLyfe — v1.2.2 (2026-12)? I won't upload anything until you say yes."
3. If edits are requested, change the artwork, show it again, and ask again. Praise, "render it" or silence is not a yes.
4. Only after an explicit yes for that destination and file set: check the connected Dropbox tools (or an authorized local sync folder), confirm the parent path (ask if it differs), create the new subfolder, never overwrite or mix with existing files, upload only the approved PNGs, landscape art, contact sheet, README and ZIP. If binary upload isn't supported, upload what you can and say exactly what's left.
5. Verify names, counts, paths and success (including async jobs). Report real results and failures. Share a link only if one exists and the user separately asks.
6. If Dropbox isn't connected or writable: give the downloadable files and the exact target folder, and say plainly that nothing was saved to Dropbox.

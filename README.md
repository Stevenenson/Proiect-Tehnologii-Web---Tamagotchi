# 🐾 Pawsome Pals — Tamagotchi Virtual Pet

A web app where pet owners adopt and care for multiple virtual pets: feed them, give them water and baths, put them to bed,
dress them up, move them to new places, play mini-games and get reminders when they need you.

Project for the **Web Technologies** course (Tamagotchi brief).

**Frontend:** React 18 (Vite) · **API:** Node.js + Express · **Database:** SQLite (built-in `node:sqlite`) ·
**Extras:** Web Push, Stripe Checkout (test mode), Gmail reminders via Nodemailer

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Stevenenson/Proiect-Tehnologii-Web---Tamagotchi)

| Pet page | Pets on mobile | Treat Catch | Visit link |
|---|---|---|---|
| <img src="docs/screenshots/pet-page.png" width="360" alt="Pet page with vitals, actions, play time and history chart"> | <img src="docs/screenshots/pets-mobile.png" width="180" alt="Pet list on a phone, a sick puppy at night"> | <img src="docs/screenshots/treat-catch-mobile.png" width="180" alt="Treat Catch mini-game"> | <img src="docs/screenshots/visit-mobile.png" width="180" alt="Public visit page with Send a heart button"> |

## Run it

Requires Node.js 22.13+ (tested on Node 24).

```bash
npm install
npm run dev        # API on http://localhost:3001, app on http://localhost:5173
```

Open http://localhost:5173, sign up, adopt a pet.

Production-style (one server for both):
```bash
npm run build && npm start   # http://localhost:3001
```

Tests for the game rules: `npm test` (16 tests, `node --test`)

Optional extras need a `server/.env` (copy `server/.env.example`): a Stripe **test** key for buying coins, and a Gmail
App Password for real emails. Without them the app still works: payments are hidden and emails are saved to
`server/data/outbox/` instead of being sent. `server/.env` is git-ignored, so secrets never reach GitHub.

## Live hosting

GitHub Pages only serves static files, and this app needs a running Node server and a database, so it's hosted on
**Render** straight from this GitHub repo (the `render.yaml` blueprint):

1. Click **Deploy to Render** above (sign in with GitHub).
2. Fill in the secrets it asks for (`APP_URL` = the `https://….onrender.com` address Render gives you; Stripe and Gmail are optional).
3. Every `git push` to `main` redeploys automatically.

Free plan notes: the service sleeps after 15 minutes without visitors (the first visit takes ~30 s to wake up), and the
SQLite file is reset when the service restarts, so accounts are for demo purposes. On a public HTTPS URL, Gmail's own
one-click **Unsubscribe** button and push notifications work for everyone.

## Features vs. the brief

| Requirement | How it's done |
|---|---|
| Resource = pet, users = pet owners, multiple pets each | `pets.owner_id → users.id`, up to 12 pets per owner |
| Authentication | Username + password (scrypt hash), random session token sent as `Bearer` header |
| Persist UUID, age, food, water, energy | SQLite table `pets` (`id` is a UUID) — file `server/data/pets.db` |
| Time changes the stats | See rules below; server applies elapsed time on every request + background ticker every 5 s |
| Relationship between stats | Low food/water drains energy; age only grows when fed, hydrated and healthy; neglect makes the pet sick; sleeping at night restores more energy |
| Speed up time (like YouTube x2) | 1x · 2x · 5x · 10x per pet |
| Feed / water, see stats | Buttons + stat bars with “5/10 food” text |
| Image of the pet | Hand-drawn SVG pets (cat, puppy, bunny, hamster, panda) whose face changes with mood |
| UI updates every 2–5 s | Polls `/api/state` every 3 s |
| Push notification under a threshold | Web Push (`web-push` library + service worker) when food, water, energy or hygiene ≤ 3, plus email reminders (max 2 a day) |

### Extra: Paw Coins 🪙 and the shop
- Start with 50 coins. Earn +3 for a cuddle (pet your pet 5 times on its page; once a minute per pet, enforced by the server), +2 per useful care action, +5 for cheering up a sad pet, +10 each time a pet ages a day, +20 daily login bonus.
- **Accessories** (14, in head / face / neck / back slots: party hat, bow, flower crown, crown, beanie, headphones, sunglasses, heart glasses, monocle, scarf, bow tie, bandana, fairy wings, superhero cape) — drawn on the pet, one per slot.
- **Places** — Cozy Room (free), Sunny Meadow, Beach Day, Snowy Hills, Starry Night, Candy Land. Bought for one specific pet; on each pet's page the Places picker moves it to any place it owns (or buys a new one in one click).
- **Treats, care & medicine** — instant stat boosts from your backpack (treat, spring water, energy snack, bubble soap, Sleep Points) and **Vet Medicine** that cures a sick pet.
- **Toys** — ball, yarn, teddy, rubber duck. Bought for one pet, drawn next to it; play together for +2 coins.
- **Home upgrades** — Cozy Bed (quilted bed, sleep restores energy twice as fast), Auto Water Bowl (while switched on, the pet drinks by itself: +1 water every game hour up to 10).
- In the shop, accessories are previewed on your own pet (“Try on”) and put on that pet automatically when bought.

### Buying Paw Coins with Stripe
The shop sells coin packs (100 / 550 / 1200 coins for €0.99 / €4.99 / €9.99) through **Stripe Checkout**.

1. Get a **test** secret key from https://dashboard.stripe.com/test/apikeys
2. `cp server/.env.example server/.env` and set `STRIPE_SECRET_KEY=sk_test_...`
3. Restart `npm run dev`, open the Shop, pick a pack and pay with test card `4242 4242 4242 4242` (any future date, any CVC).

Flow: the browser asks the API to create a Checkout Session (prices are defined only on the server), gets redirected to Stripe, and on return the API retrieves the session from Stripe and credits the coins once (table `payments`, idempotent). Optionally, `stripe listen --forward-to localhost:3001/api/stripe/webhook` plus `STRIPE_WEBHOOK_SECRET` also credits coins via the `checkout.session.completed` webhook, so coins arrive even if the tab is closed after paying.

### Email care reminders (newsletter-style)
- Add an email when signing up or in **Settings**. Nothing is sent until you click the link in the **confirmation email** (double opt-in).
- When a pet's food, water or energy drops to 3 or less, you get **one digest email** listing every pet that needs care, with stats and a “Take care of …” button. To keep it stress-free: **at most 2 emails a day** (`EMAIL_MAX_PER_DAY`), at least 6 hours apart (`EMAIL_MIN_GAP_HOURS`). A **weekly summary** (coins earned, new trophies, how each pet is growing) can be switched on/off in Settings.
- **Unsubscribe** like any newsletter: the link in every email footer opens a one-click unsubscribe page (with “Oops, resubscribe me”), the toggle in Settings, and the standard `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers (RFC 8058), so Gmail shows its own Unsubscribe button.
- Sending uses Nodemailer. Set `GMAIL_USER` and `GMAIL_APP_PASSWORD` in `server/.env` (needs 2-Step Verification, then https://myaccount.google.com/apppasswords). Without them, emails are saved to `server/data/outbox/*.html` so you can still open and show them.
- Note: Gmail's one-click button POSTs from Google's servers, so it only works once the app is deployed on a public HTTPS URL (`APP_URL`). On localhost the footer link works.

### Pet monitor
Stats are shown as soft segmented rings (10 segments = 0–10) with hand-drawn icons (bowl, droplet, bolt, soap bubble) that fill like liquid with the stat level, Great / Okay / Low tags, and a +/− badge when a value changes. Pet cards show a compact version. The pet page also has a line chart of the last 48 game hours (with hover tooltip and a table view).

## Game rules (stats are 0–10)

- New pet: food 7, water 7, energy 10, age 0.
- 1 game hour = 30 real seconds at 1x (3 s at 10x).
- Every game hour: water −1; food −1 every 2nd hour; energy −1 every 2nd hour (being awake).
- **Relationship:** if food ≤ 2 or water ≤ 2, energy drops an extra 1 every hour.
- **Age:** +1 day every 6 game hours, only if food > 3 and water > 3.
- Feed +3 food · Water +3 water.
- **Bed:** put a pet to bed (from its page or the 🛏️ button on its card). While asleep it gains +1 energy per hour (+2 in a Cozy Bed), doesn't get tired, and wakes up by itself at 10/10 (with a push notification). A starving pet can't rest, even in bed. Accessories stay on while sleeping.
- **Hygiene:** −1 every 3rd hour while awake; the Bath button fills it to 10. Low hygiene shows mud and flies.
- **Sickness (relationship):** very dirty (≤ 2), no food or no water for 4 hours in a row → the pet gets sick. Sick pets lose extra energy and don't age. Vet Medicine (shop) cures them.
- **Day & night:** the game clock starts at 08:00; night is 21:00–06:00 (darker scene, moon). Sleeping at night gives +1 extra energy per hour.
- **Life stages:** Baby (0–2 days, smaller with a curl) → Young (3–7) → Adult (8+). Growing up gives +25 coins and a notification.
- **Toys** (bought per pet): shown next to the pet; play = −1 energy, +2 coins (every 45 s).
- **Treat Catch** mini-game: 20 s, catch falling treats, dodge 🌶️. 1 coin per 2 treats (max 12), +1 food per 5 treats, costs 2 energy and 1 hygiene, 2 min cooldown. The server checks the game length and caps the score.
- **Trophies:** 14 achievements that each pay coins once, plus a leaderboard of the oldest pets.
- **Visits:** create a visit link for a pet; friends can watch it without an account and send hearts (+1 coin each to the owner, up to 10 a day).
- Moods: happy, hungry, thirsty, sleepy, exhausted, muddy, sick. Pets never die; they just look sad until cared for.
- Notification when food, water, energy or hygiene reaches 3 or less (once per drop), and when a pet gets sick or grows up.

## Notifications
Click **Turn on reminders** in the header and allow notifications. Works on `localhost` in Chrome, Edge, Firefox and Safari (macOS 13+). If notifications are blocked, the app still shows in-app alerts.

## API

| Method | Path | |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | auth |
| GET | `/api/state` | user + pets + inventory (what the UI polls) |
| GET/POST | `/api/pets` | list / adopt `{name, species}` |
| GET/DELETE | `/api/pets/:id` | one pet / rehome |
| POST | `/api/pets/:id/cuddle` | cuddle reward (+3, 60 s cooldown per pet) |
| POST | `/api/pets/:id/scene` | `{sceneId}` move the pet to a place it owns |
| POST | `/api/pets/:id/bowl` | `{on}` switch the Auto Water Bowl |
| POST | `/api/pets/:id/feed`, `/water`, `/bath`, `/sleep`, `/wake` | care / bed |
| POST | `/api/pets/:id/toys/play` | `{toyId}` play with a toy (+2, 45 s cooldown) |
| POST | `/api/pets/:id/game/start`, `/game/finish` | Treat Catch: start → `{gameId}`, finish `{gameId, score}` (server checks time, caps score) |
| GET | `/api/pets/:id/history` | stats of the last 48 game hours (chart) |
| POST | `/api/pets/:id/share` | `{on}` create / turn off the visit link |
| GET/POST | `/api/visit/:token`, `/api/visit/:token/heart` | public visit page + send a heart (no login) |
| GET | `/api/trophies`, `/api/leaderboard` | achievements / oldest pets |
| PATCH | `/api/pets/:id/speed` | `{speed: 1|2|5|10}` |
| POST | `/api/pets/:id/use`, `/api/pets/:id/equip` | use item / wear accessory |
| GET/POST | `/api/shop`, `/api/shop/buy` | catalog / buy `{itemId, petId?}` |
| GET | `/api/coins/packs` | coin packs + whether Stripe is configured |
| POST | `/api/coins/checkout`, `/api/coins/confirm` | start Stripe Checkout `{packId}` / credit after payment `{sessionId}` |
| POST | `/api/stripe/webhook` | Stripe webhook (signature verified) |
| GET/PUT/PATCH | `/api/settings/email` | email address / alerts on-off |
| POST | `/api/settings/email/resend`, `/api/settings/email/test` | resend confirmation / send a test email |
| PATCH/POST | `/api/settings/email/weekly`, `/api/settings/email/weekly-now` | weekly summary on-off / send it now |
| POST | `/api/email/verify`, `/api/email/unsubscribe`, `/api/email/resubscribe` | links from emails (token, no login) |
| POST | `/api/email/one-click-unsubscribe?token=` | RFC 8058 one-click unsubscribe |
| GET/POST | `/api/push/public-key`, `/api/push/subscribe` | web push |

## Project layout
```
server/src/simulation.js    game rules (pure functions, tested in server/test)
server/src/pets.js          pet logic, shop, toys, mini-game, visits on top of the database
server/src/achievements.js  trophies + leaderboard
server/src/email.js         Gmail/SMTP reminders, double opt-in, unsubscribe, weekly summary
server/src/payments.js      Stripe Checkout for coin packs
server/src/index.js         Express routes + background ticker
client/src/components/      PetAvatar (SVG pets), Scene (places, night), Vitals, HistoryChart, TreatCatch, ...
client/src/pages/           Login, PetList, PetDetail, Shop, Trophies, Settings, Visit, email links
client/public/sw.js         service worker that shows push notifications
render.yaml                 one-click deploy on Render
```

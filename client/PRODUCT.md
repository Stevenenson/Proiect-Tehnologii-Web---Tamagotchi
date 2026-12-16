# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Animal lovers in general** (primary): people who like cute pets and casual care games. They open the app on a phone or laptop for short, frequent check-ins: feed, water, bath, bed, a cuddle, a quick game.
- **Professor / course evaluators**: the Web Technologies course graders checking the Tamagotchi brief. They need each brief requirement to be findable and demonstrable in a few minutes.

## Product Purpose
Pawsome Pals is a Tamagotchi-style virtual pet web app: owners adopt several pets and keep them fed, hydrated, rested and clean while game time passes. It exists to fulfil the course brief (multiple pets per owner, authentication, persisted stats, time-driven stats with relationships between them, speed-up control, live UI, threshold notifications, frontend + API + database).

Success means **people keep playing**: players come back regularly because caring for their pets feels rewarding, and the brief requirements are still clearly met for evaluation.

## Positioning
A cozy care game, not a guilt machine: pets never die, they only look sad until cared for, and reminders are deliberately gentle. Care is rewarded (Paw Coins, growth, trophies) rather than neglect punished harshly.

## Operating Context
- Played in short sessions, often on phones via a shared link; the UI polls the server every 3 s so changes appear live.
- Game time: 1 game hour = 30 s at 1x, with 1x/2x/5x/10x speed per pet (used heavily in demos).
- Reminders: Web Push when a stat drops to 3 or below; email digests via Gmail, at most 2 a day and 6 hours apart, plus an optional weekly summary; every email has one-click unsubscribe.
- Friends can view a pet through a public visit link and send hearts without an account.
- Hosting: currently runs locally and is shared through a temporary Cloudflare tunnel; a Render blueprint (`render.yaml`) exists for permanent hosting.

## Capabilities and Constraints
- Stack: React 18 + Vite frontend, Node.js + Express API, SQLite (`node:sqlite`); npm workspaces `client/` and `server/`.
- Stats 0–10: food, water, energy, hygiene; plus age, life stage (baby/young/adult), sickness, day/night clock.
- Economy: Paw Coins earned through care, cuddles, toys, the Treat Catch mini-game, growth, trophies and daily bonus; spent in the shop on accessories, places, treats/medicine, toys and home upgrades.
- Coin packs are sold through Stripe Checkout in **test mode only**. Real payments are out of scope for this school project.
- Secrets live only in `server/.env` (git-ignored); the repo is public on GitHub.
- UI copy is in **English**.

## Brand Commitments
- Name: **Pawsome Pals** 🐾. Friendly, warm voice aimed at animal lovers.
- The established soft pastel, rounded look is the app's identity. The user explicitly rejected a neon/futuristic HUD as out of place: new elements must match the existing theme.

## Evidence on Hand
- Screenshots in `docs/screenshots/` (pet page, pet list on mobile, Treat Catch, visit page).
- Brief-to-implementation table and game rules in the root `README.md`.
- No testimonials, user numbers or press exist; do not invent any.

## Product Principles
1. **Calm, never stressful.** Pets never die, reminders are rare and kind, nothing guilt-trips the player.
2. **Care is its own reward.** Every caring action gives visible, immediate feedback (animation, stat change, coins).
3. **One coherent cozy world.** New features extend the existing pastel look instead of introducing a new style.
4. **The brief stays obvious.** Required features (stats as "5/10 food", feed/water, speed control, notifications) remain easy to find for evaluation.
5. **Phone first in practice.** Every screen must work at phone width, since most players open a shared link on mobile.

## Accessibility & Inclusion
No formal standard was specified. Existing practice: respects `prefers-reduced-motion`, stats have text values alongside colour, and the history chart has a table view.

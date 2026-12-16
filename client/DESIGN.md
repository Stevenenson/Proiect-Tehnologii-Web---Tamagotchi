---
name: Pawsome Pals
description: Cozy virtual pets you feed, water and cuddle, in a warm pastel playroom.
colors:
  cream: "#FFF6EC"
  cream-deep: "#FDEBD8"
  card: "#FFFFFF"
  cocoa-ink: "#4A3A30"
  cocoa-muted: "#6F5E52"
  biscuit-line: "#F1E0CF"
  peach: "#FFB38A"
  peach-deep: "#F2895A"
  baked-apricot: "#C2561F"
  baked-apricot-press: "#9E4416"
  peach-ink: "#A84A18"
  mint: "#9FDFC6"
  mint-deep: "#3FAE86"
  mint-ink: "#22704F"
  sky: "#8FD3F4"
  butter: "#FFD86B"
  lavender: "#C9B8F0"
  lavender-ink: "#3E2F78"
  focus-violet: "#7A5FC4"
  rose: "#F7A6B8"
  danger: "#E4625E"
  danger-ink: "#C2413D"
typography:
  display:
    fontFamily: "Fredoka, Nunito, system-ui, sans-serif"
    fontSize: "clamp(2rem, 5vw, 2.8rem)"
    fontWeight: 600
    lineHeight: 1.15
  headline:
    fontFamily: "Fredoka, Nunito, system-ui, sans-serif"
    fontSize: "clamp(1.8rem, 4vw, 2.4rem)"
    fontWeight: 600
    lineHeight: 1.15
  title:
    fontFamily: "Fredoka, Nunito, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Fredoka, Nunito, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    lineHeight: 1.2
  code:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "0.85em"
rounded:
  sm: "14px"
  md: "24px"
  pill: "999px"
spacing:
  gutter: "16px"
  card: "1.4rem"
  card-compact: "1.1rem"
  stack: "1.2rem"
components:
  button-primary:
    backgroundColor: "{colors.baked-apricot}"
    textColor: "{colors.card}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1.25rem"
  button-secondary:
    backgroundColor: "{colors.cream-deep}"
    textColor: "{colors.cocoa-ink}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1.25rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.cocoa-ink}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1.25rem"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.cocoa-ink}"
    rounded: "{rounded.md}"
    padding: "{spacing.card}"
  chip:
    backgroundColor: "{colors.cream-deep}"
    textColor: "{colors.cocoa-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.3rem 0.7rem"
  chip-good:
    backgroundColor: "#DFF6EC"
    textColor: "{colors.mint-ink}"
    rounded: "{rounded.pill}"
  chip-warn:
    backgroundColor: "#FFF0D2"
    textColor: "#8A5A0A"
    rounded: "{rounded.pill}"
  chip-bad:
    backgroundColor: "#FDE2E1"
    textColor: "#A33A36"
    rounded: "{rounded.pill}"
  input:
    backgroundColor: "#FFFCF8"
    textColor: "{colors.cocoa-ink}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1rem"
---

# Design System: Pawsome Pals

## Overview

**Creative North Star: "The Cozy Playroom"**

Pawsome Pals is a warm playroom where small pets live. Everything is soft: cream walls with a faint paw-print pattern, rounded cards like cushions, pill buttons that squish down like rubber toys when pressed. The pets themselves are the stars. They are hand-drawn SVG characters with moods, life stages and little scenes, and the interface around them stays quiet so they can be seen.

The product is a calm care game, never a stressful one. Pets don't die; they look sad until someone helps. Color says how a pet feels, but it always comes with a word and an icon. Density is low and friendly. One task per card, large touch targets, and short plain-English copy with a little warmth ("Shh… let them sleep").

The look is pastel and lit from above, not glowing. The neon, HUD-on-dark direction was tried and rejected; this world is daylight.

**Key Characteristics:**
- Cream page, white cushion cards, cocoa-brown text (never pure black).
- One pastel per care need: peach food, sky water, butter energy, lavender hygiene, mint "all good".
- Pastels are fills; text always uses the deeper "ink" version of a hue.
- Fredoka for anything you'd say out loud (names, titles, buttons), Nunito for reading.
- Tactile pill buttons with a solid under-shadow that collapses when pressed.
- Hand-drawn SVG pets and scenes; motion is gentle and stops under Reduce Motion.

## Colors

A sunlit pastel palette on cream, with each pastel paired to a darker ink that carries text.

### Primary
- **Peach** (#FFB38A): the brand. Logo tile, food rings, highlights, focus borders on fields.
- **Baked Apricot** (#C2561F): the one action fill. Primary buttons ("Adopt a pet", "Play", "Buy"), checkbox and caret accent. White text on it is 4.5:1.
- **Baked Apricot Press** (#9E4416): the solid under-shadow of primary buttons.
- **Peach Ink** (#A84A18): peach as text. Links, "Get toys →", the wordmark. 5.7:1 on white.

### Secondary
- **Mint** (#9FDFC6) / **Mint Deep** (#3FAE86): the "happy and healthy" state in fills and rings.
- **Mint Ink** (#22704F): "Great" chips, "✓ Here now", young-stage chip text.
- **Sky** (#8FD3F4): water.
- **Butter** (#FFD86B): energy, coins, daytime.
- **Lavender** (#C9B8F0): hygiene, sleep, night, the active speed and the user avatar.
- **Lavender Ink** (#3E2F78): text on lavender.
- **Focus Violet** (#7A5FC4): the 3px keyboard focus ring (offset 2px). It is 4.6:1 on cream, where pale lavender would only be 1.7:1.
- **Rose** (#F7A6B8): cuddles, hearts, the baby stage.

### Neutral
- **Cream** (#FFF6EC): page background, under a paw-print pattern at 7% peach.
- **Cream Deep** (#FDEBD8): secondary buttons, segmented tracks, default chips.
- **Card White** (#FFFFFF): cards and dialogs.
- **Biscuit Line** (#F1E0CF): 1px card borders, 2px field and ghost-button borders.
- **Cocoa Ink** (#4A3A30): all body text and headings.
- **Cocoa Muted** (#6F5E52): secondary text. 5.8:1 on cream.
- **Danger** (#E4625E) / **Danger Ink** (#C2413D): low stats and destructive links. The fill is for rings; the ink is for text.

### Named Rules
**The Fill-Not-Text Rule.** Pastels (#FFB38A, #F2895A, #3FAE86, #E4625E, #C9B8F0) are fills, rings and illustration only. Any text in that hue uses its ink: Peach Ink, Mint Ink, Danger Ink, Lavender Ink. Every text pair meets 4.5:1.

**The One Action Rule.** Baked Apricot is the only filled call to action on a screen region. Everything else is a soft cream or ghost button.

**The Never-Color-Alone Rule.** A pet's state is always a word plus an icon ("Thirsty 💧", "Muddy"). Color only reinforces it.

## Typography

**Display Font:** Fredoka (with Nunito, system-ui)
**Body Font:** Nunito (with system-ui)
**Code Font:** ui-monospace / Menlo, only for file paths in developer and setup notes

**Character:** Fredoka is round and toy-like, so names and buttons feel friendly to say. Nunito is a soft, highly legible sans for reading paragraphs and numbers.

### Hierarchy
- **Display** (600, clamp(2rem, 5vw, 2.8rem), 1.15): the pet's name on its page. Long names (over 12 characters) step down to clamp(1.6rem, 7vw, 2.2rem) and wrap anywhere.
- **Headline** (600, clamp(1.8rem, 4vw, 2.4rem), 1.15): page titles ("Hi, Ana!", "Pet shop", "Trophies").
- **Title** (600, 1.25rem, 1.15): card headings ("How Mochi is doing", "Play time"); buttons use Fredoka 600 at 1rem.
- **Body** (400, 1rem, 1.5): paragraphs and helper text; secondary text at 0.88rem in Cocoa Muted.
- **Label** (Fredoka 600, 0.8rem): chips and status pills. Field labels are Nunito 700 at 0.92rem.

### Named Rules
**The Say-It-Out-Loud Rule.** Fredoka is for words a person would say: names, titles, buttons, chips. Paragraphs, stats and form inputs use Nunito.

**The 11px Floor Rule.** No rendered text is smaller than 11px, including chart axes. SVG charts are drawn at their real pixel width so their text never scales down.

## Layout

One centered column of content, max 1120px, with a 16px gutter on phones. The pet list is a responsive card grid. The pet page sits the stage card beside a side column on wide screens and stacks it on phones. The side column holds four sections (Care · Play · Home · Diary) behind a segmented control, so one group of cards shows at a time instead of a long scroll. Cards stack with 1.2rem gaps and have 1.4rem padding (1.1rem on phones).

Responsive behavior uses one breakpoint, 640px. Below it:
- Top navigation becomes a fixed bottom tab bar with icons and labels, padded for the safe area.
- The header shrinks to one row: logo, bell, coins, avatar.
- Vital and action grids go from 4 columns to 2. Mini vitals on pet cards stay at 4.
- Every control is at least 44px tall.

## Elevation & Depth

Depth is soft and lifted, like cushions on a floor, never dramatic. Cards float on one warm ambient shadow plus a 1px biscuit border. Buttons and care actions use a solid, unblurred under-shadow that reads as physical thickness. Pressing moves the button down into it. Dialogs sit on a 35% cocoa scrim.

### Shadow Vocabulary
- **Cushion** (`box-shadow: 0 2px 0 rgba(91, 70, 54, 0.06), 0 12px 32px -12px rgba(180, 120, 80, 0.28)`): every card, toast and the active tab pill's cousin.
- **Cushion Hover** (`0 2px 0 rgba(91, 70, 54, 0.06), 0 18px 40px -14px rgba(180, 120, 80, 0.4)`): pet cards on hover. The card stays still; only the pet avatar inside lifts 3px.
- **Toy Press** (`0 4px 0 #9E4416`, collapsing to `0 1px 0` on press): primary buttons. Secondary variants use their own deeper tint (for example `0 4px 0 #CFC1F0` on the lavender bed button).
- **Tab Pill** (`0 2px 8px -2px rgba(150, 100, 60, 0.3)`): the sliding selected segment.

### Named Rules
**The Still-Under-The-Pointer Rule.** Hover never moves the element under the cursor. It brightens or deepens its shadow, and a child may move instead.

## Shapes

Everything is rounded; there are no sharp corners in the interface. Cards and scenes use 24px, fields and small tiles use 14px, and every button, chip, segmented control and tab pill is a full pill (999px). Borders are soft biscuit lines: 1px on cards, 2px on fields and ghost buttons. Illustrations follow the same rule, with chubby round pets, rounded furniture and blob shadows.

## Components

### Buttons
Soft and squishy: pills with a solid under-shadow that squash when pressed, like a rubber toy.
- **Shape:** full pill (999px), Fredoka 600 at 1rem, padding 0.7rem 1.25rem; small variant 0.4rem 0.9rem at 0.9rem.
- **Primary:** Baked Apricot fill, white text, `0 4px 0` Baked Apricot Press under-shadow.
- **Hover / Active:** hover brightens 4%; active moves down 1px and the under-shadow collapses to 1px. Disabled sits at 50% opacity.
- **Secondary:** Cream Deep fill with Cocoa Ink text.
- **Ghost:** transparent with a 2px Biscuit Line inset ring.
- **Care actions** (Feed / Water / Bath / Bed) are large rounded tiles in their need's pastel, with a matching deeper under-shadow and an icon.

### Chips
- **Style:** pill, Fredoka 600 at 0.8rem, padding 0.3rem 0.7rem, on a pale tint with that tint's ink as text.
- **State:** good (mint), warn (butter), bad (rose-red), sleep and night (lavender), day (butter), soft (cream on muted). Life stages: baby rose, young mint, adult apricot. A chip always carries a word, often with an emoji.

### Cards / Containers
- **Corner Style:** 24px.
- **Background:** Card White. The pet stage card uses a warm radial glow (#FFFFFF → #FFF3E4 → #FDE6CF), which turns lavender (#F4F0FF → #D3C7F3) while the pet sleeps.
- **Shadow Strategy:** Cushion (see Elevation).
- **Border:** 1px Biscuit Line.
- **Internal Padding:** 1.4rem (1.1rem on phones).

### Inputs / Fields
- **Style:** Nunito 600 at 1rem, padding 0.75rem 1rem, 14px radius, 2px Biscuit Line border on #FFFCF8.
- **Focus:** the border turns Peach. The caret and checkboxes use Baked Apricot.
- **Error:** a Danger Ink message below the field with `role="alert"`. Rules such as "At least 4 characters" are shown before submitting.

### Navigation
- **Desktop:** Fredoka 600 links in Cocoa Muted. The active link is a white pill with the Cushion shadow, and hover gives a 60% white wash.
- **Phone (under 640px):** a fixed bottom tab bar with four equal tabs (My pets, Shop, Trophies, Settings). Each tab has a 22px line icon and a 0.78rem label. The active tab is Peach Ink on a #FFEADB pill. The bar background is 96% cream with blur, a top border, and padding for the safe area.

### Pet Stage (signature)
The pet's page centers on a framed scene: a room, meadow or beach drawn in SVG, with day and night variants. The hand-drawn pet sits in it, its mood visible in its face, plus any accessories, toys, mud and bubbles. Tapping the pet cuddles it. When the pet reaches a new life stage it grows in place over 0.9s with a golden glow and rising sparkles. This is the system's one authored motion moment.

### Vital Rings
Four ring gauges (food, water, energy, hygiene). Each shows a segmented ring in its pastel, a liquid-fill icon whose surface waves gently on the large rings only, the "7/10 food" text, and a status chip. Low values switch the ring to Danger and pulse softly.

## Do's and Don'ts

### Do:
- **Do** use Baked Apricot (#C2561F) for the single primary action, with white text and the `0 4px 0 #9E4416` under-shadow.
- **Do** set text in an ink color: Cocoa Ink #4A3A30, Cocoa Muted #6F5E52, or the hue's ink (#A84A18, #22704F, #C2413D, #3E2F78).
- **Do** pair every state color with a word and an icon.
- **Do** keep controls at least 44px tall on phones and text at least 11px everywhere.
- **Do** keep motion gentle: 150–300ms for state changes with `cubic-bezier(0.16, 1, 0.3, 1)`. Under Reduce Motion, stop loops and movement but keep feedback as soft fades.
- **Do** draw new pets, items and scenes as SVG in the house style: chubby round forms, 3px #5B4636 outlines (2.5–4px for details), pastel fills, pink cheeks.

### Don't:
- **Don't** use the neon, HUD-on-dark look. This world is daylight pastel on cream; that direction was tried and rejected.
- **Don't** use a pastel (#FFB38A, #F2895A, #3FAE86, #E4625E) or white-on-lavender as text. Each of them is under 4.5:1.
- **Don't** move the hovered element itself (no `translateY` on hover). Brighten it or move a child.
- **Don't** animate small decorative details that can't be seen, such as the liquid wave in icons under 30px or on full icons.
- **Don't** make care feel urgent: no countdown alarms and no "your pet is dying". Pets look sad and recover.

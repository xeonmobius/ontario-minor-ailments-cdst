---
name: Ontario Minor Ailments CDST
description: Calm clinical teal on cool paper, Geist throughout, one soft shadow reserved for paper.
colors:
  primary: "oklch(0.42 0.1 190)"
  primary-foreground: "oklch(0.98 0.005 190)"
  accent: "oklch(0.52 0.08 170)"
  destructive: "oklch(0.55 0.22 25)"
  background: "oklch(0.975 0.005 250)"
  foreground: "oklch(0.18 0.02 250)"
  card: "oklch(0.995 0.002 250)"
  muted: "oklch(0.945 0.01 250)"
  muted-foreground: "oklch(0.50 0.02 250)"
  border: "oklch(0.90 0.015 250)"
  ring: "oklch(0.50 0.08 190)"
  counter: "oklch(0.93 0.007 90)"
typography:
  display:
    fontFamily: "Geist, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Geist, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Geist, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
rounded:
  md: "0.5rem"
  lg: "0.5rem"
  xl: "0.75rem"
spacing:
  xs: "0.5rem"
  sm: "1rem"
  md: "1.5rem"
  lg: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    padding: "0 0.625rem"
    height: "2rem"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "0 0.625rem"
    height: "2rem"
---

# Design System: Ontario Minor Ailments CDST

## Overview

**Creative North Star: "The Protocol Colleague"**

The interface is a calm guide through a regulated clinical protocol: one screen, one job, no ornament. Density is moderate, colour is restrained to a single teal accent on cool near-white paper, and every surface is flat except paper. Authority comes from structure (ruled sections, labelled fields, set type), not from decoration.

Brand commitments that constrain the visuals: clinical, calm, trustworthy; clarity over elegance; print-ready by default.

**Key Characteristics:**
- Single teal accent on cool paper; red reserved for destructive and red-flag states.
- Flat surfaces separated by 1px rules; shadows appear only under paper.
- Geist sans everywhere; serif appears only inside rendered documents.
- 8px radius on controls, 12px on cards.

## Colors

A cool, low-chroma palette with one saturated teal for actions and emphasis.

### Primary
- **Prescribing Teal** (`--primary`, oklch(0.42 0.1 190)): primary buttons, active state, section rules on documents, status "Live".

### Secondary
- **Soft Accent** (`--accent`, oklch(0.52 0.08 170)): secondary emphasis.

### Neutral
- **Paper** (`--background`): page ground.
- **Card** (`--card`, `--popover`): raised surfaces, dialogs, sheets.
- **Muted** (`--muted`, `--secondary`): inset bands and hover grounds.
- **Ink** (`--foreground`): text.
- **Muted Ink** (`--muted-foreground`): labels, secondary copy.
- **Rule** (`--border`, `--input`, `--sidebar-border`): 1px dividers and input strokes.
- **Counter** (oklch(0.93 0.007 90)): warm grey, used only as the desk behind sample documents on the landing page.

### Named Rules
**The Red Is Reserved Rule.** `--destructive` is used only for destructive actions and red-flag states. It never decorates.

## Typography

**Display Font:** Geist (sans-serif fallback)
**Body Font:** Geist
**Document Font:** system serif stack, only inside rendered sample documents and PDFs

**Character:** A single neutral grotesque, tightened at large sizes, carrying a utilitarian confidence. Serif is reserved for the artifact the pharmacist prints.

### Hierarchy
- **Display** (700, 1.75–2.25rem, 1.1): page-level headlines on public pages.
- **Title** (700, 1.125–1.5rem, tight): bar titles (`PageShell`), section headings, sheet headings.
- **Body** (400–500, 0.875–1rem, 1.5–1.625): copy; `text-base` in inputs, `text-sm` in cards.
- **Label** (500–700, 0.6875–0.75rem): form labels; uppercase with 0.09em tracking inside documents.

## Layout

Inner pages use `PageShell`: a bordered top bar and a centred `max-w-3xl` column with `px-6 py-8`. Auth pages are centred `max-w-md` flows. The landing page uses a `max-w-6xl` container and a 60px sticky nav. Breakpoints follow Tailwind defaults (sm 640, lg 1024). Section rhythm on the landing page is `py-16 lg:py-24`.

## Elevation & Depth

Hybrid: tonal layering by default (card on paper, muted band on paper, 1px rules). The one shadow in the system belongs to paper: `0 20px 44px -22px rgba(28,43,43,0.45), 0 1px 0 rgba(28,43,43,0.08)`, deepening to `0 30px 54px -24px rgba(28,43,43,0.55)` on hover. Cards use a `ring-1 ring-foreground/10` instead of a shadow.

### Named Rules
**The Paper-Only Shadow Rule.** No component casts a shadow. Only document sheets do.

## Shapes

Controls are `rounded-lg` (8px); cards `rounded-xl` (12px); badges pill (`rounded-4xl`); document sheets `rounded` (4px). Borders are 1px `--border`; documents use a 2px teal rule under their heading and a 1px foreground rule as a signature line.

## Components

### Buttons
- **Shape:** 8px radius.
- **Primary:** teal on teal-foreground, `h-8 px-2.5 text-sm font-medium`. Marketing CTAs use `h-11` with `text-[15px]`.
- **Hover / Focus:** primary dims to 80%; `focus-visible` sets a 3px ring at 50% `--ring` with a `--ring` border.
- **Secondary:** `outline`, `secondary`, `ghost`, `destructive` (tinted text), `link`.

### Inputs / Fields
- **Style:** `h-8`, 1px `--input` stroke, transparent ground, 8px radius, `text-base`.
- **Focus:** ring border plus 3px ring at 50%.
- **Error:** `--destructive` border and 20% ring.

### Chips
- **Style:** pill, `h-5`, `text-xs font-medium`; primary (teal fill), outline, or tinted destructive.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** `--card`.
- **Border:** `ring-1 ring-foreground/10`.
- **Internal Padding:** `py-4`, `gap-4` (`size="sm"`: `py-3`, `gap-3`).

### Navigation
Inner pages: a bordered card-coloured bar with a back button and an 18px bold title. Landing page: 60px sticky bar, wordmark left, muted `text-sm` links, account button right.

### Document Sheet
A white 4px-radius sheet in serif type: a bold heading with a 2px teal rule beneath, uppercase tracked labels with values under them, a thin signature line at the foot, and the system's only shadow. Samples carry a visible "Sample" tag at 12px.

## Do's and Don'ts

### Do:
- **Do** keep each screen to one job and one primary action.
- **Do** show critical state with text or an icon as well as colour.
- **Do** respect `prefers-reduced-motion` (`motion-safe:` / `motion-reduce:`) on every transition.
- **Do** keep serif type inside documents only.

### Don't:
- **Don't** add shadows to buttons, cards, dialogs or nav.
- **Don't** use `--destructive` for anything but destructive actions and red flags.
- **Don't** introduce a second accent colour or a second sans family.

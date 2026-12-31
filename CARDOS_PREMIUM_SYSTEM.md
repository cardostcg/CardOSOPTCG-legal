# CARDOS_PREMIUM_SYSTEM.md · One answer per question

> Status: locked 29 Dec 2026 (America/Chicago). Decisions by Art: gold is the only accent, DM Sans is the only typeface.
> Scope: cardostcg.com (this repo) and app.cardostcg.com (`cardostcg-web`). Not the mobile app.
> Precedence: this file wins over CARDOS_LEDGER_DESIGN_SYSTEM.md, CARDOS_BINDER_DESIGN_SYSTEM.md and CARDOS_SPIRAL_HERO_DESIGN_SYSTEM.md wherever they differ on type, color roles, radius, spacing, alignment, press states or motion timing. Their data, copy, accessibility and choreography rules stay in force.

## Point of view

A page looks expensive when it looks like one person decided everything. Each question below has exactly one answer. A new value is a change to this file first, never a one-off in a stylesheet.

The theme is dark. "Soft black" and "white space" mean: no pure black, no pure white, more empty Abyss.

## Tokens

Both stylesheets carry this block. The landing keeps it inline in each page's `:root`. The web app keeps it in `web/css/style.css` and mirrors it in `web/lib/theme.ts`.

```css
/* radius */
--r-sm: 4px; --r-md: 8px; --r-lg: 16px; --r-pill: 999px;
/* motion */
--t-fast: 120ms; --t-base: 200ms; --t-slow: 360ms;
--ease: cubic-bezier(.2, .8, .2, 1);
/* space, 4px base */
--s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 20px; --s-6: 24px;
--s-8: 32px; --s-12: 48px; --s-14: 56px; --s-16: 64px; --s-24: 96px;
--s-section: clamp(96px, 14vw, 200px);
/* tracking */
--tr-display: -0.04em; --tr-title: -0.03em; --tr-heading: -0.02em; --tr-label: 0.08em;
/* measure */
--m-body: 56ch; --m-lede: 44ch; --m-title: 20ch; --m-cell: 36ch;
/* color roles */
--accent: #EF9F27; --accent-hover: #F7C66A; --accent-press: #D48A1C; --on-accent: #0A0E1A;
--gain: #5DCAA5; --loss: #E5533A; --focus: rgba(255, 247, 230, .94);
```

## 1. One typeface

- DM Sans 400, 500, 600, self-hosted. No DM Mono, no 700.
- Numbers use `font-variant-numeric: tabular-nums` so columns align without a mono face.
- Label: DM Sans 500, 12px, uppercase, `--tr-label`, muted warm white.

## 2. Big titles, letters pulled in

Tracking follows size.

| Size | Tracking | Token |
|---|---|---|
| 72px and up | -0.04em | `--tr-display` |
| 40 to 71px | -0.03em | `--tr-title` |
| 24 to 39px | -0.02em | `--tr-heading` |
| Body | 0 | |
| Uppercase labels | +0.08em | `--tr-label` |

- Landing H1: DM Sans 600, `clamp(2.75rem, 7.5vw, 5.5rem)`, line-height 1.0.
- Landing H2: DM Sans 600, `clamp(2rem, 4.2vw, 3.25rem)`, line-height 1.05.
- Web app scale: 12, 14, 16, 20, 28, and one 40px page title.

## 3. Short lines

Body 56ch. Lede 44ch. H2 20ch. H1 14ch. Cell copy 36ch.

## 4. Soft black, soft white

- Abyss `#0A0E1A` is the only page surface. `--void` is no longer a surface.
- Raised surfaces: `--surface #0F1422`, `--surface-2 #151B2C`.
- Three text tiers, all warm white `rgb(255 247 230)`: text .94, muted .62, faint .52.
- No literal `#fff` or `#000` in interface rules. Exception: the Google and Apple sign-in buttons follow those brands' rules.

Measured contrast (WCAG 2.x, composited):

| Pair | Abyss | Surface | Surface-2 |
|---|---|---|---|
| Text .94 | 15.9 | 15.2 | 14.3 |
| Muted .62 | 7.2 | 7.1 | 6.8 |
| Faint .52 | 5.4 | 5.3 | 5.2 |
| Accent `#EF9F27` | 8.9 | 8.5 | 7.9 |
| Link `#FFE7B8` | 15.9 | 15.2 | 14.2 |
| Gain `#5DCAA5` | 9.6 | 9.1 | 8.5 |
| Loss `#E5533A` | 5.2 | 4.9 | 4.6 |

Abyss text on the accent fill is 8.9. On the hover fill 12.1. On the press fill 6.8.

Vermilion `#D9381E` measures 4.2 on Abyss and 4.0 on Surface, so loss text uses `--loss #E5533A`. `#D9381E` is kept for fills and large numerals only.

## 5. One accent

Gold `#EF9F27` means "you can act on this" or "this is the number that matters".

Gold is used for:

- The primary button: gold fill, Abyss text.
- Inline links: `--gold-100`, underlined.
- The active tab, rail item and selected swatch ring.
- The second line of the H1.
- Headline numbers in readouts and price tiles.

Gold is not used for section labels, H3s, list bullets, borders on idle controls, or decoration.

- Gain is teal `--gain`, loss is `--loss`. Each always carries a sign and an arrow, never color alone.
- Error text and destructive actions use `--loss`. Success messages are plain text in `--text`, with no color of their own.
- Data coding is not interface color: grader tags and card rarity marks may keep their own hues, but only on the tag or the card edge, never on a control.
- Focus ring: 2px `--focus`, 3px offset. It is neutral so it shows on a gold button.
- Deleted from both repos: `--link`, `--link-hover`, `--indigo`, `--os-blue`.
- Binder cover colors (Wada) and spiral game mats are materials on objects. They stay, and they never become interface colors.

## 6. More space than feels right

- Section padding `--s-section`.
- Label to title 20px. Title to content 56px.
- No divider hairlines between sections. Space separates them.
- The hero keeps its measured positions (see the Spiral doc).
- Web app: cell padding 24px, list rows 16px, 48px between dashboard sections.

## 7. One edge

- The left padding of the page container is the edge. Brand, label, title, body, cells, buttons and footer start on it.
- Centered text is not used. Exceptions: a numeral inside a fixed tile, the tab bar's icon labels, and a counter between two arrows.
- Numbers in tables align right on their own column. That is the one allowed second edge.
- An interactive object on its own stage (the binder, the spiral) may sit inside the stage. Its heading, controls and CTA still start on the edge.

## 8. Images that look like one person shot them

Capture spec for product screenshots:

- One phone size: 390 x 844 points at 3x.
- The current store build, the demo account, USD, dark theme.
- No device bezel, no status bar edits, no drop shadow baked in.
- Shown on an Abyss mat with `--r-md` corners and a 1px neutral hairline.
- One crop ratio on the page: 5:6.

Other rules:

- Game and grader names are set in DM Sans. No publisher or grader logos.
- Card art is 63:88, inside a sleeve or a mat, never cropped, never loose.
- The web app has no photo background. The page is flat Abyss.

## 9. Corners that match

| Token | Value | Used on |
|---|---|---|
| `--r-sm` | 4px | Cells, inputs, tags, bars |
| `--r-md` | 8px | Panels, tiles, images |
| `--r-lg` | 16px | Dialogs, bottom sheets |
| `--r-pill` | 999px | Buttons, chips |

- Nested corners: inner radius is the outer radius minus the padding between them, floor 0.
- A circle (`50%`) is allowed for dots and round icon buttons.
- Physical objects keep their own geometry: trading cards, the binder cover, page and spine, the app icon.

## 10. Buttons that sink

One press state for every pressable thing:

```css
transform: translateY(1px) scale(.985);   /* --t-fast, both ways */
```

- The fill goes one step darker on press (`--accent-press` for the primary).
- Hover changes fill or border only. Nothing lifts on hover.
- Reduced motion drops the transform and keeps the fill change.

## 11. Motion you barely notice

- Three durations: `--t-fast` for color and press, `--t-base` for fades and reveals, `--t-slow` for panels and sheets.
- One curve: `--ease`.
- Interface elements move at most 8px.
- The set pieces keep their choreography and their own durations: the spiral (orbit, fly-in, fling, detail dialog), the binder (hinge, fan) and the scanner viewfinder sweep. The spiral and binder use `--ease`.
- The web app's loading skeleton shimmer runs a 1.2s loop. It is a progress signal, not a transition, and it stops under reduced motion.
- Everything honors `prefers-reduced-motion` and the Motion chip.

## 12. The share image

- `og-share.png`, 1200 x 630, rendered from `brand/og-render.html`.
- Abyss, left-aligned on an 80px edge. Icon small at top. "Every card logged." in warm white, "Every dollar tracked." in gold. Product name and domain below.
- No card art, no spiral render (ruling D12 in the Spiral doc). No teal words.
- The filename never changes, so every page picks up a new render.

Regenerate:

```bash
google-chrome --headless --disable-gpu --hide-scrollbars \
  --window-size=1200,630 --force-device-scale-factor=1 \
  --screenshot=og-share.png file://$PWD/brand/og-render.html
```

## Grep gates

A change passes only if these find nothing outside the named exceptions:

- `DM Mono`
- `--os-blue`, `--link`, `--indigo`
- `--vermilion` or `#D9381E` outside loss rules
- A `border-radius` literal that is not a token, `50%`, or a named physical object
- A transition or animation duration that is not a token, outside the spiral, binder and viewfinder set pieces and the loading shimmer

_Locked 29 Dec 2026._

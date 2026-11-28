# StayKhoj — DESIGN.md (Web Adaptation of "Creative Mode")

> Visual source of truth for the StayKhoj web app. Adapted from the "Creative Mode" neo-brutalist slide system. We keep its **palette, typefaces, thick ink borders, hard offset shadows and flat color-blocking**. Everything slide-specific (1920×1080 canvas, topbar/meta chrome, stamp, step arrows, CJK section) is removed. Web-only things the original lacked (responsive scale, forms, states, map, accessibility) are defined here.
>
> Agents: use only the tokens and rules in this file. Do not invent colors, fonts, radii, shadows or component styles. If something is missing, use the closest rule here and flag it in your report.

---

## 1. Character

Flat, loud, honest. Warm cream paper, near-black ink lines, four saturated accents that sit side by side without blending. Depth comes only from **hard offset shadows** and color contrast, never blur, gradients or glow. Structure is square. The only round things are small pills and dots.

The product is about **trust and money** (finding a place to live), so the loudness is controlled: cream does most of the work, **green is the primary action color**, and accents are used for meaning (status, emphasis), not decoration.

**Never:** gradients, blurred shadows, glassmorphism, rounded cards, emoji as icons, stock illustrations, a fifth accent color, pure white backgrounds, purple.

---

## 2. Colors

| Token | Hex | Role |
|---|---|---|
| `cream` | `#EFE9D9` | Page background, cards, inputs |
| `cream-2` | `#E4DCC4` | Recessed surfaces: table body, skeletons, disabled fields, sidebars |
| `ink` | `#0F0F0F` | All borders, primary text, hard shadows |
| `ink-2` | `#2A2A2A` | Secondary text |
| `green` | `#1F8A4C` | Fills for large areas, decorative blocks, map highlight |
| `green-dark` | `#136636` | **Primary button fill**, "active" badge fill (cream text passes here) |
| `pink` | `#F06CA8` | Highlight fills, "new" badge, selected-marker accent |
| `pink-dark` | `#D14E8B` | Pressed/hover state of pink fills |
| `orange` | `#E85A1F` | Destructive actions, errors, "rejected" fill, emphasis shadow |
| `yellow` | `#F5C518` | Warnings, "pending" fill, focus accent, highlights |

### Allowed text/background pairs (contrast measured)
| Text on background | Ratio | Use |
|---|---|---|
| ink on cream | 15.8 | everything |
| ink-2 on cream | 11.8 | secondary text |
| cream on green-dark | 5.8 | primary button, active badge |
| ink on pink | 6.8 | OK |
| ink on orange | 5.4 | OK |
| ink on yellow | 11.8 | OK |
| ink on green | 4.4 | **large/bold text only** |
| cream on green | 3.6 | **large text (≥24px, or 18.7px bold) only** |

**Forbidden:** cream text on orange (2.9). Orange, pink or green **as text color on cream** (2.3–3.6): use them only as fills or borders, never as small text. Never place a light accent text on another accent fill.

### Usage limits
- At most **two accents per screen section**, three on a full page. Never all four together.
- Page background is always `cream`. A full-bleed `green` block is allowed once per page (e.g. a single call-to-action band).

---

## 3. Typography

Fonts (load from Google Fonts with `display=swap`; no others):
- **Archivo Black** — display headings, big numbers (rent), table headers. Weight 400 only. Always uppercase.
- **Space Grotesk** — body, form text, card titles, buttons' secondary text. Weights 400, 500, 700.
- **JetBrains Mono** — labels, metadata, badges, kickers, distances, ratings, axis/pagination text. Weights 400, 500.

| Token | Font | Size (mobile → desktop) | Line height | Notes |
|---|---|---|---|---|
| `display-xl` | Archivo Black | `clamp(2.5rem, 7vw, 5rem)` | 1.0 | Home hero only |
| `display-lg` | Archivo Black | `clamp(2rem, 5vw, 3.25rem)` | 1.0 | Page titles (h1) |
| `display-md` | Archivo Black | `clamp(1.5rem, 3.5vw, 2.25rem)` | 1.05 | Section titles (h2) |
| `display-sm` | Archivo Black | 1.25rem | 1.1 | Panel titles (h3), table heads |
| `stat` | Archivo Black | `clamp(1.75rem, 4vw, 2.5rem)` | 1.0 | Rent, admin counts |
| `body-lg` | Space Grotesk 400 | 1.125rem | 1.5 | Lede text |
| `body` | Space Grotesk 400 | 1rem (**min 16px**) | 1.5 | Default text, inputs |
| `body-strong` | Space Grotesk 700 | 1rem | 1.4 | Listing/card titles |
| `label` | JetBrains Mono 500 | 0.8125rem (13px) | 1.2 | uppercase, tracking `0.08em` |
| `kicker` | JetBrains Mono 500 | 0.75rem (12px) | 1.2 | uppercase, tracking `0.14em`, ink bg + cream text block |

Rules:
- Uppercase applies **only** to Archivo Black headings and mono labels. **Never** uppercase body text, card titles, addresses, names, descriptions, reviews or any user-written content.
- No letter-spacing on Archivo Black or Space Grotesk (the only exception is the original −0.01em on huge display text, which we drop at small sizes).
- Line-height for display is 1.0 (the slide version's 0.92 collides when headings wrap on narrow screens).
- Body text is left-aligned, never centered. Max line length ~70 characters.
- Numbers (rent, deposit, counts) use `stat` or `display-sm`. Currency format is "Rs. 5,500" with `en-IN` grouping.
- Truncate long titles with an ellipsis after two lines on cards; never shrink text to fit.

---

## 4. Shape, borders, shadows, spacing

### Radius
`0` for everything structural (cards, inputs, buttons, tables, modals, images, map). `999px` **only** for pill chips/badges and the filter-chip toggles. `50%` for dots and avatar circles. No other values.

### Borders (solid ink)
| Use | Width |
|---|---|
| Cards, inputs, buttons, tables outer, map, modals | **3px** |
| Featured/hero blocks, modals | 4px |
| Table inner row/column lines, chips, badges, dividers | 2px |

### Hard offset shadows (no blur, ever)
| Token | Value | Use |
|---|---|---|
| `shadow-sm` | `3px 3px 0 #0F0F0F` | Buttons, inputs on focus, chips, mobile cards |
| `shadow-md` | `5px 5px 0 #0F0F0F` | Cards, panels, map (desktop) |
| `shadow-lg` | `8px 8px 0 #0F0F0F` | Modals, featured block |
| `shadow-accent` | `5px 5px 0 <accent>, 5px 5px 0 3px #0F0F0F` | One featured element per page (colored offset with ink outline, as in the original) |

Only these sizes. Grid cells in dense tables and lists don't get individual shadows.

### Spacing
4px base scale: 4, 8, 12, 16, 24, 32, 48, 64, 96. Card padding 16 (mobile) / 24 (desktop). Gap between cards 16 / 24.

### Layout
- Max content width **1200px**, centered. Side gutters 16px (<640), 24px (≥640), 32px (≥1024).
- Breakpoints (Tailwind defaults): `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Mobile-first.
- Search results: mobile = single column with a **List | Map** toggle; ≥1024 = filters | cards | map.
- Owner/admin dashboards: sidebar (cream-2, 3px right border) ≥1024; top tab bar below.

---

## 5. Motion and states

- Keep motion minimal and mechanical: **120ms linear** transforms only. No bounces, no fades longer than 150ms.
- **Hover** (pointer devices only): cards and buttons translate `(-2px, -2px)` and shadow grows one step (sm→md, md→lg).
- **Active/pressed:** translate `(+2px, +2px)` and shadow shrinks to `0`/sm.
- **Focus-visible (all interactive elements):** `outline: 3px solid #0F0F0F; outline-offset: 3px;` plus a `yellow` `3px 3px 0` shadow on inputs/buttons. Never remove focus indicators.
- **Disabled:** `cream-2` fill, ink-2 text, border `ink-2`, no shadow, `cursor: not-allowed`.
- **Loading skeletons:** `cream-2` blocks with a 2px ink border and a simple opacity pulse (no shimmer gradient).
- Respect `prefers-reduced-motion`: disable transforms and pulses.
- Touch targets ≥ **44×44px**.

---

## 6. Components

### Buttons
Square, 3px ink border, `shadow-sm`, padding 12×20, label in Archivo Black uppercase 0.875rem (or Space Grotesk 700 for long labels).
| Variant | Fill | Text | Use |
|---|---|---|---|
| Primary | `green-dark` | cream | Search, Submit for approval, Login, Send inquiry |
| Secondary | `cream` | ink | Cancel, Back |
| Accent | `yellow` | ink | Shortlist, Compare |
| Danger | `orange` | ink | Delete, Reject, Deactivate (always behind a confirm dialog) |
Icon-only buttons need an accessible label and a 44px hit area.

### Inputs (text, number, select, textarea)
Fill `cream`, 3px ink border, square, 16px text, label above in `label` style. Focus per §5. **Error:** border stays ink, add a 3px `orange` left stripe, and a message block under the field: mono `ERROR` kicker on orange + ink message text. Never rely on color alone. Helper text in ink-2. Selects use a native element styled to match.

### Filter chips (amenities etc.)
Pill, 2px ink border, mono label. Off: `cream` + ink text. On: `ink` fill + cream text + a check glyph.

### Listing card
`cream`, 3px ink border, `shadow-md`, square. Top: image (aspect 4:3, 3px ink bottom border, `object-cover`; placeholder = `cream-2` block with a mono "NO PHOTO" label). Body: title (`body-strong`, 2 lines max), address (`body`, ink-2, 1 line), rent (`stat`) with "/ month" in `label`, a row of mono labels: distance ("0.8 KM AWAY"), rating ("4.3 ★ · 12"), then sharing/gender/food as small pills. Actions at the bottom: Shortlist (accent), Compare (secondary). **Selected-on-map / hover-linked:** shadow becomes `5px 5px 0 pink, 5px 5px 0 3px ink`.

### Status badges (pill, 2px ink border, mono label, uppercase)
| Status | Fill | Text |
|---|---|---|
| Listing `active` | `green-dark` | cream |
| Listing `pending` | `yellow` | ink |
| Listing `rejected` | `orange` | ink |
| Inquiry `new` | `pink` | ink |
| Inquiry `contacted` | `yellow` | ink |
| Inquiry `closed` | `cream-2` | ink |
| User inactive | `orange` | ink |
"Admin-verified" label (shown only on active listings): rotated **−4deg** yellow badge, 3px ink border, Archivo Black 0.875rem uppercase. Use at most once per page, on listing details. No other rotation angles anywhere.

### Rejection reason block
`orange` fill, 3px ink border, ink text; mono `REJECTED` kicker; reason text in `body`.

### Map (Leaflet)
- Map container: 3px ink border, `shadow-md`, square. Minimum height 320px on mobile.
- Markers: custom square 28px, 3px ink border, `pink` fill, `shadow-sm`. Selected marker: `yellow`. Searched-point marker: `ink` fill with a cream dot (visually distinct).
- Popup: restyle Leaflet's default to `cream`, 3px ink border, square corners, no soft shadow; content: title (`body-strong`), rent (`stat`-small), distance label, "View" link.
- **OpenStreetMap attribution must remain visible**: style it small mono on `cream` with ink text; never hide or remove it.
- Zoom controls restyled square with 3px ink borders.

### Tables (admin lists)
Outer 3px ink border, body `cream-2`, inner lines 2px ink, header row `ink` fill + cream Archivo Black 0.875rem uppercase. No zebra. On mobile, convert rows to stacked cards.

### Modals / dialogs
Centered, `cream`, 4px ink border, `shadow-lg`, backdrop `rgba(15,15,15,0.6)` (no blur). Confirm dialogs: title (`display-sm`), plain-language body, Danger + Secondary buttons. Focus trapped, Esc closes.

### Toasts / inline messages
Bordered block (3px ink, `shadow-sm`): success = `green-dark` + cream text; warning = `yellow` + ink; error = `orange` + ink; info = `cream` + ink. Include a mono kicker (`DONE`, `HEADS UP`, `ERROR`).

### Header / navigation
`cream`, bottom 3px ink border. Logo wordmark "StayKhoj" in Archivo Black. Nav links: mono labels. Active link: 3px ink underline (not color). Mobile: a menu button opening a full-width panel with the same links stacked. Role-specific links per `FRONTEND.md`.

### Compare table
Same as Tables, with listing names in the header cells and a sticky first column of mono labels. Best value per row (lowest rent, nearest distance, highest rating) gets a `yellow` cell fill + ink text.

### Photo gallery / uploader
Gallery: large image with 3px border, thumbnails below as 2px-bordered squares; selected thumbnail has `shadow-sm`. Uploader: dashed 3px ink drop-zone on `cream-2`, thumbnails with a square "×" remove button, a progress bar (3px ink border, `green-dark` fill), and an inline error block on failure.

### Star rating
Filled/empty stars drawn as inline SVG: filled = ink, empty = outlined 2px ink. Always show the number next to them (e.g. "4.3 ★ · 12").

### Empty / error / loading states
Mono kicker + `display-sm` headline + one specific helpful sentence + a primary action. Examples of tone:
- "NO RESULTS — Nothing within 3 km. Try 5 km or fewer filters."
- "LOCATION BLOCKED — Allow location in your browser, or type a place name instead."
- "COULDN'T FIND THAT PLACE — Check the spelling or drop a pin on the map."

### Icons
No emoji and **no new icon library** without approval. Use a small set of hand-written inline SVG icons with 2.5px strokes and square caps/joins (search, pin, heart, close, check, arrow, menu, filter, star). One style only.

---

## 7. Microcopy tone
Blunt, specific, short. Say what happened and what to do next. No exclamation marks, no "Oops!", no jokes in errors. Labels and buttons are verbs ("Send inquiry", "Submit for approval"). Use "PG" and "stay" the way the product docs do. Never claim anything the product doesn't guarantee (no "verified stay", no travel times).

---

## 8. Accessibility (required)
- Text contrast ≥ 4.5:1 (large text ≥ 3:1) using only the pairs in §2.
- Full keyboard operation; visible focus (§5); logical tab order; labels tied to inputs; error messages linked via `aria-describedby`.
- Map content must have a list equivalent (the cards); markers are not the only way to reach a listing.
- Meaning never conveyed by color alone (badges carry text; errors carry a kicker).
- Images have alt text (listing title + index); decorative shapes are `aria-hidden`.
- Respect `prefers-reduced-motion`. Don't rely on hover.

---

## 9. Do / Don't

**Do**
- 3px ink borders on every structural element; hard shadows from the table in §4 only.
- Keep cream as the base; use accents as flat fills for meaning.
- Keep uppercase to display headings and mono labels.
- Give every list, search and form a loading, empty and error state in this style.

**Don't**
- Don't round cards, inputs or buttons. Don't use gradients, blur, glow or soft shadows.
- Don't set body text, user content, or listing titles in uppercase.
- Don't use cream text on orange, or accent-colored small text on cream.
- Don't use all four accents together, add a fifth color, or use pure white backgrounds.
- Don't use emoji, stock illustrations, or purple/blue-gradient hero sections.
- Don't center-align body text.
- Don't use rotation except the single −4deg "Admin-verified" badge.

---

## 10. Tailwind v4 token block (for `index.css`)

```css
@import "tailwindcss";

@theme {
  --color-cream: #EFE9D9;
  --color-cream-2: #E4DCC4;
  --color-ink: #0F0F0F;
  --color-ink-2: #2A2A2A;
  --color-green: #1F8A4C;
  --color-green-dark: #136636;
  --color-pink: #F06CA8;
  --color-pink-dark: #D14E8B;
  --color-orange: #E85A1F;
  --color-yellow: #F5C518;

  --font-display: "Archivo Black", sans-serif;
  --font-body: "Space Grotesk", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  --shadow-sm: 3px 3px 0 #0F0F0F;
  --shadow-md: 5px 5px 0 #0F0F0F;
  --shadow-lg: 8px 8px 0 #0F0F0F;

  --radius-pill: 999px;
}
```
Border widths (2/3/4px) and the type scale in §3 are applied via utility classes or component styles; don't hard-code hex values or px sizes in components.

Fonts: `https://fonts.googleapis.com/css2?family=Archivo+Black&family=Space+Grotesk:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap`

---

## 11. Known gaps (decide before building more)
- No dark mode (not in scope for V1).
- Logo/wordmark is plain text in Archivo Black until a real logo exists.
- Real listing photography will carry the color on cards; the palette is intentionally quiet there.
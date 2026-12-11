---
name: Gurbani Khoj
description: A calm, frosted-glass Gurbani search and reader for the phone, in Gurmukhi and Hindi.
colors:
  sand: "#EEE7DF"
  sand-element: "#F7F3EE"
  ink-text: "#1E1B18"
  ink-muted: "#645B54"
  kesri: "#DE6F28"
  kesri-deep: "#B9541A"
  kesri-text: "#A84B14"
  kesri-glow: "#F08A3C"
  kesri-wash: "rgba(222, 111, 40, 0.13)"
  glass: "rgba(255, 255, 255, 0.42)"
  glass-edge: "rgba(255, 255, 255, 0.75)"
  glass-strong: "rgba(247, 243, 238, 0.86)"
  glass-selected: "rgba(255, 255, 255, 0.88)"
  hairline: "rgba(30, 27, 24, 0.10)"
  gurbani: "#2A2420"
  hindi-indigo: "#3F5F8A"
  punjabi-olive: "#5D6B3A"
  translation-english: "#6B4426"
  vishraam-short: "#2F7A55"
  vishraam-long: "#D0652A"
  danger: "#B3261E"
  night: "#15110E"
  night-element: "#221C18"
  night-text: "#F3EDE6"
  night-kesri: "#F0974B"
  night-on-selected: "#F6A866"
typography:
  logo:
    fontFamily: "Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "46px"
    fontWeight: 300
    lineHeight: "54px"
    letterSpacing: "-1.4px"
  title:
    fontFamily: "Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 300
    lineHeight: "32px"
    letterSpacing: "-0.4px"
  body:
    fontFamily: "Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "23px"
  label:
    fontFamily: "Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "18px"
    letterSpacing: "0.2px"
  caption:
    fontFamily: "Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  gurmukhi:
    fontFamily: "Noto Sans Gurmukhi"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: "30px"
  devanagari:
    fontFamily: "Noto Sans Devanagari"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: "30px"
rounded:
  small: "10px"
  medium: "16px"
  large: "24px"
  pill: "999px"
spacing:
  half: "2px"
  one: "4px"
  two: "8px"
  three: "16px"
  four: "24px"
  five: "32px"
  six: "64px"
components:
  card:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.large}"
    padding: "20px"
  chip:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.pill}"
    padding: "7px 16px"
  chip-selected:
    backgroundColor: "{colors.glass-selected}"
    textColor: "{colors.kesri-deep}"
    rounded: "{rounded.pill}"
    padding: "7px 16px"
  button-primary:
    backgroundColor: "{colors.glass-selected}"
    textColor: "{colors.kesri-deep}"
    rounded: "{rounded.pill}"
    padding: "11px 24px"
  button-quiet:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.pill}"
    padding: "11px 24px"
  button-small:
    rounded: "{rounded.pill}"
    padding: "6px 16px"
  segmented:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.pill}"
    padding: "4px"
  segment-selected:
    backgroundColor: "{colors.glass-selected}"
    textColor: "{colors.kesri-deep}"
    rounded: "{rounded.pill}"
    padding: "9px 0"
  search-input:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.gurbani}"
    rounded: "{rounded.pill}"
    padding: "8px 40px 8px 24px"
    height: "52px"
  icon-button:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.pill}"
    size: "44px"
  keyboard-key:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.gurbani}"
    rounded: "{rounded.small}"
    height: "44px"
  tab-bar:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.pill}"
    padding: "5px"
---

# Design System: Gurbani Khoj

## Overview

**Creative North Star: "Light through glass"**

Gurbani Khoj should feel like morning light coming through a frosted gurdwara window onto warm sand.
Every surface is a pane of frosted glass resting on a soft sand ground. One quiet kesri glow sits behind
the page, in the top-right and bottom-left corners. Nothing on screen competes with the Gurbani itself:
the shabad text is the darkest, clearest thing on the page, and the chrome around it stays pale and
translucent.

The mood is calm, warm and devotional. It is used in a gurdwara, during kirtan or path, in one hand,
often in low light. So it stays still and soft, reads clearly at arm's length, and gives the user one
obvious next action. Kesri is a light, not a paint: it shows up as a glow, as the text on a selected
item, and as a thin edge. It never appears as a block of colour.

The design rejects loud saffron banners and religious clip-art. It rejects near-black solid pill
buttons, busy gradients and neon. It also rejects the crowded tiles, badges and promos of typical
Gurbani apps.

**Key Characteristics:**
- Warm sand ground (#EEE7DF) with a faint kesri glow, never a flat white page.
- Frosted, translucent panels with a hairline light edge. On the web they also blur what is behind them.
- Selection is shown as brighter, clearer glass with kesri text, never as a dark or solid fill.
- Gurbani text in Noto Sans Gurmukhi or Noto Sans Devanagari. The interface itself is in light-weight
  Spline Sans.
- Pills and generous radii everywhere, and spring motion only where it shows where something went.

## Colors

A warm, low-contrast palette of sand and glass, with kesri used only as light and as the colour of
selected text.

### Primary
- **Kesri** (#DE6F28): the accent for marks that are not text: the focus rim, switch tracks, the
  saved-favourite edge, the searched-line edge, the match underline and the filter dot. It is also the
  glow colour family. Use it sparingly, on one thing per view.
- **Kesri Text** (#A84B14): kesri for words: the "Khoj" half of the logo, the shabad header line and
  group labels. It is dark enough for small text (4.5:1 on sand).
- **Deep Kesri** (#B9541A): text and icons on selected glass (chips, segments, primary buttons, pressed
  keys). This is how the frosted themes say "this one is on".
- **Kesri Glow** (#F08A3C): only in the page backdrop's two radial glows, at 40% and 22% alpha, fading
  to nothing.
- **Kesri Wash** (rgba(222, 111, 40, 0.13)): a tinted fill for a saved state, such as the favourite
  heart button.

### Neutral
- **Sand** (#EEE7DF): the page ground in Frosted Light.
- **Sand Element** (#F7F3EE): solid raised fill where glass cannot be used.
- **Ink Text** (#1E1B18): interface text.
- **Ink Muted** (#645B54): secondary text, captions, source/ang metadata and unselected segment labels.
- **Glass** (rgba(255, 255, 255, 0.42)): every resting panel, chip, input and bar.
- **Glass Edge** (rgba(255, 255, 255, 0.75)): the 1px border on all glass, which acts as a lit rim.
- **Glass Strong** (rgba(247, 243, 238, 0.86)): sheets, and keys that sit over text.
- **Glass Selected** (rgba(255, 255, 255, 0.88)): selected and pressed surfaces.
- **Hairline** (rgba(30, 27, 24, 0.10)): row dividers.

### Script and reading colours
These are fixed by the theme, never chosen by the user, so the three scripts always look different.
- **Gurbani** (#2A2420): Gurmukhi lines. Warm near-black, the strongest text on screen.
- **Hindi Indigo** (#3F5F8A): Devanagari Gurbani and the Hindi translation.
- **Translation English** (#6B4426): the English translation, in warm umber.
- **Punjabi Olive** (#5D6B3A): the Punjabi translation.
- **Vishraam Short / Long** (#2F7A55 / #D0652A): pause marks inside the line.
- **Danger** (#B3261E): destructive confirmations and errors only.

### Night (Frosted Dark)
The night palette mirrors the day palette: Night ground (#15110E), Night Element (#221C18), Night Text
(#F3EDE6), Night Kesri (#F0974B) and text on selected glass (#F6A866). At night Gurmukhi is cream
(#F6EBDD), Hindi is sky blue (#8FD3FF) and English is sand gold (#E6C49A). Glass becomes white at 6–18%
alpha. Classic and Dark keep Gurbani Searcher's original solid colours, for readers who want them.

### Named Rules
**The Kesri Is Light Rule.** Kesri appears as glow, selected text, or a 1px edge. Never fill a button,
banner or header with solid kesri.

**The Three Scripts Rule.** Gurmukhi, Devanagari and English always have different, fixed colours
(Gurbani, Hindi Indigo, Translation English). There is no colour picker; a test checks every theme keeps
them apart and readable.

## Typography

**Interface font:** Spline Sans (fallbacks Inter, then system-ui), used light. Headings are weight 300
with slightly tight tracking, so the interface whispers.
**Gurbani fonts:** Noto Sans Gurmukhi (400, and 700 for emphasis) and Noto Sans Devanagari (400). They
are chosen to read cleanly, not to decorate.

### Hierarchy
- **Logo** (300, 46/54, -1.4px): the "Gurbani Khoj" heading on Home only. "Khoj" is in Kesri.
- **Title** (300, 26/32, -0.4px): screen titles.
- **Body** (400, 16/23): interface text and settings rows.
- **Label** (500, 13/18, +0.2px): section titles, chip, segment and button labels (14–15px for
  buttons).
- **Caption** (400, 13/18): source, ang and raag metadata, and timestamps.
- **Gurmukhi / Devanagari** (400, 19/30 at default size): Gurbani lines. The user sets the reading
  size in the reader.

**The Gurbani Leads Rule.** Gurbani lines are always larger, darker and taller in line-height than the
interface text around them.

## Layout

Phone-first and single column. Content is capped at 800px and centred, so on desktop it reads like a
phone held in the middle of the screen. The spacing scale is 2, 4, 8, 16, 24, 32 and 64px. Screens use
16px side margins. Cards use 20px padding, section titles have 24px above and 8px below, and scroll
views end with 64px of padding so the floating tab bar never covers the last row.

Lists are dense on purpose: Recently opened shows single-line rows (12px vertical padding, hairline
dividers) inside one glass card, so a long history fits on one screen. The built-in keyboard uses
full-cell touch targets. Each key's Pressable fills its whole cell, with a 3px gap inside, and the
visible key is 44px tall, so a tap between two keys still lands on one.

## Elevation & Depth

Depth comes from translucency and light, not heavy shadows. Glass is layered over the sand-and-glow
ground. Large surfaces (bars, sheets, cards) also blur what is behind them
(`blur(20px) saturate(160%)`). Small, repeated items (keys, chips, list rows) do not blur, which keeps
the page smooth on a phone.

**Shadow Vocabulary**
- **Soft lift** (`0 12px 32px rgba(40, 24, 10, 0.08)`): cards. Barely there and warm brown, never grey.
- **Selected glass** (`inset 0 1px 1px rgba(255, 255, 255, 0.9), 0 4px 14px rgba(60, 35, 15, 0.14)`):
  selected chips, segments, primary buttons and pressed keys. A lit top rim plus a small drop.
- **Tab bubble** (`inset 0 1px 1px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(120, 80, 40, 0.10), 0 6px 18px rgba(60, 35, 15, 0.16)`,
  `blur(6px) saturate(180%) brightness(1.08)`): the liquid-glass bubble behind the current tab.

**The Blur Few Rule.** Only blur large, few surfaces. Never blur each key, tile or row.

## Shapes

The shapes are soft and rounded. Every control is a pill (999px): chips, segments, buttons, the search
input, icon buttons and the tab bar. Cards and lists use a large 24px radius (20px for the history
list), panels use 16px, and keys and small inner pieces use 10px (8px for the visible key cap). Every
glass surface carries a 1px light border. There are no sharp corners and no heavy outlines.

## Components

### Buttons
Quiet, pill-shaped and made of glass.
- **Primary:** Glass Selected fill, Deep Kesri label (15px / 500), 11px × 24px padding, with the
  selected-glass shadow.
- **Quiet:** resting Glass fill, Ink Text label.
- **Small** (`isSmall`): 6px × 16px padding and a 13px label. Use it for secondary actions such as
  Backup, Restore and Purge history.
- **Pressed:** opacity 0.8. There is no colour change.

### Icon buttons
44×44 round glass, such as the search filter button and the shabad header's Share, Add and Favourite
buttons (42×42). They show line icons from `TileIcon` and `ActionIcon`. When open or selected they use
selected glass. A saved favourite gets a Kesri Wash fill, a kesri edge and a filled kesri heart. Every
icon button has an `accessibilityLabel`.

### Chips and Segmented control
- **Chip:** a pill with 7px × 16px padding and a 14px / 500 label. Resting: Glass with Ink Text.
  Selected: selected glass with Deep Kesri text. Pressed: opacity 0.75.
- **Segmented:** a Glass pill track with 4px padding. The selected segment is selected glass with Deep
  Kesri text; unselected labels are Ink Muted.

### Cards and lists
- **Card:** Glass with blur, a 24px radius, 20px padding and the soft lift shadow.
- **List row:** transparent, 12px × 16px padding and a hairline divider. When pressed it fills with
  backgroundSelected.
- **History list:** a single glass card of one-line rows, with the source on the right. The script
  follows the reading setting: Hindi shows Devanagari, while Gurmukhi or both shows Gurmukhi.

### Search input
A 52px-tall glass pill with 24px side padding and a 44px clear button inside its right end, beside a
keyboard toggle (keyboard icon over "ABC"). A 52px round filter button sits beside the mode Segmented
control (First letters / Words / Ang); a kesri dot on it means the scope differs from SGGS, starts with.
It opens a glass panel with labelled, wrapping rows: **Match** and **Granths**, then links to raag/bani
browsing and to the settings sheet. The scope is always written on the results line
("1 result · SGGS · starts with"), and "No matches" offers buttons to widen it.

### Search results and the searched line
Result cards underline the words the search matched with a 2px kesri line (an edge, not a colour
change). In the shabad, the line that was searched sits in a soft Kesri Wash card with a 1px kesri
border all round and a 16px radius, scrolled into view with the line before it for context.

### Navigation (liquid-glass tab bar)
A floating glass pill bar with 5px padding, 16px side margins and 44px-tall tabs. It steps aside while
the built-in Gurbani keyboard is open, so the keyboard owns the bottom of the screen. A bright glass bubble sits behind the
current tab. When the tab changes, the bubble slides on a spring (damping 16, stiffness 170, mass 0.9)
and stretches to scaleX 1.22 over 140ms before springing back (damping 9, stiffness 180), like a drop
of water.

### Signature component: the Gurbani keyboard
A Gurmukhi/Hindi keyboard that follows the classic Gurbani font layout. Keys are 44px tall with an
8px-radius cap on Glass Strong. A pressed or shifted key turns to selected glass. Shift, delete, hide
and search are line icons; layer keys are labelled in the keyboard's own script (੧੨੩ / १२३), and vowel
signs sit on a dotted circle (◌ੁ). Ang search gets a large 3-column number pad. Keys fire on release
(`onPress`). Delete repeats every 70ms after a 420ms long press. The wide keys (shift, delete) are 1.5×
and space is 3.5×. On the web it sets `touch-action: manipulation`, disables text selection and makes
the tap highlight transparent, so fast typing never zooms or selects.

## Do's and Don'ts

### Do:
- **Do** set every page on the sand-and-glow backdrop (`backdrop(theme)`), never a flat colour, in the
  frosted themes.
- **Do** show selection with `selectedGlass(theme)` and `theme.onInk` text (#B9541A in light, #F6A866
  in dark).
- **Do** keep Gurmukhi (#2A2420), Hindi (#3F5F8A) and English (#6B4426) in their fixed colours, and let
  the reading settings decide the script everywhere Gurbani appears, including history.
- **Do** use Kesri Text (#A84B14) for any kesri words; plain Kesri is for marks, edges and glow.
- **Do** treat Gurmukhi/Hindi as one app language: switching the keyboard switches Gurbani, bani and raag
  names, Kosh and Help text, and Punjabi translations to their Hindi versions (and back).
- **Do** mark search results already in Favorites with the circled saved-heart badge (kesri wash, kesri rim)
- Do let readers choose how reading lines sit: left, centre (the default, like a gutka) or right, from three word-processor-style icon buttons in Aa. Gurbani, transliteration and translations all follow it; gutka headings stay centred and lists and search results stay left.
  beside the source line, the same badge as on the shabad page.
- **Do** make touch targets at least 44px, and let a key's or row's Pressable fill its whole cell.
- **Do** keep blur on bars, sheets and cards only.
- **Do** use pills (999px) for every control, and 24px corners for cards.

### Don't:
- **Don't** use solid saffron or kesri banners, headers or full-width buttons, or religious clip-art.
- **Don't** bring back dark solid pill buttons (#1E1B18 fills) for selection or primary actions in the
  frosted themes.
- **Don't** add busy gradients, neon or glowing text. The only gradient is the backdrop's soft glow.
- **Don't** add badges, promos, ad slots or crowded tile grids.
- **Don't** put text-label buttons (like "Open" or "Notes") where tapping the item itself is enough.
- **Don't** blur each key, chip or list row.
- **Don't** add a colour picker for Gurbani text or use a one-sided bar to mark a line; use the full
  kesri edge.
- **Don't** use Unicode glyphs (⌫ ⌕ ⇧) as icons; draw them with `ActionIcon`.

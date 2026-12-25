---
name: Tennis Phone
description: TV tennis game with the phone as racket — club scoreboard and paper ticket interface
colors:
  ink-900: "#0b1618"
  ink-800: "#132428"
  ink-700: "#1d3438"
  paper: "#f3eedd"
  ball: "#d9e353"
  slice: "#5cc8e8"
  clay: "#c95a32"
  clay-deep: "#a2401d"
  blue-point: "#2f6fc4"
  muted: "#a9bab5"
  ink-text: "#0d1a19"
typography:
  display:
    fontFamily: "Anybody, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(32px, 4vw, 56px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Anybody, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(19px, 1.9vw, 27px)"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Anybody, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.5vw, 22px)"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Anybody, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(14px, 1.1vw, 18px)"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "32px"
components:
  scoreboard-card:
    backgroundColor: "{colors.ink-800}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
  scoreboard-points:
    backgroundColor: "{colors.ball}"
    textColor: "{colors.ink-text}"
  menu-row:
    backgroundColor: "{colors.ink-700}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
  menu-row-selected:
    backgroundColor: "{colors.ball}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.md}"
  pairing-panel:
    backgroundColor: "{colors.ink-800}"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
  button-primary:
    backgroundColor: "{colors.ball}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.md}"
    height: "56px"
  button-secondary:
    backgroundColor: "{colors.ink-700}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    height: "48px"
---

# Design System: Tennis Phone

## Overview
**Creative North Star: "Il segnapunti del circolo"**
The TV interface looks like the objects around a real court: a dark enamel scoreboard that flips cards for points and sets, and a paper ticket that carries the QR code to the phone. It refuses the glossy broadcast template (orange gradients, glass blur, glowing dots, fake tournament captions) and the dark-neon AI look. The 3D court is the show; the interface is equipment.

**Key Characteristics:**
- Ink panels (`#132428` on `#0b1618`), paper text, one tennis-ball accent for what is active or live.
- Flat fills only: no gradients, no blur, no colored glow. One soft neutral shadow per raised surface.
- One family everywhere (Anybody, OFL): wide and heavy for titles and names, normal width for labels and body.
- Selected = ball-yellow fill with ink text; the same language on TV rows, buttons and phone keys.

## Colors
Dark, green-tinted ink neutrals with paper, one ball accent and a clay accent for live/replay markers.
### Primary
- **Ball** (#d9e353): selection, points column, serving row name and dot, primary buttons, brand title.
- **Clay-deep** (#a2401d): replay-on button and "reconnecting" chip (paper text).
### Neutral
- **Ink 900** (#0b1618): page ground, control trays, menu backdrop tint.
- **Ink 800** (#132428): scoreboard card, menu card, pairing panel, phone gesture area.
- **Ink 700** (#1d3438): menu rows, secondary buttons, phone pad keys, serving name cell.
- **Ink 600** (#2b474b): power track, pressed keys.
- **Paper** (#f3eedd): text on ink, live set column.
- **Paper dim** (#dcd6c2): set columns not being played.
- **Muted** (#a9bab5): hints, help text, secondary phone text.
- **Ink text** (#0d1a19): text on ball, paper and clay surfaces.

**The One Accent Rule.** Ball yellow means "active" (selected row, points, server, primary action). If two things are yellow in the same view, one is wrong (exception: the Tempo tag and points column, both part of the scoreboard).

## Typography
**Display / Body / Label Fonts:** Anybody (variable 100–900, width 50–150%), fallback Segoe UI, system-ui.
### Hierarchy
- **Display** (800, `clamp(32px, 4vw, 56px)`, width 115%, line-height 1, tracking -0.01em): menu titles, scoreboard names (width 110%).
- **Title** (700, `clamp(19px, 1.9vw, 27px)`): menu rows, menu actions, phone buttons.
- **Body** (500, `clamp(17px, 1.5vw, 22px)`, line-height 1.4, max 62ch): menu subtitles; `text-wrap: pretty`.
- **Label** (500–600, `clamp(14px, 1.1vw, 18px)`): menu help, hints, pairing text, status chips.
- Numerals always `font-variant-numeric: tabular-nums` (clock, points, sets, speed, phone score).

## Layout
- TV HUD: scoreboard top-left with clock tag, server chip and serve bar below; speed chip top-right; pairing ticket at right centre; bottom bar with the view tray on the left and the keyboard hint on the right (wraps instead of overlapping; hidden while the TV menu is open).
- TV menu: card `min(860px, 94vw)` centred; on windows up to 1600px the menu keeps clear of the pairing ticket on the right (`padding-right: panel + 4vw`).
- Phone page: single column, 12px gaps, safe-area padding, gesture area flexes, 48–56px touch targets.

## Elevation & Depth
Two layers: the court (3D) and ink panels on top. Inner controls use tone steps (ink 700 on ink 800), not shadows.
- **Shadow Vocabulary:** `--shadow: 0 18px 48px rgba(0, 0, 0, 0.5)` for scoreboard card, pairing ticket, replay banner; `0 28px 70px rgba(0, 0, 0, 0.55)` for the menu card. Never combined with a border.

## Shapes
- Cards and panels: 16px (`--r-lg`) for menu card, pairing ticket, phone gesture area; 12px (`--r-md`) for scoreboard card, rows, buttons, trays, chips; 8px (`--r-sm`) for small keys and QR tile; pill (999px) only for the folded pairing pill and status chips.
- Icons: authored inline SVG chevrons, 24×24 viewBox, 2.6 stroke, round caps (menu arrows and phone pad).

## Components
- **Scoreboard:** ink-800 card; name cells ink-800 with paper text, serving row ink-700 with ball text and ball dot before the name; points column ball with ink text; set columns paper-dim with ink text, live column paper with a 3px clay top inset; clock tag ball with ink text attached above.
- **Menu row:** ink-700 band, paper text, 2px transparent border; selected row ball with ink text; disabled option at 50% opacity; chevron buttons transparent white-10% (ink 14% on the selected row); action rows centred, full-width button text.
- **Pairing ticket:** ink-800 panel with soft shadow; static status dot (muted / amber waiting / ball connected / clay unavailable); white QR tile; code in ball monospace; URL in muted monospace at 0.86em; folds to an ink pill after pairing, stays open with the QR during the phone pause.
- **Phone page:** flat ink-900 ground; gesture area ink-800 with display feedback (ball perfect, green good, amber weak, red bad, paper notice "Partita in pausa"); ball power bar; ball primary button, ink-700 secondary; five-key Menu TV pad (ink-700 keys, ball OK).

## Do's and Don'ts
### Do:
- **Do** keep the ball accent for the active/primary element only.
- **Do** use ink text (`#0d1a19`) on ball, paper and clay surfaces; paper text only on clay-deep and ink.
- **Do** keep all numerals tabular and all chevrons in the same 24×24 / 2.6 stroke SVG style.
- **Do** keep the pairing ticket clear of the menu card at every width (test 960, 1280, 1920).
### Don't:
- **Don't** add gradients, backdrop blur, colored glows, pulsing dots or side accent bars to panels.
- **Don't** use system fonts or unicode glyphs as icons; use Anybody and the authored SVG chevrons.
- **Don't** invent tournament or brand names in the HUD (the old "OPEN TENNIS TOURNAMENT" caption is removed).
- **Don't** show controls under an open menu: the bottom bar hides and the HUD becomes `inert`.

## HUD di trasmissione (dal video, 25/12)

Il video di riferimento (`docs/VIDEO-RIFERIMENTO.md`) fissa la placca della TV in partita. Tutto il resto del Design System resta valido: niente gradienti, niente blur, niente glow.

- **Placca punteggio** (`ink-800`, testo `paper`): due righe; pallino `ball` prima del nome di chi serve; tre colonne numeriche Set · Game · Punti; cella punti `blue-point` (#2f6fc4) con testo bianco (unica eccezione alla regola del solo giallo-palla, come nel video). Niente orologio, stamina o riga Servizio sulla TV.
- **Chip «Diretta TV»** (`ink-900` al 85%, pillola, etichetta `paper`, 14–16 px): in alto a destra, solo con la camera larga.
- **Scheda colpo** in basso a sinistra: quadrato numero 56×56 (`rounded.md`) `ball` con testo `ink-text` per il Posto 0 (vicino) e `paper` con testo `ink-text` per il Posto 1 (lontano); pannello `ink-900` all'82% (piatto, senza blur) con titolo (Title, `paper`) e sottotitolo (Label, `muted`).
- **Scheda statistiche** in basso a destra: pannello come sopra; km/h in Display, giri/min in Title, «NOME · tipo» in Label, cinque tacche 4×10 px (`rounded.sm`): piene `ball`, vuote `ink-600`.
- **Banner punto** in alto al centro: etichetta «Vincente» (`paper`) + pastiglia `blue-point` con testo `paper` «Punto NOME».
- **Scheda replay**: come la scheda colpo, sottotitolo «replay al rallentatore».
- **In partita** la barra comandi in basso, i suggerimenti e il riquadro QR sono nascosti (tasto `H` o `?comandi=1` per mostrarli; il QR resta in collegamento e in pausa telefono).

## Titoli e sovrimpressioni (dai video 2–3, fuori partita)

Nei trailer del riferimento (`docs/VIDEO-RIFERIMENTO.md` §8–§9) titoli e spiegazioni usano uno stile diverso dalla HUD in partita (che resta quella sopra). Per menu, nostri video e schermate di presentazione:

- **Parole grandi**: maiuscolo corsivo condensato (Anybody), bianco `paper` con ombra netta; seconda riga e parole chiave in `ball`. Una parola per schermata («FOOTWORK.», «SPEED.»).
- **Timbro**: parallelogramma `ball` con testo `ink-text` (es. «ALPHA», «CLUB»).
- **Colori dei tre servizi** (solo per spiegazioni e trailer): piatto `paper`, slice `slice` (#5cc8e8), kick `ball`.
- **Didascalie tecniche**: pannello `ink-900` piatto (82–90%), testo `paper`, numeri grandi, etichette in `muted`.
- **Transizione**: striscia diagonale `blue-point` + `ball` larga circa un terzo dello schermo, ~0,25–0,3 s.
- Nessun nome o logo di terzi: i nostri sono Tennis Phone, Fair Play, Club.

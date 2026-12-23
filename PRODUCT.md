# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

<!-- Inferred from the repository (README.md, AGENTS.md, docs/): two people in a living room, evening, TV connected to a PC by HDMI. One player (or two) stands a few metres from the screen, holding a phone as the racket. The phone page is used standing, in a bright room, glanced at between swings. -->

- At the TV: one or two players on a sofa or standing, 2–4 m from the screen, in a dim room.
- On the phone: the same players, holding the phone in one hand and swinging it.

## Product Purpose

<!-- Inferred from README.md: Wii-Sports-style browser tennis. The PC renders the match on the TV; a phone opened from a QR code is the racket. -->

Play a tennis match on the TV with a phone as the racket. The interface lets players start a match (players, difficulty, surface, quality), pair phones with a QR code, read score and calls from the sofa, and restart at the end of the match without touching the PC.

## Positioning

The phone's motion sensors become the racket; no console, no install, no account. The TV shows the match, the phone is the controller.

## Operating Context

- PC browser (Chrome, Edge, Firefox) on the TV; phone browser on the same network (Android and iOS).
- Italian only, plain words, no real tournament, athlete or brand names.
- Public PeerJS server for pairing (development); keyboard fallback on the PC.

## Capabilities and Constraints

- Screens: TV setup menu, end-of-match menu, automatic pause screen (phone lost), in-match HUD, phone pairing panel, phone controller page.
- Volume of text: short labels and one-line hints; everything on the TV must be readable at 3 m, with the 3D court moving behind it.
- No UI framework; vanilla DOM + CSS. TypeScript strict. Assets CC0, made by us, or open source (OFL fonts) logged in `assets/CREDITS.md`.

## Evidence on Hand

- 3D court, stadium and characters rendered by three.js (the visual centre of the screen).
- Real content: player names, score, serve clock, ball speed, court surface, QR code and room code.
- No testimonials, marketing copy or brand assets.

## Product Principles

- The match is the show; interface chrome stays out of the court's way.
- State must be readable at a glance from the sofa and honest: pauses, missing phones and selections are never ambiguous.
- The phone page is a tool in the hand: large touch targets, one-hand reach, clear status.
- Same vocabulary on TV and phone: one family, one palette, one set of shapes.

## Accessibility & Inclusion

- Text contrast on panels and buttons at WCAG AA; selected rows and status never rely on colour alone (labels, positions and fills change too).
- Touch targets on the phone at least 48 px tall.

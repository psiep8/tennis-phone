# Tennis Phone — project rules

Browser tennis game in the style of Wii Sports: the PC (HDMI to TV) renders the match, a phone opened via QR code is the racket.
Always answer the user in **Italian**, in plain words. The user is not necessarily a programmer.

## Stack (do not change without asking)
- TypeScript (strict), Vite, three.js (WebGLRenderer first), PeerJS (WebRTC), Howler.js.
- No game engine, no physics engine, no UI framework.
- Open-source code. Assets are CC0, CC BY or CC BY-SA, or made by us; prefer CC0, then CC BY. Prefer realistic, customisable assets (realism is the top priority). Every third-party asset is logged in `assets/CREDITS.md` with author, URL and exact licence.
- No real tournament, athlete or brand names.

## Layout
- `src/sim/` ball, players, rules, AI. Pure TS: no three.js, no DOM, no `Math.random` (use a seeded RNG), fixed step 1/240 s.
- `src/render/`, `src/audio/`, `src/net/`, `src/ui/`, `src/controller/` (phone page, separate HTML entry).
- `tests/` run with `npm test`.

## How to work
1. One small milestone at a time. Before coding: list the files you will touch and how you will verify it.
2. Load the matching skill from `.agents/skills/` before working on that area. For tennis topics the `tennis-*` skills win over generic skills.
3. After every change: `npm test`, then (once it exists) `npm run build`. Never say "done" without showing the result.
4. Never weaken or delete a test to make it pass. `src/sim/ball.ts` and `scoring.ts` are tested reference code: extend them, do not rewrite them.
5. Before using a library API, check the installed version in `node_modules` or the official docs. Do not guess.
6. Keep files under ~300 lines. Commit after each working milestone.
7. Physics and feel constants live in one `config` file so they can be tuned without touching logic.
8. If something needs a real phone or TV to verify, say so and give the user a short test checklist.

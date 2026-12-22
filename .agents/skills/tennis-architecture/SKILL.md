---
name: tennis-architecture
description: "Project structure, module boundaries and milestone order. Use when starting work or adding a module."
---

# Architecture
- `sim` owns the truth; `render`, `audio`, `ui` read state and events; `net` turns phone messages into inputs. No imports from sim to the others.
- Loop: collect inputs → step sim N times → emit events → render with interpolation.
- Two Vite entry points: `index.html` (game) and `controller.html` (phone).
- Milestones: M0 ball on a flat court with keyboard; M1 phone pairing and swing; M2 rules and AI, full match; M3 animated characters; M4 stadiums, audio, quality tiers; M5 two players and release.
- Do not start a milestone until the previous one is playable and tests pass.

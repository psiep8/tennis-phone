---
name: tennis-rules
description: "Scoring, serve, faults, match flow and AI opponent behaviour."
---

# Rules and opponent
- Scoring reducer: `src/sim/scoring.ts` (deuce, advantage, tie-break at 6-6, serve order). Extend it with tests.
- Serve: diagonal service box, second serve after a fault, let on net cord that lands in; alternate deuce/ad side.
- Point ends on: out, net, double bounce, serve double fault. Ends change after odd games.
- Short modes: single tie-break, first to 4 games.
- AI: predicts with the real ball sim, moves with limited speed and acceleration, has reaction delay, aim error and shot choice weights per difficulty. No cheating (no teleport, no seeing the input early). Seeded RNG.

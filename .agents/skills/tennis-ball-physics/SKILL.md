---
name: tennis-ball-physics
description: "Ball flight, spin, bounce, court surfaces, net and lines. Use for any work in src/sim involving the ball."
---

# Ball physics
Reference code: `src/sim/ball.ts` (drag, Magnus lift, bounce with friction and spin). Tests: `tests/sim.test.ts`.

- Fixed step 1/240 s with an accumulator; render interpolates between the last two states. Never use the frame delta in the sim.
- Ball data (ITF type 2): 56.0–59.4 g, 6.54–6.86 cm, 135–147 cm rebound from a 254 cm drop.
- Surfaces are `{restitution, friction}` in `SURFACES`. These are tuning values; keep the order clay (slow, high) < hard < grass (fast, low).
- Court (m): length 23.77, singles width 8.23, doubles 10.97, service line 6.40 from net, net 0.914 centre / 1.07 posts.
- Net: test the segment from previous to new position against the net plane (swept test). Net cord: keep 15–35% of speed, add a small seeded deflection.
- Lines are in: the ball is in if its contact patch touches the line.
- Player shots are solved, not guessed: given contact point, desired landing spot, spin and speed, find launch angles by iterating the sim (bisection on elevation, then correct azimuth). Then add error from timing quality. This keeps easy play fair.
- Same code predicts trajectories for AI, camera and audio. Do not write a second, simplified physics.

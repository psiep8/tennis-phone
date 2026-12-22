---
name: tennis-performance
description: "Quality tiers, frame budgets and support for old devices. Use before and after adding graphics."
---

# Performance
| Tier | Resolution | Shadows | Crowd | FPS target |
|---|---|---|---|---|
| low | 720p | blob | cards | 30 minimum, 60 aim |
| medium | 1080p | 1024 | instanced | 60 |
| high | 1440p | 2048 | instanced + light bloom | 60 |
- Auto-select from measured frame time in the first seconds; let the user override.
- Medium budget: ~150 draw calls, ~200k triangles, ~100 MB texture memory. Initial download under 25 MB.
- KTX2 textures, meshopt geometry (gltf-transform). Cap devicePixelRatio. No per-frame allocations in the loop.
- Low tier must run on WebGL2 integrated graphics. Show a clear message if WebGL2 is missing.
- Recommend the TV's Game Mode and HDMI (not screen casting) to cut delay.

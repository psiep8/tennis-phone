---
name: tennis-audio
description: "Sound design: hits, bounces, shoes, crowd, umpire voice."
---

# Audio
- Howler.js; unlock on first user gesture; audio sprite to reduce requests.
- 3–5 variants per event, random pitch ±4% (presentation code may use Math.random; sim may not).
- Hits differ by shot type and quality (sweet spot vs frame). Bounce and footsteps differ by surface.
- Crowd intensity follows rally length; silence before serve. Umpire calls in Italian, recorded by us or CC0.
- Freesound with CC0 filter only; record source in `assets/CREDITS.md`.
- The hit sound plays in the same frame as the impact; the phone plays a short click too.

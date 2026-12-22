---
name: tennis-characters
description: "Player bodies, skeleton, clothing, animations and racket contact."
---

# Characters
- One humanoid skeleton for everyone, so every animation works on every body. Variants: height, build, skin, face, hair.
- Sources: MPFB/MakeHuman or Quaternius (CC0; check each pack). Mixamo is free but not open source: do not add it without asking.
- Budget per player: low 4k, medium 10k, high 20k triangles; max 2 materials; one texture atlas.
- Clothing: separate skinned meshes on the same skeleton (shirt, shorts/skirt, shoes, headband, wristbands). Hide body triangles under clothes to avoid clipping. Colours by tint mask. No cloth simulation.
- Animations: idle ready, split step, run (4 directions), forehand, backhand, slice, volley, smash, serve, celebrate, disappointment. Few tennis clips exist freely: placeholders first, then hand-made in Blender.
- Each swing clip has a marked impact frame. Time-warp the wind-up so that frame matches the sim's contact time; small arm IK to reach the ball; blend 80–150 ms.
- Animation never drives game logic: the sim decides, the character follows.

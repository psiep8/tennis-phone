---
name: tennis-swing-input
description: "Turning phone motion into tennis shots: sensors, swing detection, timing, calibration, fallback controls. Use for src/controller and shot selection."
---

# Swing input
- Sensors: `DeviceMotionEvent` (acceleration, rotationRate). iOS needs `requestPermission()` for motion and orientation, called inside a tap handler, over HTTPS. Android usually has no prompt.
- Do NOT try to track the phone's position by integrating acceleration: it drifts. Only detect swings and their direction.
- Axis signs and units differ between devices: verify on real iPhone and Android, and calibrate (hand used, three practice swings).
- Detector: ring buffer of ~500 ms; swing starts when rotation speed crosses a threshold, peaks, then falls. Emit ONE event per swing, then 250 ms cooldown.
- Event: `{tPeak, power 0..1, direction, elevation, faceRoll, type}`. Normalise power against the user's calibration swings so weak arms can still hit hard.
- Shot type: low-to-high = topspin, high-to-low = slice, level and fast = flat, slow upward = lob, short braked gesture = drop shot. Forehand/backhand comes from the ball side, not from the phone.
- Timing: early = cross-court, late = down the line, very late = error. Wider window on easy.
- Serve: lift gesture tosses, overhead swing hits; quality depends on impact time.
- Movement is automatic. Optional: thumb held on screen to approach the net.
- Fallback without gyroscope: swipe on screen. PC fallback: keyboard and mouse. Both produce the same event type.
- Log raw samples to a file in debug mode and write tests that replay recorded swings.
- Show a safety notice: clear space, hold the phone firmly.

---
name: tennis-phone-link
description: "Pairing phone and PC with QR code and WebRTC, messages, latency and reconnection. Use for src/net."
---

# Phone link
- PC creates a PeerJS peer with a random room id and shows a QR with the controller URL. Both pages on the same HTTPS static host.
- One phone = one player slot; max 2 for now (4 for doubles later).
- DataChannel unreliable/unordered for live data, reliable for join, settings and swing events.
- Send swing events, not the raw sensor stream.
- Clock sync: ping/pong every 2 s, keep the lowest-RTT offset. The PC judges timing at the phone's `tPeak`, within a capped rewind (150 ms).
- Version every message: `{v:1, type, seq, ...}`; validate on receipt, ignore unknown types.
- Haptics: `navigator.vibrate` is missing on iOS Safari; always give sound and visual feedback too.
- Keep the phone awake with the Screen Wake Lock API when available.
- Handle screen lock, call, Wi-Fi loss: pause the match, show the QR again, resume the same slot.
- Public PeerJS signalling is for development. Some networks isolate clients: document it and offer keyboard play; a self-hosted PeerServer or TURN comes later.

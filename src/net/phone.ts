// Phone-side link: connects to the PC room with two channels.
// events: reliable + ordered (hello, ping, swing). live: unreliable + unordered (live power).
import Peer, { type DataConnection } from 'peerjs';
import { NET } from '../config.ts';
import { createClockSync, nowMs, type ClockSync } from './clock.ts';
import { parseMessage, type MenuKey, type PhoneToPc, type StateMessage, type SwingType } from './protocol.ts';

export type PhoneStatus = 'connecting' | 'waiting' | 'paired' | 'reconnecting' | 'rejected';

export type PhoneHandlers = {
  onStatus(status: PhoneStatus, detail?: string): void;
  onWelcome(slot: number): void;
  onState(state: StateMessage): void;
};

export type PhoneSwing = {
  tPeak: number; // phone clock (ms)
  power: number;
  direction: number;
  elevation: number;
  faceRoll: number;
  shot: SwingType;
  aimX?: number; // F7 (optional): explicit aim left/right, -1..1 (+ = the striker's right)
  aimY?: number; // F7 (optional): explicit aim depth, -1..1 (- short, + deep)
};

/** F7: touch hold on the phone screen (charging and aiming); sent on the unreliable live channel. */
export type PhoneControl = { holding: boolean; aimX: number; aimY: number };

export type PhoneLink = {
  readonly clock: ClockSync;
  sendSwing(swing: PhoneSwing): void;
  sendLive(power: number, control?: PhoneControl): void;
  /** Button of the "Menu TV" pad (up/down/left/right/ok): same as the arrow keys and Enter on the PC. */
  sendKey(key: MenuKey): void;
  dispose(): void;
};

export function createPhoneLink(room: string, cid: string, handlers: PhoneHandlers): PhoneLink {
  const clock = createClockSync();
  let peer: Peer | null = null;
  let events: DataConnection | null = null;
  let live: DataConnection | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let attempts = 0;
  let disposed = false;
  let seq = 1;
  let paired = false;

  const send = (m: PhoneToPc): void => {
    try {
      if (events?.open) events.send(m);
    } catch {
      /* the close handler will reconnect */
    }
  };

  const stopTimers = (): void => {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = null;
  };

  const scheduleReconnect = (): void => {
    if (retryTimer || disposed) return;
    const delay = Math.min(1000 * Math.pow(1.6, attempts), 5000);
    attempts++;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, delay);
  };

  const onDrop = (): void => {
    if (disposed) return;
    paired = false;
    stopTimers();
    handlers.onStatus('reconnecting');
    scheduleReconnect();
  };

  const onData = (raw: unknown): void => {
    const msg = parseMessage(raw);
    if (!msg) return;
    switch (msg.type) {
      case 'welcome':
        paired = true;
        attempts = 0;
        handlers.onWelcome(msg.slot);
        handlers.onStatus('paired');
        break;
      case 'reject':
        handlers.onStatus('rejected', 'Ci sono già due telefoni collegati.');
        break;
      case 'pong':
        clock.onPong(msg.t0, msg.t1, nowMs());
        break;
      case 'state':
        handlers.onState(msg);
        break;
      default:
        break; // phone-to-PC messages are not for the phone
    }
  };

  const openEvents = (p: Peer): void => {
    const conn = p.connect(room, { reliable: true, serialization: 'json', metadata: { kind: 'events', cid } });
    events = conn;
    conn.on('open', () => {
      if (events !== conn) return;
      handlers.onStatus('connecting');
      send({ v: 1, type: 'hello', seq: seq++, cid });
      send({ v: 1, type: 'ping', seq: seq++, t0: nowMs() });
      stopTimers();
      pingTimer = setInterval(() => {
        if (conn.open) send({ v: 1, type: 'ping', seq: seq++, t0: nowMs() });
      }, NET.clockPingMs);
    });
    conn.on('data', onData);
    conn.on('close', () => {
      if (events === conn) onDrop();
    });
    conn.on('error', () => {
      if (events === conn) onDrop();
    });
  };

  const openLive = (p: Peer): void => {
    const conn = p.connect(room, { reliable: false, serialization: 'json', metadata: { kind: 'live', cid } });
    live = conn;
    conn.on('close', () => {
      if (live === conn) live = null;
    });
    conn.on('error', () => {
      if (live === conn) live = null;
    });
  };

  const connect = (): void => {
    if (disposed) return;
    if (peer) {
      try {
        peer.destroy();
      } catch {
        /* already destroyed */
      }
    }
    handlers.onStatus(attempts === 0 ? 'connecting' : 'reconnecting');
    let p: Peer;
    try {
      p = new Peer({ debug: 0 });
    } catch {
      handlers.onStatus('reconnecting', 'PeerJS non disponibile in questo browser.');
      scheduleReconnect();
      return;
    }
    peer = p;
    p.on('open', () => {
      if (peer !== p) return;
      openEvents(p);
      openLive(p);
    });
    p.on('error', (err) => {
      if (peer !== p) return;
      const type = (err as { type?: string }).type;
      if (type === 'peer-unavailable') {
        paired = false;
        handlers.onStatus('waiting', 'PC non trovato: apri il gioco sul PC con lo stesso link.');
        scheduleReconnect();
      } else if (type !== 'unavailable-id') {
        onDrop();
      }
    });
    p.on('disconnected', () => {
      if (peer === p) onDrop();
    });
  };

  connect();

  return {
    clock,
    sendSwing(sw) {
      if (!events?.open) return;
      const offset = clock.offset();
      // If the clocks are not synced yet, the PC still clamps the rewind, so send the raw peak.
      const t = offset === null ? sw.tPeak : sw.tPeak + offset;
      send({
        v: 1,
        type: 'swing',
        seq: seq++,
        t,
        power: sw.power,
        direction: sw.direction,
        elevation: sw.elevation,
        faceRoll: sw.faceRoll,
        shot: sw.shot,
        ...(sw.aimX !== undefined ? { aimX: sw.aimX } : {}),
        ...(sw.aimY !== undefined ? { aimY: sw.aimY } : {}),
      });
    },
    sendLive(power, control) {
      try {
        if (live?.open) {
          live.send({ v: 1, type: 'live', seq: seq++, power, ...(control ? { holding: control.holding, aimX: control.aimX, aimY: control.aimY } : {}) });
        }
      } catch {
        /* live data is optional */
      }
    },
    sendKey(key) {
      send({ v: 1, type: 'key', seq: seq++, key });
    },
    dispose() {
      disposed = true;
      stopTimers();
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = null;
      try {
        peer?.destroy();
      } catch {
        /* already destroyed */
      }
      peer = null;
      events = null;
      live = null;
      if (paired) paired = false;
    },
  };
}

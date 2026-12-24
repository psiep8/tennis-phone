// PC-side phone link: a PeerJS peer with a random room id; phones connect through the QR link.
// Reliable ordered channel: join, settings, swing events. Unreliable unordered channel: live data.
import Peer, { type DataConnection } from 'peerjs';
import { NET } from '../config.ts';
import { nowMs } from './clock.ts';
import { parseMessage, type MenuKey, type PcToPhone, type StateMessage, type SwingType } from './protocol.ts';

export type LinkState = 'starting' | 'waiting' | 'connected' | 'unavailable';

export type LinkStatus = {
  state: LinkState;
  room: string;
  controllerUrl: string;
  slot: number | null; // slot of the last usable phone (0-based)
  phones: number; // usable phones
  slots: number[]; // usable slots: channel open and the phone answered within NET.phoneSilentMs
  message: string;
};

/** Swing from a phone as the match needs it: which phone, peak time (PC clock, ms) and gesture data. */
export type LinkSwing = {
  slot: number;
  t: number;
  shot: SwingType;
  power: number;
  direction: number;
  elevation: number;
  aimX: number; // F7: aim left/right -1..1 (+ = the striker's right)
  aimY: number; // F7: aim depth -1..1 (- short, + deep)
};

/** F7 live data from the unreliable channel: power and touch hold/charge with aim. */
export type LinkLive = { power: number; holding: boolean; aimX: number; aimY: number };

export type LinkHandlers = {
  /** A swing event from a phone. slot = phone slot (0-based); t = peak time on the PC clock (ms). */
  onSwing(swing: LinkSwing): void;
  /** F7 live hold/charge and aim from a phone (unreliable channel; may arrive in any order or be lost). */
  onLive?(slot: number, live: LinkLive): void;
  /** A button of the phone's "Menu TV" pad (any connected phone). */
  onKey?(key: MenuKey): void;
  onStatus(status: LinkStatus): void;
};

type StatePart = Omit<StateMessage, 'v' | 'type' | 'seq'>;

export type PcLink = {
  status(): LinkStatus;
  /** Send the game state to every connected phone. `second` (optional) replaces it on slot 1 (two-player match). */
  sendState(state: StatePart, second?: StatePart): void;
  dispose(): void;
};

const ROOM_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function randomRoomId(prefix: string = NET.roomPrefix): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let s = '';
  for (const b of bytes) s += ROOM_ALPHABET[b % ROOM_ALPHABET.length];
  return `${prefix}-${s}`;
}

/** Link that the QR code carries: the controller page on the same host, with the room id. */
export function controllerUrl(room: string, base: string = location.href): string {
  const url = new URL('controller.html', base);
  url.searchParams.set('room', room);
  return url.toString();
}

type Slot = { cid: string; slot: number; conn: DataConnection; lastSeen: number };

export function createLink(handlers: LinkHandlers): PcLink {
  let room = randomRoomId();
  let peer: Peer | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  let seq = 1;
  const slots: Slot[] = [];
  const live = new Set<DataConnection>();
  let status: LinkStatus = {
    state: 'starting',
    room,
    controllerUrl: controllerUrl(room),
    slot: null,
    phones: 0,
    slots: [],
    message: 'Connessione al server di accoppiamento…',
  };

  const setStatus = (patch: Partial<LinkStatus>): void => {
    status = { ...status, ...patch };
    handlers.onStatus(status);
  };

  /** Slots whose phone answered within NET.phoneSilentMs (a locked phone or a phone without line stops pinging). */
  const aliveSlots = (): number[] =>
    slots.filter((s) => nowMs() - s.lastSeen <= NET.phoneSilentMs).map((s) => s.slot).sort((a, b) => a - b);

  /** Status for the usable phones: connected with at least one, waiting when none answers. */
  const alivePatch = (message: string): Partial<LinkStatus> => {
    const alive = aliveSlots();
    const last = alive.length > 0 ? alive[alive.length - 1]! : null;
    return { state: last === null ? 'waiting' : 'connected', slot: last, phones: alive.length, slots: alive, message };
  };

  const sendTo = (conn: DataConnection, m: PcToPhone): void => {
    try {
      if (conn.open) conn.send(m);
    } catch {
      /* a closing channel is cleaned up by its close handler */
    }
  };

  const join = (conn: DataConnection, ref: { slot: Slot | null }, cid: string): void => {
    if (ref.slot) return; // hello twice on the same channel
    // The same phone (same cid) resumes its slot after a reload, lock or Wi-Fi drop.
    const old = slots.find((s) => s.cid === cid);
    if (old) {
      slots.splice(slots.indexOf(old), 1);
      try {
        old.conn.close();
      } catch {
        /* already closed */
      }
    }
    let slot = old ? old.slot : -1;
    if (slot < 0) {
      const used = new Set(slots.map((s) => s.slot));
      slot = 0;
      while (used.has(slot)) slot++;
    }
    if (slot >= NET.maxPhones) {
      sendTo(conn, { v: 1, type: 'reject', seq: seq++, reason: 'full' });
      setTimeout(() => conn.close(), 250);
      return;
    }
    ref.slot = { cid, slot, conn, lastSeen: nowMs() };
    slots.push(ref.slot);
    sendTo(conn, { v: 1, type: 'welcome', seq: seq++, slot });
    setStatus(alivePatch(`Telefono collegato · Posto ${slot + 1}`));
  };

  const onEventsData = (conn: DataConnection, ref: { slot: Slot | null }, raw: unknown): void => {
    const msg = parseMessage(raw);
    if (!msg) return;
    if (ref.slot) ref.slot.lastSeen = nowMs(); // any valid message proves the phone is alive
    if (msg.type === 'hello') join(conn, ref, msg.cid);
    else if (msg.type === 'ping') sendTo(conn, { v: 1, type: 'pong', seq: msg.seq, t0: msg.t0, t1: nowMs() });
    else if (msg.type === 'swing' && ref.slot) {
      handlers.onSwing({ slot: ref.slot.slot, t: msg.t, shot: msg.shot, power: msg.power, direction: msg.direction, elevation: msg.elevation, aimX: msg.aimX ?? 0, aimY: msg.aimY ?? 0 });
    } else if (msg.type === 'key' && ref.slot) {
      handlers.onKey?.(msg.key);
    }
    // 'live' and PC-only messages are ignored on this channel.
  };

  const scheduleRetry = (): void => {
    if (retryTimer || disposed) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      startPeer(true);
    }, 5000);
  };

  const startPeer = (freshRoom: boolean): void => {
    if (disposed) return;
    if (peer) {
      try {
        peer.destroy();
      } catch {
        /* already destroyed */
      }
      peer = null;
    }
    slots.length = 0;
    live.clear();
    if (freshRoom) room = randomRoomId();
    setStatus({
      state: 'starting',
      room,
      controllerUrl: controllerUrl(room),
      slot: null,
      phones: 0,
      slots: [],
      message: 'Connessione al server di accoppiamento…',
    });

    let p: Peer;
    try {
      p = new Peer(room, { debug: 0 });
    } catch {
      setStatus({ state: 'unavailable', message: 'Accoppiamento non disponibile. Gioca con la tastiera.' });
      scheduleRetry();
      return;
    }
    peer = p;

    p.on('open', () => {
      if (peer !== p) return;
      setStatus({ state: 'waiting', message: 'Aspetto un telefono.' });
    });

    p.on('connection', (conn) => {
      if (peer !== p) return;
      const meta = conn.metadata as { kind?: string } | undefined;
      if (meta?.kind === 'live') {
        // Unreliable unordered channel: live power and (F7) touch hold/charge with aim, mapped to the phone's slot by cid.
        live.add(conn);
        const cid = (conn.metadata as { cid?: string } | undefined)?.cid ?? '';
        conn.on('data', (raw) => {
          const msg = parseMessage(raw);
          if (!msg || msg.type !== 'live' || !cid) return;
          const s = slots.find((sl) => sl.cid === cid);
          if (s) handlers.onLive?.(s.slot, { power: msg.power, holding: msg.holding ?? false, aimX: msg.aimX ?? 0, aimY: msg.aimY ?? 0 });
        });
        const forget = (): void => void live.delete(conn);
        conn.on('close', forget);
        conn.on('error', forget);
        return;
      }
      const ref: { slot: Slot | null } = { slot: null };
      conn.on('data', (raw) => onEventsData(conn, ref, raw));
      const onClose = (): void => {
        const closed = ref.slot;
        if (!closed) return;
        ref.slot = null;
        const i = slots.indexOf(closed);
        if (i < 0) return; // already replaced by the same phone on a new channel, or cleared by a peer restart
        slots.splice(i, 1);
        if (peer !== p) return;
        const alive = aliveSlots();
        if (alive.length > 0) {
          const last = alive[alive.length - 1]!;
          setStatus({ state: 'connected', slot: last, phones: alive.length, slots: alive, message: `Un telefono si è scollegato · resta il Posto ${last + 1}: inquadra di nuovo il QR per l'altro.` });
        } else {
          setStatus({ state: 'waiting', slot: null, phones: 0, slots: [], message: 'Telefono scollegato. Inquadra di nuovo il QR.' });
        }
      };
      conn.on('close', onClose);
      conn.on('error', onClose);
    });

    p.on('disconnected', () => {
      if (peer !== p || disposed) return;
      try {
        p.reconnect();
      } catch {
        startPeer(true);
      }
    });

    p.on('error', (err) => {
      if (peer !== p) return;
      const type = (err as { type?: string }).type;
      if (type === 'unavailable-id') {
        startPeer(true);
        return;
      }
      if (type === 'peer-unavailable') return; // someone tried to connect to a phone id; ignore
      setStatus({
        state: 'unavailable',
        message: 'Server di accoppiamento non raggiungibile. Gioca con la tastiera: riprovo tra poco.',
      });
      scheduleRetry();
    });
  };

  // Watchdog: a phone that stops answering (screen locked, Wi-Fi gone, frozen page) counts as lost even if its channel
  // has not closed yet. Its slot stays reserved for the same phone (same cid), which resumes it when it answers again.
  const aliveTimer = setInterval(() => {
    if (disposed || slots.length === 0) return;
    const alive = aliveSlots();
    if (alive.join(',') === status.slots.join(',')) return;
    const last = alive.length > 0 ? alive[alive.length - 1]! : null;
    setStatus(
      alivePatch(
        last === null
          ? 'Telefono senza risposta. Inquadra di nuovo il QR.'
          : `Telefono collegato · Posto ${last + 1}`,
      ),
    );
  }, NET.phoneCheckMs);

  startPeer(false);

  return {
    status: () => status,
    sendState(part, second) {
      if (slots.length === 0) return;
      const m: StateMessage = { v: 1, type: 'state', seq: seq++, ...part };
      const m1: StateMessage | null = second ? { v: 1, type: 'state', seq: seq++, ...second } : null;
      for (const s of slots) sendTo(s.conn, s.slot === 1 && m1 ? m1 : m);
    },
    dispose() {
      disposed = true;
      clearInterval(aliveTimer);
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = null;
      try {
        peer?.destroy();
      } catch {
        /* already destroyed */
      }
      peer = null;
      slots.length = 0;
      live.clear();
    },
  };
}

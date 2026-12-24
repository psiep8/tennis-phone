// Versioned wire messages between the PC (game) and the phone (controller).
// Pure TS: no DOM, no PeerJS. Every message is { v: 1, type, seq, ... }.
// Receivers validate every field and ignore unknown types or fields.

export const PROTOCOL_VERSION = 1 as const;

export const SWING_TYPES = ['topspin', 'slice', 'flat', 'lob', 'drop'] as const;
export type SwingType = (typeof SWING_TYPES)[number];

/** Buttons of the TV menu, pressed on the PC keyboard or on the phone's "Menu TV" pad. */
export const MENU_KEYS = ['up', 'down', 'left', 'right', 'ok'] as const;
export type MenuKey = (typeof MENU_KEYS)[number];

export const TONES = ['perfect', 'good', 'weak', 'bad', 'none'] as const;
export type Tone = (typeof TONES)[number];

export type HelloMessage = { v: 1; type: 'hello'; seq: number; cid: string };
export type PingMessage = { v: 1; type: 'ping'; seq: number; t0: number };
export type SwingMessage = {
  v: 1;
  type: 'swing';
  seq: number;
  t: number; // swing peak on the PC clock (ms)
  power: number; // 0..1
  direction: number; // -1..1
  elevation: number; // -1..1
  faceRoll: number; // -1..1
  shot: SwingType;
  aimX?: number; // F7: aim left/right, -1..1 (+ = the striker's right)
  aimY?: number; // F7: aim depth, -1..1 (- short, + deep)
};
export type LiveMessage = {
  v: 1;
  type: 'live';
  seq: number;
  power: number;
  holding?: boolean; // F7: a finger is held on the phone screen (charging and aiming)
  aimX?: number;
  aimY?: number;
};
export type KeyMessage = { v: 1; type: 'key'; seq: number; key: MenuKey };

export type WelcomeMessage = { v: 1; type: 'welcome'; seq: number; slot: number };
export type RejectMessage = { v: 1; type: 'reject'; seq: number; reason: 'full' };
export type PongMessage = { v: 1; type: 'pong'; seq: number; t0: number; t1: number };
export type StateMessage = {
  v: 1;
  type: 'state';
  seq: number;
  points: string; // e.g. "40-30", "Parità", "Vantaggio tu", "Tie-break 3-2"
  games: string; // e.g. "2-1"
  sets: string; // e.g. "1-0"
  speedKmh: number;
  text: string | null; // last feedback text, e.g. "Perfetto!"
  tone: Tone;
};

export type PhoneToPc = HelloMessage | PingMessage | SwingMessage | LiveMessage | KeyMessage;
export type PcToPhone = WelcomeMessage | RejectMessage | PongMessage | StateMessage;
export type NetMessage = PhoneToPc | PcToPhone;

export function encodeMessage(m: NetMessage): string {
  return JSON.stringify(m);
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isSeq = (v: unknown): v is number => isNum(v) && v >= 0 && Number.isInteger(v);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const isSwingType = (v: unknown): v is SwingType => typeof v === 'string' && (SWING_TYPES as readonly string[]).includes(v);
const isTone = (v: unknown): v is Tone => typeof v === 'string' && (TONES as readonly string[]).includes(v);
const isMenuKey = (v: unknown): v is MenuKey => typeof v === 'string' && (MENU_KEYS as readonly string[]).includes(v);

/** F7 optional aim fields: absent = not sent; present must be finite numbers (clamped to -1..1). */
function parseAim(o: Record<string, unknown>): { aimX?: number; aimY?: number } | null {
  const out: { aimX?: number; aimY?: number } = {};
  if (o.aimX !== undefined) {
    if (!isNum(o.aimX)) return null;
    out.aimX = clamp(o.aimX, -1, 1);
  }
  if (o.aimY !== undefined) {
    if (!isNum(o.aimY)) return null;
    out.aimY = clamp(o.aimY, -1, 1);
  }
  return out;
}

/** Parse and validate a message that arrived over the wire. Returns null for anything invalid. */
export function parseMessage(raw: unknown): NetMessage | null {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof obj !== 'object' || obj === null) return null;
  const o = obj as Record<string, unknown>;
  if (o.v !== PROTOCOL_VERSION || !isSeq(o.seq)) return null;
  const seq = o.seq;

  switch (o.type) {
    case 'hello': {
      if (typeof o.cid !== 'string' || o.cid.length === 0 || o.cid.length > 64) return null;
      return { v: 1, type: 'hello', seq, cid: o.cid };
    }
    case 'ping': {
      if (!isNum(o.t0)) return null;
      return { v: 1, type: 'ping', seq, t0: o.t0 };
    }
    case 'pong': {
      if (!isNum(o.t0) || !isNum(o.t1)) return null;
      return { v: 1, type: 'pong', seq, t0: o.t0, t1: o.t1 };
    }
    case 'swing': {
      if (!isNum(o.t) || !isNum(o.power) || !isNum(o.direction) || !isNum(o.elevation) || !isNum(o.faceRoll)) return null;
      if (!isSwingType(o.shot)) return null;
      const aim = parseAim(o);
      if (aim === null) return null;
      return {
        v: 1,
        type: 'swing',
        seq,
        t: o.t,
        power: clamp(o.power, 0, 1),
        direction: clamp(o.direction, -1, 1),
        elevation: clamp(o.elevation, -1, 1),
        faceRoll: clamp(o.faceRoll, -1, 1),
        shot: o.shot,
        ...aim,
      };
    }
    case 'live': {
      if (!isNum(o.power)) return null;
      const holding = o.holding;
      if (holding !== undefined && typeof holding !== 'boolean') return null;
      const aim = parseAim(o);
      if (aim === null) return null;
      return { v: 1, type: 'live', seq, power: clamp(o.power, 0, 1), ...(holding !== undefined ? { holding } : {}), ...aim };
    }
    case 'key': {
      if (!isMenuKey(o.key)) return null;
      return { v: 1, type: 'key', seq, key: o.key };
    }
    case 'welcome': {
      if (!isSeq(o.slot) || o.slot > 7) return null;
      return { v: 1, type: 'welcome', seq, slot: o.slot };
    }
    case 'reject': {
      if (o.reason !== 'full') return null;
      return { v: 1, type: 'reject', seq, reason: 'full' };
    }
    case 'state': {
      if (typeof o.points !== 'string' || o.points.length === 0 || o.points.length > 24) return null;
      if (typeof o.games !== 'string' || !/^\d{1,2}-\d{1,2}$/.test(o.games)) return null;
      if (typeof o.sets !== 'string' || !/^\d{1,2}-\d{1,2}$/.test(o.sets)) return null;
      if (!isNum(o.speedKmh)) return null;
      if (o.text !== null && (typeof o.text !== 'string' || o.text.length > 40)) return null;
      if (!isTone(o.tone)) return null;
      return {
        v: 1,
        type: 'state',
        seq,
        points: o.points,
        games: o.games,
        sets: o.sets,
        speedKmh: Math.max(0, o.speedKmh),
        text: o.text,
        tone: o.tone,
      };
    }
    default:
      return null;
  }
}

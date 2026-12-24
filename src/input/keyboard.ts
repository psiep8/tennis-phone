// Keyboard input: arrows or WASD to move; shot keys to swing.
// F4: a shot key is held to charge the power bar and aim (arrows steer the reticle while held); release to hit.
// Space = topspin, J = slice, K = flat, L = lob, I = drop shot.
import type { SwingType } from '../net/protocol.ts';

export type Keys = {
  /** Sideways: -1 = left, +1 = right (z axis). Also the aim left/right while a shot key is held. */
  move(): -1 | 0 | 1;
  /** Along the court: +1 = forward toward the net, -1 = back toward the fence (x axis). Also aim depth while held. */
  moveX(): -1 | 0 | 1;
  /** Shot type of the shot key currently held down (charging), or null. */
  heldShot(): SwingType | null;
  /** Shot type of the shot key released since the last call (the swing request), or null. */
  consumeSwing(): SwingType | null;
  /** How long (ms) the released shot key was held; valid right after consumeSwing returned a shot. */
  holdMs(): number;
  dispose(): void;
};

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const FORWARD = ['ArrowUp', 'KeyW'];
const BACK = ['ArrowDown', 'KeyS'];
const MOVE_KEYS = [...LEFT, ...RIGHT, ...FORWARD, ...BACK];
const SHOT_KEYS: Record<string, SwingType> = {
  Space: 'topspin',
  KeyJ: 'slice',
  KeyK: 'flat',
  KeyL: 'lob',
  KeyI: 'drop',
};

export function createKeyboard(target: Window = window): Keys {
  const down = new Set<string>();
  let held: { code: string; shot: SwingType; t0: number } | null = null;
  let swing: SwingType | null = null;
  let swingHoldMs = 0;
  const clock = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const onDown = (e: KeyboardEvent) => {
    const shot = SHOT_KEYS[e.code];
    if (shot) {
      e.preventDefault();
      if (!e.repeat && !held) held = { code: e.code, shot, t0: clock() }; // one shot key at a time: the first one charges
      return;
    }
    if (MOVE_KEYS.includes(e.code)) {
      down.add(e.code);
      e.preventDefault();
    }
  };
  const onUp = (e: KeyboardEvent) => {
    if (held && e.code === held.code) {
      // Release: this is the swing request; how long the key was held sets the power.
      swing = held.shot;
      swingHoldMs = Math.max(0, clock() - held.t0);
      held = null;
      e.preventDefault();
    }
    down.delete(e.code);
  };
  const onBlur = () => {
    down.clear();
    held = null; // window lost focus: drop the charge, no swing
  };

  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  target.addEventListener('blur', onBlur);

  const axis = (neg: string[], pos: string[]): -1 | 0 | 1 => {
    const n = neg.some((k) => down.has(k)) ? 1 : 0;
    const p = pos.some((k) => down.has(k)) ? 1 : 0;
    return (p - n) as -1 | 0 | 1;
  };

  return {
    move: () => axis(LEFT, RIGHT),
    moveX: () => axis(BACK, FORWARD),
    heldShot: () => held?.shot ?? null,
    consumeSwing() {
      const s = swing;
      swing = null;
      return s;
    },
    holdMs: () => swingHoldMs,
    dispose() {
      target.removeEventListener('keydown', onDown);
      target.removeEventListener('keyup', onUp);
      target.removeEventListener('blur', onBlur);
    },
  };
}

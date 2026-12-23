// Keyboard input: arrows or A/D to move across the court, W/S or up/down for forward/back, shot keys to swing.
// Space = topspin, J = slice, K = flat, L = lob, I = drop shot.
import type { SwingType } from '../net/protocol.ts';

export type Keys = {
  /** Sideways: -1 = left, +1 = right (z axis). */
  move(): -1 | 0 | 1;
  /** Along the court: +1 = forward toward the net, -1 = back toward the fence (x axis). */
  moveX(): -1 | 0 | 1;
  /** Shot type of the pending swing, or null when no swing key was pressed. */
  consumeSwing(): SwingType | null;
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
  let swing: SwingType | null = null;

  const onDown = (e: KeyboardEvent) => {
    const shot = SHOT_KEYS[e.code];
    if (shot) {
      if (!e.repeat) swing = shot;
      e.preventDefault();
      return;
    }
    if (MOVE_KEYS.includes(e.code)) {
      down.add(e.code);
      e.preventDefault();
    }
  };
  const onUp = (e: KeyboardEvent) => {
    down.delete(e.code);
  };
  const onBlur = () => down.clear();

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
    consumeSwing() {
      const s = swing;
      swing = null;
      return s;
    },
    dispose() {
      target.removeEventListener('keydown', onDown);
      target.removeEventListener('keyup', onUp);
      target.removeEventListener('blur', onBlur);
    },
  };
}

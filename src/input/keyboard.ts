// Keyboard input: arrows or A/D to move across the court, shot keys to swing.
// Space = topspin, J = slice, K = flat, L = lob, I = drop shot.
import type { SwingType } from '../net/protocol.ts';

export type Keys = {
  move(): -1 | 0 | 1;
  /** Shot type of the pending swing, or null when no swing key was pressed. */
  consumeSwing(): SwingType | null;
  dispose(): void;
};

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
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
    if (LEFT.includes(e.code) || RIGHT.includes(e.code)) {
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

  return {
    move() {
      const left = LEFT.some((k) => down.has(k)) ? 1 : 0;
      const right = RIGHT.some((k) => down.has(k)) ? 1 : 0;
      return (right - left) as -1 | 0 | 1;
    },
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

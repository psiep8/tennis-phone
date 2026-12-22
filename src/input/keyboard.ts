// Keyboard input: arrows or A/D to move across the court, Space to swing.
export type Keys = {
  move(): -1 | 0 | 1;
  consumeSwing(): boolean;
  dispose(): void;
};

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];

export function createKeyboard(target: Window = window): Keys {
  const down = new Set<string>();
  let swing = false;

  const onDown = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      if (!e.repeat) swing = true;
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
      swing = false;
      return s;
    },
    dispose() {
      target.removeEventListener('keydown', onDown);
      target.removeEventListener('keyup', onUp);
      target.removeEventListener('blur', onBlur);
    },
  };
}

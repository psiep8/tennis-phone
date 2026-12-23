// TV menu on screen: setup before the match and the end-of-match screen ("Ha vinto ...").
// Big rows readable from the sofa; keys come from the PC keyboard, the phone's "Menu TV" pad or the mouse.
import { menuKey, menuRows, menuSelect, newOverMenu, newPauseMenu, newSetupMenu, type MenuChoices, type MenuCommand, type MenuScreen, type MenuState } from './menu.ts';
import type { MenuKey } from '../net/protocol.ts';

export type MenuView = {
  readonly open: boolean;
  readonly screen: MenuScreen | null; // null when closed
  openSetup(choices: MenuChoices): void;
  openOver(choices: MenuChoices, title: string): void;
  openPause(choices: MenuChoices, missing: readonly number[], names: readonly [string, string]): void;
  close(): void;
  /** Apply a key to the open menu. Returns the command it triggered, if any. */
  key(k: MenuKey): MenuCommand;
};

const el = (tag: string, cls: string, text?: string): HTMLElement => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Chevron icon pointing left or right, drawn as SVG in the same stroke as the phone's Menu TV pad. */
function chevron(dir: 'left' | 'right'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7');
  svg.append(path);
  return svg;
}

export function createMenuView(onCommand: (cmd: Exclude<MenuCommand, null>, choices: MenuChoices) => void): MenuView {
  const root = document.querySelector<HTMLElement>('#menu');
  if (!root) throw new Error('#menu not found');
  const hud = document.querySelector<HTMLElement>('#hud');
  let state: MenuState | null = null;

  const render = (): void => {
    root.replaceChildren();
    // While the menu covers the court, the HUD underneath cannot be used or read by a screen reader.
    hud?.toggleAttribute('inert', state !== null);
    hud?.classList.toggle('menu-open', state !== null);
    if (!state) {
      root.hidden = true;
      return;
    }
    const m = state;
    root.hidden = false;
    const card = el('div', 'menu-card');
    card.append(el('h2', 'menu-title', m.title), el('p', 'menu-sub', m.subtitle));
    const list = el('ul', 'menu-rows');
    menuRows(m).forEach((r, i) => {
      const disabled = r.kind === 'option' && r.disabled;
      const li = el('li', `menu-row ${r.kind}${i === m.row ? ' selected' : ''}${disabled ? ' disabled' : ''}`);
      if (r.kind === 'option') {
        li.append(el('span', 'menu-label', r.label));
        const val = el('span', 'menu-value');
        const arrow = (dir: 'left' | 'right'): HTMLButtonElement => {
          const b = el('button', 'menu-arrow') as HTMLButtonElement;
          b.type = 'button';
          b.disabled = disabled;
          b.setAttribute('aria-label', `${dir === 'left' ? 'Diminuisci' : 'Aumenta'} ${r.label}`);
          b.append(chevron(dir));
          b.addEventListener('click', () => {
            state = menuSelect(m, i);
            send(dir);
          });
          return b;
        };
        val.append(arrow('left'), el('b', '', r.value), arrow('right'));
        li.append(val);
      } else {
        const b = el('button', 'menu-action', r.label) as HTMLButtonElement;
        b.type = 'button';
        b.addEventListener('click', () => {
          state = menuSelect(m, i);
          send('ok');
        });
        li.append(b);
      }
      li.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('button')) return; // arrows and actions handle their own clicks
        state = menuSelect(m, i);
        render();
      });
      list.append(li);
    });
    const help =
      m.screen === 'over'
        ? 'Frecce (o ← →): scegli · Invio oppure OK sul telefono: conferma'
        : m.screen === 'pause'
          ? (m.canSkip ? 'Invio oppure OK sul telefono: continua con la tastiera' : '')
          : 'Frecce su e giù: scegli · ← →: cambia · Invio oppure OK sul telefono: conferma';
    card.append(list);
    if (help) card.append(el('p', 'menu-help', help));
    root.append(card);
  };

  function send(k: MenuKey): MenuCommand {
    if (!state) return null;
    const res = menuKey(state, k);
    state = res.menu;
    render();
    if (res.command) onCommand(res.command, state.choices);
    return res.command;
  }

  return {
    get open() {
      return state !== null;
    },
    get screen() {
      return state ? state.screen : null;
    },
    openSetup(choices) {
      state = newSetupMenu(choices);
      render();
    },
    openOver(choices, title) {
      state = newOverMenu(choices, title);
      render();
    },
    openPause(choices, missing, names) {
      state = newPauseMenu(choices, missing, names);
      render();
    },
    close() {
      state = null;
      render();
    },
    key: send,
  };
}

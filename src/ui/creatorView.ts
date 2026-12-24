// F10 — TV character creator screen: a list of choices on the right, the rotating 3D preview on the left.
// Keys come from the PC keyboard or the phone's "Menu TV" pad; the mouse works too.
import { characterRows, cycleCharacter, loadCharacter, type Character, type CharacterRowId } from '../character/character.ts';
import type { MenuKey } from '../net/protocol.ts';
import { createAvatarPreview, type AvatarPreview } from '../render/avatarPreview.ts';

export type CreatorView = {
  readonly open: boolean;
  /** Show the creator; onDone gets the new character (or null when cancelled). */
  show(onDone: (c: Character | null) => void): void;
  cancel(): void;
  key(k: MenuKey): void;
};

const el = (tag: string, cls: string, text?: string): HTMLElement => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

export function createCreatorView(): CreatorView {
  let root: HTMLElement | null = null;
  let list: HTMLElement | null = null;
  let preview: AvatarPreview | null = null;
  let open = false;
  let draft: Character = loadCharacter();
  let row = 0;
  let done: (c: Character | null) => void = () => {};
  const DONE = characterRows(draft).length; // last row: "Fatto"

  const change = (id: CharacterRowId, dir: 1 | -1): void => {
    draft = cycleCharacter(draft, id, dir);
    preview?.set(draft);
    renderList();
  };

  const finish = (): void => {
    const cb = done;
    const c = draft;
    close();
    cb(c);
  };

  const renderList = (): void => {
    if (!list) return;
    list.replaceChildren();
    const rows = characterRows(draft);
    const addRow = (i: number, label: string, value: string, onLeft?: () => void, onRight?: () => void, onOk?: () => void): void => {
      const li = el('li', `creator-row${i === row ? ' selected' : ''}${onLeft ? ' option' : ' action'}`);
      li.append(el('span', 'creator-label', label));
      if (onLeft && onRight) {
        const val = el('span', 'creator-value');
        const mk = (txt: string, fn: () => void): HTMLButtonElement => {
          const b = el('button', 'creator-arrow', txt) as HTMLButtonElement;
          b.type = 'button';
          b.setAttribute('aria-label', txt === '‹' ? `Diminuisci ${label}` : `Aumenta ${label}`);
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            row = i;
            fn();
          });
          return b;
        };
        val.append(mk('‹', onLeft), el('b', '', value), mk('›', onRight));
        li.append(val);
      } else {
        const b = el('button', 'creator-action', value) as HTMLButtonElement;
        b.type = 'button';
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          row = i;
          onOk?.();
        });
        li.append(b);
      }
      li.addEventListener('click', () => {
        row = i;
        renderList();
      });
      list!.append(li);
    };
    rows.forEach((r, i) => addRow(i, r.label, r.value, () => change(r.id, -1), () => change(r.id, 1)));
    addRow(DONE, '', 'Fatto', undefined, undefined, finish);
    list.scrollTop = 0;
  };

  const ensureDom = (): void => {
    if (root) return;
    root = el('div', 'creator');
    root.id = 'creator';
    root.hidden = true;
    const card = el('div', 'creator-card');
    const head = el('div', 'creator-head');
    head.append(el('h2', 'creator-title', 'Personaggio'), el('p', 'creator-sub', 'Scegli il tuo giocatore: la pelle, i capelli, i vestiti e la racchetta cambiano colore e forma. L\'anteprima ruota.'));
    const body = el('div', 'creator-body');
    const stage = el('div', 'creator-stage');
    const canvas = el('canvas', 'creator-canvas') as HTMLCanvasElement;
    stage.append(canvas);
    list = el('ul', 'creator-rows');
    body.append(stage, list);
    card.append(head, body, el('p', 'creator-help', 'Su e giù: scegli la voce · ← →: cambia · Invio oppure OK sul telefono: conferma · Esc: annulla senza salvare'));
    root.append(card);
    document.body.append(root);
    preview = createAvatarPreview(canvas);
    window.addEventListener('resize', () => {
      if (open) preview?.resize();
    });
  };

  function close(): void {
    open = false;
    if (root) root.hidden = true;
    preview?.stop();
  }

  const view: CreatorView = {
    get open() {
      return open;
    },
    show(onDone) {
      ensureDom();
      draft = loadCharacter();
      row = 0;
      done = onDone;
      open = true;
      root!.hidden = false;
      renderList();
      preview!.resize();
      preview!.set(draft);
      preview!.start();
    },
    cancel() {
      if (!open) return;
      const cb = done;
      close();
      cb(null);
    },
    key(k: MenuKey) {
      if (!open) return;
      const rows = characterRows(draft);
      if (k === 'up') row = (row - 1 + DONE + 1) % (DONE + 1);
      else if (k === 'down') row = (row + 1) % (DONE + 1);
      else if (row === DONE) {
        if (k === 'ok') {
          finish();
          return;
        }
      } else if (k === 'left' || k === 'right') change(rows[row]!.id, k === 'left' ? -1 : 1);
      else if (k === 'ok') row = (row + 1) % (DONE + 1);
      renderList();
    },
  };
  return view;
}

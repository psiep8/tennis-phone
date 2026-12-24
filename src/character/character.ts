// F10 — character creator data (pure TS, no DOM): choices, colours, URL-safe text and the rows of the TV screen.
// Skin, hair, clothes and racket colours are material tints, never new models. Saved in localStorage.
export type Sex = 'uomo' | 'donna';
export type BottomKind = 'pantaloncini' | 'gonna';
export type HeadGear = 'niente' | 'fascia' | 'cappellino';

export type Character = {
  sex: Sex;
  skin: number; // 0..5
  hair: number; // 0..4 styles for each sex
  hairColor: number; // 0..5
  shirt: number; // 0..5
  bottom: BottomKind;
  bottomColor: number; // 0..5
  shoes: number; // 0..5
  head: HeadGear;
  headColor: number; // 0..5
  racket: number; // 0..5
};

export type CharacterRowId = 'sex' | 'skin' | 'hair' | 'hairColor' | 'shirt' | 'bottom' | 'bottomColor' | 'shoes' | 'head' | 'headColor' | 'racket';
export type CharacterRow = { id: CharacterRowId; label: string; value: string };

// Six-step palettes (skin tones from light to dark; hair from black to red).
export const SKIN_COLORS = ['#f3c9a8', '#e7b48b', '#d09a6d', '#b77a4f', '#8f5b39', '#6a4229'] as const;
export const HAIR_COLORS = ['#1b1512', '#3b2a1e', '#6b4a2c', '#a8763e', '#d9b56a', '#a6452b'] as const;
export const SHIRT_COLORS = ['#1f5fd0', '#f2f2f2', '#d63a32', '#2e9e5b', '#f2c230', '#22262b'] as const;
export const BOTTOM_COLORS = ['#f2f2f2', '#223a66', '#1b1e22', '#8a8f96', '#c23b34', '#2f7a52'] as const;
export const SHOES_COLORS = ['#f4f4f4', '#1d1f22', '#2a5dc4', '#d13c34', '#e8c34a', '#3d9b5e'] as const;
export const HEAD_COLORS = ['#f2f2f2', '#1d1f22', '#2a5dc4', '#d13c34', '#f2c230', '#3d9b5e'] as const;
export const RACKET_COLORS = ['#1b6fd1', '#d43b32', '#f2c230', '#2e9e5b', '#22262b', '#f2f2f2'] as const;

export const HAIR_STYLES: Record<Sex, readonly string[]> = {
  uomo: ['Corti', 'Ricci', 'Ciuffo', 'Lunghi', 'Cresta'],
  donna: ['Raccolti', 'Coda di cavallo', 'Lunghi', 'Ricci', 'Caschetto'],
};
const HAIR_NAMES = ['Nero', 'Castano scuro', 'Castano', 'Biondo scuro', 'Biondo', 'Rosso'];
const RACKET_NAMES = ['Blu', 'Rosso', 'Giallo', 'Verde', 'Nero', 'Bianco'];
const HEAD_COLOR_NAMES = ['Bianco', 'Nero', 'Blu', 'Rosso', 'Giallo', 'Verde'];
const SHIRT_NAMES = ['Blu', 'Bianca', 'Rossa', 'Verde', 'Gialla', 'Nera'];
const BOTTOM_NAMES = ['Bianchi', 'Blu', 'Neri', 'Grigi', 'Rossi', 'Verdi'];
const SHOES_NAMES = ['Bianche', 'Nere', 'Blu', 'Rosse', 'Gialle', 'Verdi'];
const HEAD_NAMES = ['Nessuno', 'Fascia', 'Cappellino'];
const SEXES: readonly Sex[] = ['uomo', 'donna'];
const BOTTOMS: readonly BottomKind[] = ['pantaloncini', 'gonna'];
const HEADS: readonly HeadGear[] = ['niente', 'fascia', 'cappellino'];
const N6 = [0, 1, 2, 3, 4, 5];

export function defaultCharacter(): Character {
  return { sex: 'uomo', skin: 2, hair: 0, hairColor: 1, shirt: 0, bottom: 'pantaloncini', bottomColor: 0, shoes: 0, head: 'niente', headColor: 0, racket: 0 };
}

const digit = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 5 ? v : fallback);
const pick = <T>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);

/** Accepts anything (old saves, hand-edited text) and returns a valid character. */
export function sanitizeCharacter(raw: unknown): Character {
  const d = defaultCharacter();
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    sex: pick(r.sex, SEXES, d.sex),
    skin: digit(r.skin, d.skin),
    hair: digit(r.hair, d.hair),
    hairColor: digit(r.hairColor, d.hairColor),
    shirt: digit(r.shirt, d.shirt),
    bottom: pick(r.bottom, BOTTOMS, d.bottom),
    bottomColor: digit(r.bottomColor, d.bottomColor),
    shoes: digit(r.shoes, d.shoes),
    head: pick(r.head, HEADS, d.head),
    headColor: digit(r.headColor, d.headColor),
    racket: digit(r.racket, d.racket),
  };
}

/** Compact text for save and address: u|2|0|1|0|p|0|0|n|0|0 */
export function encodeCharacter(c: Character): string {
  return [
    c.sex === 'uomo' ? 'u' : 'd', c.skin, c.hair, c.hairColor, c.shirt,
    c.bottom === 'pantaloncini' ? 'p' : 'g', c.bottomColor, c.shoes,
    c.head === 'niente' ? 'n' : c.head === 'fascia' ? 'f' : 'c', c.headColor, c.racket,
  ].join('|');
}

export function decodeCharacter(text: string | null | undefined): Character | null {
  if (!text) return null;
  const p = text.split('|');
  if (p.length !== 11) return null;
  const n = (i: number): number => Number(p[i]);
  return sanitizeCharacter({
    sex: p[0] === 'u' ? 'uomo' : p[0] === 'd' ? 'donna' : null,
    skin: n(1), hair: n(2), hairColor: n(3), shirt: n(4),
    bottom: p[5] === 'p' ? 'pantaloncini' : p[5] === 'g' ? 'gonna' : null,
    bottomColor: n(6), shoes: n(7),
    head: p[8] === 'n' ? 'niente' : p[8] === 'f' ? 'fascia' : p[8] === 'c' ? 'cappellino' : null,
    headColor: n(9), racket: n(10),
  });
}

const KEY = 'tp.character';
export function loadCharacter(): Character {
  try {
    return decodeCharacter(typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null) ?? defaultCharacter();
  } catch {
    return defaultCharacter();
  }
}
export function saveCharacter(c: Character): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, encodeCharacter(sanitizeCharacter(c)));
  } catch {
    // private mode or full storage: the character still applies to this page
  }
}

export function rowValue(c: Character, id: CharacterRowId): string {
  switch (id) {
    case 'sex': return c.sex === 'uomo' ? 'Uomo' : 'Donna';
    case 'skin': return `Tono ${c.skin + 1}`;
    case 'hair': return HAIR_STYLES[c.sex][c.hair] ?? '—';
    case 'hairColor': return HAIR_NAMES[c.hairColor] ?? '—';
    case 'shirt': return SHIRT_NAMES[c.shirt] ?? '—';
    case 'bottom': return c.bottom === 'pantaloncini' ? 'Pantaloncini' : 'Gonna';
    case 'bottomColor': return BOTTOM_NAMES[c.bottomColor] ?? '—';
    case 'shoes': return SHOES_NAMES[c.shoes] ?? '—';
    case 'head': return HEAD_NAMES[HEADS.indexOf(c.head)] ?? '—';
    case 'headColor': return HEAD_COLOR_NAMES[c.headColor] ?? '—';
    case 'racket': return RACKET_NAMES[c.racket] ?? '—';
  }
}

export const CHARACTER_ROW_IDS: readonly CharacterRowId[] = ['sex', 'skin', 'hair', 'hairColor', 'shirt', 'bottom', 'bottomColor', 'shoes', 'head', 'headColor', 'racket'];
const ROW_LABELS: Record<CharacterRowId, string> = {
  sex: 'Sesso', skin: 'Carnagione', hair: 'Capelli', hairColor: 'Colore capelli', shirt: 'Maglia',
  bottom: 'Pantaloncini o gonna', bottomColor: 'Colore sotto', shoes: 'Scarpe', head: 'Fascia o cappellino', headColor: 'Colore testa', racket: 'Colore racchetta',
};
export function characterRows(c: Character): CharacterRow[] {
  return CHARACTER_ROW_IDS.map((id) => ({ id, label: ROW_LABELS[id], value: rowValue(c, id) }));
}

const cyc = <T>(order: readonly T[], cur: T, dir: 1 | -1): T => {
  const i = Math.max(0, order.indexOf(cur));
  return order[(i + dir + order.length) % order.length]!;
};

/** Change one choice to the next/previous value (wraps around). Returns a new character. */
export function cycleCharacter(c: Character, id: CharacterRowId, dir: 1 | -1): Character {
  const n = { ...c };
  switch (id) {
    case 'sex': n.sex = cyc(SEXES, c.sex, dir); break;
    case 'skin': n.skin = cyc(N6, c.skin, dir); break;
    case 'hair': n.hair = cyc(N6.slice(0, HAIR_STYLES[n.sex].length), c.hair, dir); break;
    case 'hairColor': n.hairColor = cyc(N6, c.hairColor, dir); break;
    case 'shirt': n.shirt = cyc(N6, c.shirt, dir); break;
    case 'bottom': n.bottom = cyc(BOTTOMS, c.bottom, dir); break;
    case 'bottomColor': n.bottomColor = cyc(N6, c.bottomColor, dir); break;
    case 'shoes': n.shoes = cyc(N6, c.shoes, dir); break;
    case 'head': n.head = cyc(HEADS, c.head, dir); break;
    case 'headColor': n.headColor = cyc(N6, c.headColor, dir); break;
    case 'racket': n.racket = cyc(N6, c.racket, dir); break;
  }
  return n;
}

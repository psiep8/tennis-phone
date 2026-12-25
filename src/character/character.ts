// F10 — character creator data (pure TS, no DOM): real Grab3D CC0 player models, racket colours,
// key navigation rows and the short text saved in localStorage. Real bodies and clothes, no mannequin.
export type Sex = 'uomo' | 'donna';
// skin: tinta della mano articolata (A1, moltiplica la texture della mano per avvicinarla alla carnagione del modello).
export type CharacterModel = { id: string; label: string; sex: Sex; file: string; skin?: number }; // file under public/models/
export type Character = { model: number; racket: number };
export type CharacterRowId = 'sex' | 'model' | 'racket';
export type CharacterRow = { id: CharacterRowId; label: string; value: string };

// Real rigged models from Grab3D (CC0, see assets/CREDITS.md). Same 24-bone skeleton as the game.
export const CHARACTER_MODELS: readonly CharacterModel[] = [
  { id: 'teen', label: 'Teenager', sex: 'uomo', file: 'player.glb' },
  { id: 'tee', label: 'Uomo in maglietta', sex: 'uomo', file: 'characters/man-in-tshirt.glb' },
  { id: 'boxer', label: 'Pugile', sex: 'uomo', file: 'characters/boxer.glb', skin: 0x8f6347 },
  { id: 'athlete', label: 'Atleta', sex: 'donna', file: 'opponent.glb' },
  { id: 'teen-girl', label: 'Ragazza in felpa', sex: 'donna', file: 'characters/teen-girl.glb' },
  { id: 'sweater', label: 'Donna in maglione', sex: 'donna', file: 'characters/woman-in-sweater.glb' },
];

export const RACKET_COLORS = ['#1b6fd1', '#d43b32', '#f2c230', '#2e9e5b', '#22262b', '#f2f2f2'] as const;
export const RACKET_NAMES = ['Blu', 'Rosso', 'Giallo', 'Verde', 'Nero', 'Bianco'] as const;
const SEXES: readonly Sex[] = ['uomo', 'donna'];
const N6 = [0, 1, 2, 3, 4, 5];
const SEX_LABEL: Record<Sex, string> = { uomo: 'Uomo', donna: 'Donna' };

export function defaultCharacter(): Character {
  return { model: 0, racket: 0 };
}

export function modelOf(c: Character): CharacterModel {
  return CHARACTER_MODELS[Math.max(0, Math.min(CHARACTER_MODELS.length - 1, c.model))]!;
}

/** Models of one sex, in list order. */
export function modelsFor(sex: Sex): number[] {
  const out: number[] = [];
  CHARACTER_MODELS.forEach((m, i) => {
    if (m.sex === sex) out.push(i);
  });
  return out;
}

/** Accepts anything (old saves, hand-edited text) and returns a valid character. */
export function sanitizeCharacter(raw: unknown): Character {
  const d = defaultCharacter();
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const model = typeof r.model === 'number' && Number.isInteger(r.model) && r.model >= 0 && r.model < CHARACTER_MODELS.length ? r.model : d.model;
  const racket = typeof r.racket === 'number' && Number.isInteger(r.racket) && r.racket >= 0 && r.racket <= 5 ? r.racket : d.racket;
  return { model, racket };
}

/** Compact text for save: "1|2" = model index | racket colour index. */
export function encodeCharacter(c: Character): string {
  return `${c.model}|${c.racket}`;
}

export function decodeCharacter(text: string | null | undefined): Character | null {
  if (!text) return null;
  const p = text.split('|');
  if (p.length !== 2) return null;
  const model = Number(p[0]);
  const racket = Number(p[1]);
  if (!Number.isInteger(model) || !Number.isInteger(racket) || p.some((x) => x.trim() === '')) return null;
  return sanitizeCharacter({ model, racket });
}

const KEY = 'tp.character';
/** True when the player saved a character in the F10 creator (otherwise the default realistic athlete is used). */
export function hasSavedCharacter(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}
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
  if (id === 'sex') return SEX_LABEL[modelOf(c).sex];
  if (id === 'model') return modelOf(c).label;
  return RACKET_NAMES[c.racket] ?? '—';
}

export const CHARACTER_ROW_IDS: readonly CharacterRowId[] = ['sex', 'model', 'racket'];
const ROW_LABELS: Record<CharacterRowId, string> = { sex: 'Sesso', model: 'Personaggio', racket: 'Colore racchetta' };
export function characterRows(c: Character): CharacterRow[] {
  return CHARACTER_ROW_IDS.map((id) => ({ id, label: ROW_LABELS[id], value: rowValue(c, id) }));
}

/** Change one choice to the next/previous value (wraps around). Returns a new character. */
export function cycleCharacter(c: Character, id: CharacterRowId, dir: 1 | -1): Character {
  const cur = modelOf(c);
  if (id === 'racket') {
    const i = Math.max(0, N6.indexOf(c.racket));
    return { ...c, racket: N6[(i + dir + 6) % 6]! };
  }
  if (id === 'sex') {
    const sex = SEXES[(SEXES.indexOf(cur.sex) + dir + SEXES.length) % SEXES.length]!;
    return { ...c, model: modelsFor(sex)[0]! };
  }
  const list = modelsFor(cur.sex);
  const i = Math.max(0, list.indexOf(c.model));
  return { ...c, model: list[(i + dir + list.length) % list.length]! };
}

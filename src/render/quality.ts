// Graphics quality tiers (tennis-performance skill; fields and render chain in config.ts QUALITY and post.ts):
// low 720p plain renderer with card crowd and no shadow map, medium 1080p with 1024 shadows and light N8AO,
// high 1440p with 2048 shadows, N8AO Medium, temporal AA and light bloom, ultra 2160p with 4096 shadows,
// N8AO High full resolution, temporal AA and bloom (for good PCs; never picked automatically).
// Pure helpers (no three.js) so they can be tested; the DOM control lives at the bottom of this file.
import { QUALITY, RENDER } from '../config.ts';

export type QualityTier = keyof typeof QUALITY;
export const QUALITY_TIERS: QualityTier[] = ['bassa', 'media', 'alta', 'ultra'];

export function isQuality(s: string): s is QualityTier {
  return s === 'bassa' || s === 'media' || s === 'alta' || s === 'ultra';
}

/** Tier picked from the measured frame rate when the user did not force one (never ultra: picked by hand). */
export function pickQuality(fps: number): QualityTier {
  if (fps >= 55) return 'alta';
  if (fps >= 36) return 'media';
  return 'bassa';
}

/** Render pixel ratio for a tier: capped by the device, RENDER.pixelRatioCap and the tier resolution height. */
export function pixelRatioFor(tier: QualityTier, devicePixelRatio: number, viewHeight: number): number {
  const heightCap = QUALITY[tier].resHeight / Math.max(1, viewHeight);
  return Math.max(0.5, Math.min(devicePixelRatio || 1, RENDER.pixelRatioCap, heightCap));
}

export type QualityControl = {
  tick(frameDt: number): void;
  set(tier: QualityTier): void;
  /** Back to the automatic pick: the next measured frames choose the tier again (menu choice «Auto»). */
  autoPick(): void;
  cycle(): void;
  readonly current: QualityTier;
  readonly auto: boolean;
};

const WARMUP = 20; // frames skipped while shaders compile and models upload
const SAMPLE = 120; // frames measured for the automatic choice (~2 s at 60 fps)

/**
 * Quality button + key Q + automatic choice from frame time.
 * `forced` comes from ?qualita=...; when null the tier starts at "media" and is re-picked after the measurement.
 */
export function createQualityControl(forced: QualityTier | null, onChange: (tier: QualityTier) => void): QualityControl {
  const button = document.querySelector<HTMLButtonElement>('#quality-btn');
  let current: QualityTier = forced ?? 'media';
  let auto = forced === null;
  let label = auto ? 'Qualità: auto' : `Qualità: ${current}`;
  let done = forced !== null;
  let frames = 0;
  let total = 0;

  const apply = (tier: QualityTier, isAuto: boolean, text: string): void => {
    current = tier;
    auto = isAuto;
    label = text;
    if (button) {
      button.textContent = label;
      button.dataset.tier = tier;
      button.dataset.auto = String(isAuto);
    }
    onChange(tier);
  };

  function cycle(): void {
    const next = QUALITY_TIERS[(QUALITY_TIERS.indexOf(current) + 1) % QUALITY_TIERS.length]!;
    apply(next, false, `Qualità: ${next}`);
  }

  button?.addEventListener('click', cycle);
  window.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null;
    const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    if (!e.repeat && !typing && e.code === 'KeyQ') cycle();
  });

  const tick = (dt: number): void => {
    if (done || document.hidden || dt <= 0) return;
    frames++;
    if (frames <= WARMUP) return;
    total += dt;
    if (frames < WARMUP + SAMPLE) return;
    done = true;
    const best = pickQuality(SAMPLE / total);
    apply(best, true, `Qualità: auto (${best})`); // always show the measured tier, even when it is already 'media'
  };

  apply(current, auto, label);
  return {
    tick,
    set: (tier) => apply(tier, false, `Qualità: ${tier}`),
    autoPick: () => {
      done = false;
      frames = 0;
      total = 0;
      apply('media', true, 'Qualità: auto');
    },
    cycle,
    get current() {
      return current;
    },
    get auto() {
      return auto;
    },
  };
}

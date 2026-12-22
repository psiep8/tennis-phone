// DeviceMotion access for the controller page (thin DOM wrapper around the sensor events).
export type MotionSampleRaw = {
  ax: number;
  ay: number;
  az: number;
  rx: number;
  ry: number;
  rz: number;
};

export type MotionListener = { stop(): void };
export type MotionPermission = 'granted' | 'denied' | 'unsupported';

type MotionEventStatic = { requestPermission?: () => Promise<'granted' | 'denied'> };

export function motionSupported(): boolean {
  return typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
}

/** Must be called inside a user tap: iOS shows a permission prompt, Android usually has none. Needs HTTPS. */
export async function requestMotionPermission(): Promise<MotionPermission> {
  if (!motionSupported()) return 'unsupported';
  const DME = window.DeviceMotionEvent as unknown as MotionEventStatic;
  if (typeof DME.requestPermission === 'function') {
    try {
      return await DME.requestPermission();
    } catch {
      return 'denied';
    }
  }
  return 'granted';
}

/** Listen to devicemotion and hand over acceleration (m/s^2) and rotation rate (deg/s) in device axes. */
export function listenMotion(onMotion: (m: MotionSampleRaw) => void): MotionListener {
  const handler = (e: DeviceMotionEvent): void => {
    const rr = e.rotationRate;
    const a = e.accelerationIncludingGravity ?? e.acceleration;
    if (!rr || !a) return;
    // W3C axes: rotation alpha = around z, beta = around x, gamma = around y.
    // We expose rx along device x, ry along device y, rz along device z.
    const rx = rr.beta ?? 0;
    const ry = rr.gamma ?? 0;
    const rz = rr.alpha ?? 0;
    onMotion({ ax: a.x ?? 0, ay: a.y ?? 0, az: a.z ?? 0, rx, ry, rz });
  };
  window.addEventListener('devicemotion', handler);
  return { stop: () => window.removeEventListener('devicemotion', handler) };
}

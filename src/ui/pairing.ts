// PC pairing panel: QR code with the controller URL, room code and link status.
// When the phone connects the panel folds into a small pill; it opens again if the phone drops.
import { toCanvas } from 'qrcode';

export type PairingStatus = {
  state: 'starting' | 'waiting' | 'connected' | 'unavailable';
  room: string;
  controllerUrl: string;
  phones: number;
  slot: number | null;
  message: string;
};

export type Pairing = {
  update(status: PairingStatus): void;
  dispose(): void;
};

export function createPairing(): Pairing {
  const root = document.querySelector<HTMLElement>('#pair')!;
  const toggle = document.querySelector<HTMLButtonElement>('#pair-toggle')!;
  const title = document.querySelector<HTMLElement>('#pair-title')!;
  const qr = document.querySelector<HTMLCanvasElement>('#qr')!;
  const urlEl = document.querySelector<HTMLElement>('#pair-url')!;
  const codeEl = document.querySelector<HTMLElement>('#pair-code-value')!;
  const statusEl = document.querySelector<HTMLElement>('#pair-status')!;

  let lastUrl = '';
  let connected = false;
  let userCollapsed = false;
  let collapseTimer: ReturnType<typeof setTimeout> | null = null;

  const setCollapsed = (collapsed: boolean): void => {
    root.classList.toggle('collapsed', collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
  };

  const onClick = (): void => {
    const collapsed = root.classList.contains('collapsed');
    if (collapseTimer) {
      clearTimeout(collapseTimer);
      collapseTimer = null;
    }
    if (collapsed) {
      userCollapsed = false;
      setCollapsed(false);
    } else {
      userCollapsed = true;
      setCollapsed(true);
    }
  };
  toggle.addEventListener('click', onClick);

  return {
    update(status) {
      root.dataset.state = status.state;
      statusEl.textContent = status.message;
      if (status.controllerUrl !== lastUrl) {
        lastUrl = status.controllerUrl;
        urlEl.textContent = status.controllerUrl;
        codeEl.textContent = status.room;
        void Promise.resolve(
          toCanvas(qr, status.controllerUrl, {
            width: 200,
            margin: 1,
            errorCorrectionLevel: 'M',
            color: { dark: '#0b1220', light: '#ffffff' },
          }),
        ).catch(() => {
          /* QR stays blank; the URL and code are still shown */
        });
      }

      const nowConnected = status.state === 'connected';
      if (nowConnected && !connected) {
        // Just paired: show the confirmation for a moment, then fold the panel into a pill.
        connected = true;
        userCollapsed = false;
        setCollapsed(false);
        title.textContent = status.phones > 1 ? `${status.phones} telefoni collegati` : `Posto ${(status.slot ?? 0) + 1} collegato`;
        collapseTimer = setTimeout(() => {
          collapseTimer = null;
          if (!userCollapsed) setCollapsed(true);
        }, 2200);
      } else if (!nowConnected && connected) {
        // Phone lost: show the QR again so it can reconnect (the same phone gets its slot back).
        connected = false;
        if (collapseTimer) {
          clearTimeout(collapseTimer);
          collapseTimer = null;
        }
        title.textContent = 'Telefono';
        setCollapsed(false);
      } else if (nowConnected) {
        title.textContent = status.phones > 1 ? `${status.phones} telefoni collegati` : `Posto ${(status.slot ?? 0) + 1} collegato`;
      }
    },
    dispose() {
      toggle.removeEventListener('click', onClick);
      if (collapseTimer) clearTimeout(collapseTimer);
      collapseTimer = null;
    },
  };
}

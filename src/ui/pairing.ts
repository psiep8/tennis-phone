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
  /** While shown (automatic phone pause open) the panel stays open with the QR and never folds by itself. */
  hold(show: boolean): void;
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
  let lastPhones = 0; // phones connected on the previous update
  let userCollapsed = false;
  let held = false; // phone pause open: keep the QR on screen for the missing phone
  let collapseTimer: ReturnType<typeof setTimeout> | null = null;

  const setCollapsed = (collapsed: boolean): void => {
    root.classList.toggle('collapsed', collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
  };

  const stopFold = (): void => {
    if (collapseTimer) clearTimeout(collapseTimer);
    collapseTimer = null;
  };

  /** Show the panel (QR visible); foldAfter: hide it again into a pill after a short confirmation. */
  const openPanel = (foldAfter: boolean): void => {
    stopFold();
    userCollapsed = false;
    setCollapsed(false);
    if (!foldAfter || held) return;
    collapseTimer = setTimeout(() => {
      collapseTimer = null;
      if (!userCollapsed) setCollapsed(true);
    }, 2200);
  };

  const onClick = (): void => {
    const collapsed = root.classList.contains('collapsed');
    stopFold();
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
      const count = nowConnected ? status.phones : 0;
      if (nowConnected && !connected) {
        // Just paired: show the confirmation for a moment, then fold the panel into a pill.
        connected = true;
        title.textContent = status.phones > 1 ? `${status.phones} telefoni collegati` : `Posto ${(status.slot ?? 0) + 1} collegato`;
        openPanel(true);
      } else if (!nowConnected && connected) {
        // Phone lost: show the QR again so it can reconnect (the same phone gets its slot back).
        connected = false;
        stopFold();
        title.textContent = 'Telefono';
        setCollapsed(false);
      } else if (nowConnected) {
        title.textContent = status.phones > 1 ? `${status.phones} telefoni collegati` : `Posto ${(status.slot ?? 0) + 1} collegato`;
        // One of two phones dropped: keep the QR open until it comes back; when it is back, fold after a moment.
        if (count < lastPhones) openPanel(false);
        else if (count > lastPhones) openPanel(true);
      }
      lastPhones = count;
    },
    hold(show) {
      held = show;
      if (show) openPanel(false);
      else if (connected && !userCollapsed) openPanel(true); // back to normal: confirm, then fold into the pill
    },
    dispose() {
      toggle.removeEventListener('click', onClick);
      stopFold();
    },
  };
}

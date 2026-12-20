const STATE_KEY = 'vedurgluggiOverlay';

export interface OverlayHistoryLike {
  state: unknown;
  pushState: (data: unknown, unused: string) => void;
  back: () => void;
}

interface OverlayEntry {
  id: string;
  token: number;
  close: () => void;
}

export interface OverlayController {
  push: (id: string, close: () => void) => number;
  release: (token: number) => void;
  handlePop: () => void;
  depth: () => number;
}

export function overlayStateId(state: unknown): string | null {
  if (!state || typeof state !== 'object') return null;
  const id = (state as Record<string, unknown>)[STATE_KEY];
  return typeof id === 'string' ? id : null;
}

export function createOverlayController(
  history: OverlayHistoryLike,
  schedule: (fn: () => void) => void,
): OverlayController {
  const stack: OverlayEntry[] = [];
  let seq = 0;
  let ignorePop = 0;
  let pendingBack = 0;
  let scheduled = false;

  function flushBack() {
    scheduled = false;
    const count = pendingBack;
    pendingBack = 0;
    if (!count) return;
    if (!overlayStateId(history.state)) return;
    ignorePop += count;
    for (let i = 0; i < count; i += 1) history.back();
  }

  function scheduleBack() {
    pendingBack += 1;
    if (scheduled) return;
    scheduled = true;
    schedule(flushBack);
  }

  return {
    push(id, close) {
      pendingBack = 0;
      const token = ++seq;
      stack.push({ id, token, close });
      history.pushState({ [STATE_KEY]: id, token }, '');
      return token;
    },
    release(token) {
      const index = stack.findIndex((item) => item.token === token);
      if (index < 0) return;
      stack.splice(index, 1);
      scheduleBack();
    },
    handlePop() {
      if (ignorePop > 0) {
        ignorePop -= 1;
        return;
      }
      const top = stack.pop();
      top?.close();
    },
    depth() {
      return stack.length;
    },
  };
}

let controller: OverlayController | null = null;
let listening = false;

function browserController(): OverlayController | null {
  if (typeof window === 'undefined') return null;
  if (!controller) {
    controller = createOverlayController(window.history, (fn) => {
      window.setTimeout(fn, 0);
    });
  }
  if (!listening) {
    listening = true;
    window.addEventListener('popstate', () => controller?.handlePop());
  }
  return controller;
}

export function pushOverlay(id: string, close: () => void): number {
  return browserController()?.push(id, close) ?? 0;
}

export function releaseOverlay(token: number): void {
  if (!token) return;
  browserController()?.release(token);
}

import { describe, expect, it } from 'vitest';
import { createOverlayController, overlayStateId, type OverlayHistoryLike } from './overlayHistory';

function fakeHistory() {
  const stack: unknown[] = [null];
  let index = 0;
  const history: OverlayHistoryLike & { onPop?: () => void } = {
    get state() {
      return stack[index];
    },
    pushState(data) {
      stack.splice(index + 1);
      stack.push(data);
      index += 1;
    },
    back() {
      if (index > 0) index -= 1;
      history.onPop?.();
    },
  };
  return history;
}

describe('overlay history', () => {
  it('closes the top overlay when the browser goes back', () => {
    const history = fakeHistory();
    const closed: string[] = [];
    const pending: Array<() => void> = [];
    const overlays = createOverlayController(history, (fn) => pending.push(fn));
    history.onPop = () => overlays.handlePop();

    overlays.push('detail', () => closed.push('detail'));
    expect(overlayStateId(history.state)).toBe('detail');
    history.back();
    expect(closed).toEqual(['detail']);
    expect(overlays.depth()).toBe(0);
  });

  it('closes nested overlays one at a time', () => {
    const history = fakeHistory();
    const closed: string[] = [];
    const overlays = createOverlayController(history, () => undefined);
    history.onPop = () => overlays.handlePop();

    overlays.push('popup', () => closed.push('popup'));
    overlays.push('lightbox', () => closed.push('lightbox'));
    history.back();
    expect(closed).toEqual(['lightbox']);
    expect(overlays.depth()).toBe(1);
    history.back();
    expect(closed).toEqual(['lightbox', 'popup']);
  });

  it('does not treat a Loka close as a second back navigation', () => {
    const history = fakeHistory();
    const closed: string[] = [];
    const pending: Array<() => void> = [];
    const overlays = createOverlayController(history, (fn) => pending.push(fn));
    history.onPop = () => overlays.handlePop();

    const token = overlays.push('settings', () => closed.push('settings'));
    overlays.release(token);
    pending.splice(0).forEach((fn) => fn());
    expect(closed).toEqual([]);
    expect(overlayStateId(history.state)).toBeNull();
  });

  it('cancels a scheduled history pop when the overlay remounts', () => {
    const history = fakeHistory();
    const pending: Array<() => void> = [];
    const overlays = createOverlayController(history, (fn) => pending.push(fn));
    history.onPop = () => overlays.handlePop();

    const first = overlays.push('pix', () => undefined);
    overlays.release(first);
    overlays.push('pix', () => undefined);
    pending.splice(0).forEach((fn) => fn());
    expect(overlayStateId(history.state)).toBe('pix');
    expect(overlays.depth()).toBe(1);
  });
});

/**
 * Touch handling for the built-in keyboard on the website, made to feel like a phone's own keyboard.
 * The whole board listens to the fingers itself (instead of each key on its own), so it can:
 * - light the key and show the letter in a bubble above it the moment a finger lands;
 * - pick the nearest key for a touch that lands just outside one (between rows, at the board's edge);
 * - follow the finger: slide to another key to correct, or off the keyboard to type nothing;
 * - type on lift, and type a key at once when a second finger lands before the first lifts, so fast
 *   two-thumb typing never drops or swaps letters;
 * - ignore what is not a deliberate tap: a palm or a large part of the hand, a touch the browser takes
 *   over (a scroll or a system gesture), and the click a browser sends after a touch it already handled.
 * Phone apps keep the platform's own touch handling (see Key in gurbani-keyboard.tsx).
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';

export interface KeyActions {
  onPress: () => void;
  /** Called once the key has been held; the key then types nothing when lifted where it was held. */
  onLongPress?: () => void;
  /** Called when a held key is let go (delete stops repeating). */
  onRelease?: () => void;
  /** Shown magnified above the key while it is touched. */
  preview?: { text: string; fontFamily: string };
}

export interface KeyPreview {
  text: string;
  fontFamily: string;
  /** The key's visible box, relative to the board. */
  left: number;
  top: number;
  width: number;
}

interface KeyTouchApi {
  pressed: ReadonlySet<string>;
  register: (id: string, actions: KeyActions) => () => void;
  /** True for a click that only repeats a touch the board already handled. */
  isEchoOfTouch: () => boolean;
}

interface TrackedTouch {
  keyId: string | null;
  /** The key that has been held long enough for its long-press action. */
  heldKeyId: string | null;
  timer?: ReturnType<typeof setTimeout>;
}

/** A touch this far outside every key still picks the nearest one. */
const EDGE_SLACK_PX = 14;
/** A contact wider than this is a palm or the side of a hand, not a fingertip. */
const PALM_WIDTH_PX = 60;
/** Browsers send a click after a touch; one this soon after the board handled a touch is ignored. */
const ECHO_CLICK_MS = 800;
export const KEY_ID_ATTRIBUTE = 'data-kbkey';

const KeyTouchContext = createContext<KeyTouchApi | null>(null);
export const KeyTouchProvider = KeyTouchContext.Provider;

/** The board's touch API, or null on phone apps (where keys use the platform's touch handling). */
export function useKeyTouch(): KeyTouchApi | null {
  return useContext(KeyTouchContext);
}

/** Registers a key's actions with the board for as long as the key is shown (the latest ones are used). */
export function useRegisterKey(id: string, actions: KeyActions): void {
  const api = useKeyTouch();
  const latest = useRef(actions);
  useLayoutEffect(() => {
    latest.current = actions;
  });
  useLayoutEffect(() => {
    if (!api) return undefined;
    return api.register(id, {
      onPress: () => latest.current.onPress(),
      get onLongPress() {
        return latest.current.onLongPress;
      },
      get onRelease() {
        return latest.current.onRelease;
      },
      get preview() {
        return latest.current.preview;
      },
    });
  }, [api, id]);
}

function distanceToRect(x: number, y: number, rect: DOMRect): number {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return Math.hypot(dx, dy);
}

/** The key element under the point, or the nearest one within EDGE_SLACK_PX. */
function keyAt(board: HTMLElement, x: number, y: number): HTMLElement | null {
  const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>(`[${KEY_ID_ATTRIBUTE}]`);
  if (hit && board.contains(hit)) return hit;
  let nearest: HTMLElement | null = null;
  let best = EDGE_SLACK_PX;
  board.querySelectorAll<HTMLElement>(`[${KEY_ID_ATTRIBUTE}]`).forEach((el) => {
    const d = distanceToRect(x, y, el.getBoundingClientRect());
    if (d <= best) {
      best = d;
      nearest = el;
    }
  });
  return nearest;
}

/** The visible key inside a key's touch cell, relative to the board, for the preview bubble. */
function previewBox(board: HTMLElement, cell: HTMLElement): Pick<KeyPreview, 'left' | 'top' | 'width'> {
  const visible = (cell.firstElementChild as HTMLElement | null) ?? cell;
  const b = board.getBoundingClientRect();
  const r = visible.getBoundingClientRect();
  return { left: r.left - b.left, top: r.top - b.top, width: r.width };
}

/** Wires the board's fingers to its keys; returns the API for the keys and the bubble to draw. */
export function useBoardTouch(boardRef: RefObject<unknown>, longPressMs: number): { api: KeyTouchApi; preview: KeyPreview | null } {
  const keys = useRef(new Map<string, KeyActions>());
  const touches = useRef(new Map<number, TrackedTouch>());
  const lastTouchAt = useRef(0);
  const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set());
  const [preview, setPreview] = useState<KeyPreview | null>(null);

  const register = useCallback((id: string, actions: KeyActions) => {
    keys.current.set(id, actions);
    return () => {
      if (keys.current.get(id) === actions) keys.current.delete(id);
    };
  }, []);

  useEffect(() => {
    const board = boardRef.current as unknown as HTMLElement | null;
    if (!board || typeof board.addEventListener !== 'function') return undefined;

    const show = (cell: HTMLElement | null) => {
      setPressed(new Set([...touches.current.values()].map((t) => t.keyId).filter((id): id is string => id !== null)));
      const id = cell?.getAttribute(KEY_ID_ATTRIBUTE);
      const touch = [...touches.current.values()].find((t) => t.keyId === id);
      const look = id ? keys.current.get(id)?.preview : undefined;
      setPreview(cell && look && touch && touch.heldKeyId !== id ? { ...look, ...previewBox(board, cell) } : null);
    };

    const startHold = (touch: TrackedTouch) => {
      clearTimeout(touch.timer);
      const id = touch.keyId;
      const actions = id ? keys.current.get(id) : undefined;
      if (!id || !actions?.onLongPress) return;
      touch.timer = setTimeout(() => {
        touch.heldKeyId = id;
        actions.onLongPress?.();
        setPreview(null);
      }, longPressMs);
    };

    /** Ends a touch: types the key under the finger unless it was held there, or the touch was dropped. */
    const finish = (pointerId: number, shouldType: boolean) => {
      const touch = touches.current.get(pointerId);
      if (!touch) return;
      touches.current.delete(pointerId);
      clearTimeout(touch.timer);
      if (touch.heldKeyId) keys.current.get(touch.heldKeyId)?.onRelease?.();
      if (shouldType && touch.keyId && touch.keyId !== touch.heldKeyId) keys.current.get(touch.keyId)?.onPress();
      lastTouchAt.current = Date.now();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType === 'touch' && Math.max(e.width, e.height) > PALM_WIDTH_PX) return;
      const cell = keyAt(board, e.clientX, e.clientY);
      // keep the search box focused, and stop text selection and the page from scrolling
      e.preventDefault();
      if (!cell) return;
      // a second finger landed: the first one's key is typed now, so fast typing keeps its order
      [...touches.current.keys()].forEach((id) => finish(id, true));
      try {
        // keep getting this finger's moves and lift even when it slides off the keyboard
        board.setPointerCapture(e.pointerId);
      } catch {
        // not capturable (already lifted): its lift still reaches the board
      }
      const touch: TrackedTouch = { keyId: cell.getAttribute(KEY_ID_ATTRIBUTE), heldKeyId: null };
      touches.current.set(e.pointerId, touch);
      lastTouchAt.current = Date.now();
      startHold(touch);
      show(cell);
    };

    const onMove = (e: PointerEvent) => {
      const touch = touches.current.get(e.pointerId);
      if (!touch) return;
      const cell = keyAt(board, e.clientX, e.clientY);
      const id = cell?.getAttribute(KEY_ID_ATTRIBUTE) ?? null;
      if (id === touch.keyId) return;
      touch.keyId = id;
      // a held delete stops once the finger leaves it; a held letter keeps its strip of extras open
      if (touch.heldKeyId && keys.current.get(touch.heldKeyId)?.onRelease) {
        keys.current.get(touch.heldKeyId)?.onRelease?.();
        touch.heldKeyId = null;
      }
      if (!touch.heldKeyId) startHold(touch);
      else clearTimeout(touch.timer);
      show(cell);
    };

    const onUp = (e: PointerEvent) => {
      if (!touches.current.has(e.pointerId)) return;
      finish(e.pointerId, true);
      show(null);
    };

    const onCancel = (e: PointerEvent) => {
      if (!touches.current.has(e.pointerId)) return;
      finish(e.pointerId, false);
      show(null);
    };

    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onCancel);
    const tracked = touches.current;
    return () => {
      board.removeEventListener('pointerdown', onDown);
      board.removeEventListener('pointermove', onMove);
      board.removeEventListener('pointerup', onUp);
      board.removeEventListener('pointercancel', onCancel);
      tracked.forEach((t) => clearTimeout(t.timer));
      tracked.clear();
    };
  }, [boardRef, longPressMs]);

  const api = useMemo<KeyTouchApi>(
    () => ({ pressed, register, isEchoOfTouch: () => Date.now() - lastTouchAt.current < ECHO_CLICK_MS }),
    [pressed, register],
  );
  return { api, preview };
}

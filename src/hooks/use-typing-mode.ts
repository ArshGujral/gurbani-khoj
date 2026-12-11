/**
 * Whether the built-in Gurbani keyboard is open. The tab bar hides while it is, so the keyboard's
 * bottom row is not stacked right above the tabs (one mis-tap away from leaving the page).
 */
import { useEffect, useSyncExternalStore } from 'react';

let isTyping = false;
const listeners = new Set<() => void>();

function setTyping(next: boolean) {
  if (next === isTyping) return;
  isTyping = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while a screen has the built-in keyboard open. */
export function useIsTyping(): boolean {
  return useSyncExternalStore(subscribe, () => isTyping, () => false);
}

/** Reports the built-in keyboard as open while `isOpen` is true and the caller is mounted. */
export function useReportTyping(isOpen: boolean) {
  useEffect(() => {
    setTyping(isOpen);
    return () => setTyping(false);
  }, [isOpen]);
}

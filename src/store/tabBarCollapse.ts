import { useSyncExternalStore } from 'react';

/**
 * Collapsed/expanded state of the global floating tab bar (used by AdBooks so
 * the footer tucks into a compact button on the right side while scrolling).
 */
let collapsed = false;
const listeners = new Set<() => void>();

export function setTabBarCollapsed(next: boolean) {
  if (collapsed === next) return;
  collapsed = next;
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export const useTabBarCollapsed = () =>
  useSyncExternalStore(
    subscribe,
    () => collapsed,
    () => false,
  );

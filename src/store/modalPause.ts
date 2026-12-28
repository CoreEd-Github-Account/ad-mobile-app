import { useEffect, useSyncExternalStore } from 'react';

/**
 * Ref-counted count of currently open native/overlay modals (SideDrawer, BottomSheet,
 * CenterModal, AvatarCropper). Kept outside React state so opening a modal only
 * re-renders background subscribers that need to pause timers, sensors, or loops.
 */
let openCount = 0;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function registerModalOpen(): () => void {
  openCount += 1;
  if (openCount === 1) notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    openCount = Math.max(0, openCount - 1);
    if (openCount === 0) notify();
  };
}

/** Registers this modal as open while `visible` is true so background screens pause. */
export function useRegisterModalPause(visible: boolean) {
  useEffect(() => {
    if (!visible) return;
    return registerModalOpen();
  }, [visible]);
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export const useAnyModalOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => openCount > 0,
    () => false,
  );

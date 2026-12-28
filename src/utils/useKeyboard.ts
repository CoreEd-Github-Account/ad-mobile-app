import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';

export interface KeyboardState {
  visible: boolean;
  /** Keyboard height in px (0 when hidden). */
  height: number;
  /** Screen y of the keyboard's top edge (0 when hidden). */
  top: number;
}

const HIDDEN: KeyboardState = { visible: false, height: 0, top: 0 };

/** Tracks the on-screen keyboard (no-op on web, where RN fires no keyboard events). */
export function useKeyboard(): KeyboardState {
  const [state, setState] = useState<KeyboardState>(HIDDEN);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (e) => {
      setState({
        visible: true,
        height: e.endCoordinates.height,
        top: e.endCoordinates.screenY ?? 0,
      });
    });
    const hide = Keyboard.addListener(hideEvent, () => setState(HIDDEN));
    // iOS can skip `keyboardWillHide` (interactive dismiss, sheets / alerts opening, app switching),
    // which left the floating tab bar hidden for good. Also listen to the did-hide and frame-change
    // events and treat a keyboard whose top is at / below the screen bottom as hidden.
    const didHide = Keyboard.addListener('keyboardDidHide', () => setState(HIDDEN));
    const frame =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardWillChangeFrame', (e) => {
            const screenH = Dimensions.get('screen').height;
            if (e.endCoordinates.height <= 0 || e.endCoordinates.screenY >= screenH - 1) {
              setState(HIDDEN);
            }
          })
        : null;
    return () => {
      show.remove();
      hide.remove();
      didHide.remove();
      frame?.remove();
    };
  }, []);

  return state;
}

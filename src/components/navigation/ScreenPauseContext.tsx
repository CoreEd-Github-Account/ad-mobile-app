import React, { createContext, useContext } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

/** True inside a screen subtree covered by a modal or another screen on top. */
const ScreenPauseContext = createContext(false);

export const ScreenPauseProvider = ScreenPauseContext.Provider;

export const useIsScreenPaused = () => useContext(ScreenPauseContext);

export interface PauseableLayerProps {
  paused: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Wraps a stacked screen layer so that while it is covered by a modal or another page:
 * - descendants receive `useIsScreenPaused() === true` (timers, sensors, loops, back handlers pause)
 * - touches, gestures, and accessibility focus cannot reach it
 */
export const PauseableLayer: React.FC<PauseableLayerProps> = ({ paused, style, children }) => (
  <ScreenPauseProvider value={paused}>
    <View
      style={style}
      pointerEvents={paused ? 'none' : 'auto'}
      accessibilityElementsHidden={paused}
      importantForAccessibility={paused ? 'no-hide-descendants' : 'auto'}>
      {children}
    </View>
  </ScreenPauseProvider>
);

import { useAppTheme } from '@/theme/useAppTheme';
import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import { AnimationPresets, Shadows } from '@/constants/theme';
import { ScreenPauseProvider } from './ScreenPauseContext';
import { useRegisterModalPause } from '@/store/modalPause';

export interface SideDrawerProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Left-edge drawer in a Modal. One shared value (`x`) drives the panel, the scrim and
 * drag-to-close, so opening, closing and dragging are a single continuous UI-thread motion.
 * Android hardware back closes it (Modal's onRequestClose) before any screen-level back handler.
 */
export const SideDrawer: React.FC<SideDrawerProps> = ({ visible, onClose, children }) => {
  const { width: winW } = useWindowDimensions();
  const panelW = Math.min(Math.round(winW * 0.8), 340);
  const reduceMotion = useReducedMotion();
  useRegisterModalPause(visible);
  const [modalOpen, setModalOpen] = useState(visible);
  const [hwLayer, setHwLayer] = useState(false);
  const mountedRef = useRef(visible);
  const theme = useAppTheme();
  const x = useSharedValue(-panelW);
  const rawDragX = useSharedValue(0);
  const crossedThreshold = useSharedValue(0);

  const fireDetentHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  useEffect(() => {
    cancelAnimation(x);
    if (visible) {
      mountedRef.current = true;
      rawDragX.value = 0;
      crossedThreshold.value = 0;
      setModalOpen(true);
      if (Platform.OS === 'android') setHwLayer(true);
      // Mounting the Modal + menu tree blocks the JS thread for a few frames. Start the slide only
      // once it has painted, otherwise the spring's first frames are skipped and it looks like lag.
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          x.value = reduceMotion
            ? withTiming(0, { duration: 160 }, (finished) => {
                'worklet';
                if (finished && Platform.OS === 'android') scheduleOnRN(setHwLayer, false);
              })
            : withSpring(0, AnimationPresets.gentleSpring, (finished) => {
                'worklet';
                if (finished && Platform.OS === 'android') scheduleOnRN(setHwLayer, false);
              });
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    } else if (mountedRef.current) {
      mountedRef.current = false;
      rawDragX.value = 0;
      crossedThreshold.value = 0;
      if (Platform.OS === 'android') setHwLayer(true);
      x.value = withTiming(
        -panelW,
        { duration: reduceMotion ? 140 : 220, easing: Easing.bezier(0.32, 0, 0.67, 0) },
        (finished) => {
          'worklet';
          if (finished) {
            if (Platform.OS === 'android') scheduleOnRN(setHwLayer, false);
            scheduleOnRN(setModalOpen, false);
          }
        }
      );
    }
  }, [visible, reduceMotion, panelW, x, rawDragX, crossedThreshold]);

  const pan = usePanGesture({
    activeOffsetX: -10,
    failOffsetY: [-20, 20],
    onUpdate: (e) => {
      'worklet';
      const nextRaw = rawDragX.value + e.changeX;
      rawDragX.value = nextRaw;
      const mapped = nextRaw <= 0 ? nextRaw : Math.pow(nextRaw, 0.68) * 0.7;
      x.value = mapped;
      const armed = mapped < -panelW * 0.3 ? 1 : 0;
      if (armed !== crossedThreshold.value) {
        crossedThreshold.value = armed;
        scheduleOnRN(fireDetentHaptic);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      rawDragX.value = 0;
      crossedThreshold.value = 0;
      if (x.value < -panelW * 0.3 || e.velocityX < -600) {
        scheduleOnRN(fireDetentHaptic);
        scheduleOnRN(onClose);
      } else {
        x.value = withSpring(0, AnimationPresets.spring);
      }
    },
  });

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [-panelW, 0], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Modal
      visible={modalOpen}
      transparent
      hardwareAccelerated
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            renderToHardwareTextureAndroid={Platform.OS === 'android' && hwLayer}
            style={[styles.panel, { width: panelW, backgroundColor: theme.surface }, panelStyle]}>
            <View style={styles.panelClip}>
              <DrawerGestureContext.Provider value={pan}>
                <ScreenPauseProvider value={false}>{children}</ScreenPauseProvider>
              </DrawerGestureContext.Provider>
            </View>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
};

/** The drawer's own swipe-to-close gesture, so inner draggable controls can `block` it. */
export const DrawerGestureContext = createContext<any>(undefined);

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrim: {
    backgroundColor: 'rgba(15, 10, 12, 0.5)',
  },
  // shadow on the outer view; the inner view clips the rounded corners
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: '#FFFFFF', // light default; the live theme colour is applied inline
    ...Shadows.modal,
  },
  panelClip: {
    flex: 1,
    overflow: 'hidden',
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
  },
});

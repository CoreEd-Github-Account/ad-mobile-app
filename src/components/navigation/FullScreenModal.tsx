import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BlurView } from 'expo-blur';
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
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimationPresets } from '@/constants/theme';
import { useAppTheme } from '@/theme/useAppTheme';
import { ScreenPauseProvider } from './ScreenPauseContext';

/** Where a "bubble" modal grows out of: the horizontal centre and the distance from the bottom edge. */
export interface ModalOrigin {
  x: number;
  bottom: number;
}

export interface FullScreenModalProps {
  visible: boolean;
  /** Called when the user dismisses it (drag down on the top edge). The parent then sets `visible` to false. */
  onRequestClose: () => void;
  /**
   * Opens as a bubble that grows out of this point (e.g. a tab bar icon) and shrinks back into it
   * on close. Without it the modal slides up from the bottom.
   */
  origin?: ModalOrigin | null;
  /** `false`: appear in place with no animation (used when coming back to a page that is already showing). */
  animateIn?: boolean;
  /** Fires once the open animation has finished and the modal fully covers the screen. */
  onOpened?: () => void;
  /** Fires once the close animation has finished and the modal is unmounted. */
  onClosed?: () => void;
  /** True while another page is stacked above this modal: pauses its content and blocks touches. */
  paused?: boolean;
  backgroundColor?: string;
  children: React.ReactNode;
}

/** Diameter of the bubble at the start of the open animation (about the size of a tab icon chip). */
const BUBBLE_D = 46;
/** Gap left around the open modal so the blurred app shows at the sides and top (off-canvas look). */
const TOP_INSET = 56;
/** Half the tab bar height: the modal's bottom edge ends at the bar's vertical centre so the two merge. */
const BAR_HALF = 30;
/** Drag distance past which releasing dismisses the modal (triggers a light detent haptic). */
const DISMISS_DISTANCE = 110;
/** Upward rubber-band curve so pulling above rest resists organically instead of hitting a wall. */
const rubberBandUp = (raw: number) => {
  'worklet';
  return raw >= 0 ? raw : -Math.pow(-raw, 0.72) * 0.9;
};
const IS_ANDROID = Platform.OS === 'android';
/** Side gap = the floating tab bar's own side margin, so the card is exactly as wide as the bar. */
const sideFor = (W: number) => {
  'worklet';
  return (W - Math.min(W - 40, 380)) / 2;
};

/** Box of the modal for progress `p` (0 = bubble at the origin, 1 = full screen). Worklet-safe. */
const boxFor = (p: number, W: number, H: number, ox: number, oy: number, bi: number) => {
  'worklet';
  // final rest rect: inset from the sides and top (the blurred app shows around it), flush with the bottom
  const side = sideFor(W);
  const fw = W - side * 2;
  const fh = H - TOP_INSET - bi;
  const w = BUBBLE_D + (fw - BUBBLE_D) * p;
  const h = BUBBLE_D + (fh - BUBBLE_D) * p;
  const cx = ox + (side + fw / 2 - ox) * p;
  const cy = oy + (TOP_INSET + fh / 2 - oy) * p;
  return { w, h, left: cx - w / 2, top: cy - h / 2 };
};

/**
 * Full-screen modal. Two openings:
 *  - bubble (`origin` given): a circle grows out of the origin point and clips the page as it
 *    expands to the full screen; closing shrinks it back into the origin.
 *  - slide (no origin): the same spring and drag-to-dismiss as `BottomSheet`, but full height.
 *
 * It is an in-tree overlay rather than a native `Modal` on purpose: the flows inside it open other
 * pages of the app, and a native Modal does not show on Android inside the blur target. The bubble is
 * a clipping container whose box is animated; the page inside keeps a fixed full-screen size so it is
 * revealed (not squashed) as the bubble grows. Children stay mounted until the close animation ends.
 */
export const FullScreenModal: React.FC<FullScreenModalProps> = ({
  visible,
  onRequestClose,
  origin = null,
  animateIn = true,
  onOpened,
  onClosed,
  paused = false,
  backgroundColor,
  children,
}) => {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [hwLayer, setHwLayer] = useState(false);
  const mountedRef = useRef(visible);
  const bubbleRef = useRef(false);
  const dismissedByDragRef = useRef(false);
  const dragVelocityRef = useRef(0);
  const [size, setSize] = useState({ w: winW, h: winH });

  // p: bubble progress (1 = full screen). y: slide / drag offset (0 = at rest).
  const p = useSharedValue(1);
  const y = useSharedValue(visible && !animateIn ? 0 : winH);
  const ox = useSharedValue(winW / 2);
  const oy = useSharedValue(winH);
  const dragActive = useSharedValue(0);
  const rawDragY = useSharedValue(0);
  const crossedThreshold = useSharedValue(0);

  const fireDetentHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const commitDragClose = useCallback(
    (velocityY: number) => {
      dismissedByDragRef.current = true;
      dragVelocityRef.current = Math.max(0, velocityY);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      onRequestClose();
    },
    [onRequestClose],
  );

  useEffect(() => {
    const finishOpen = () => {
      if (IS_ANDROID) setHwLayer(false);
      onOpened?.();
    };
    const finishExit = () => {
      mountedRef.current = false;
      dismissedByDragRef.current = false;
      dragVelocityRef.current = 0;
      rawDragY.value = 0;
      dragActive.value = 0;
      crossedThreshold.value = 0;
      if (IS_ANDROID) setHwLayer(false);
      setMounted(false);
      onClosed?.();
    };
    cancelAnimation(p);
    cancelAnimation(y);
    cancelAnimation(dragActive);
    let raf1 = 0;
    let raf2 = 0;
    const startOpenAnim = () => {
      if (origin) {
        bubbleRef.current = true;
        ox.value = origin.x;
        oy.value = size.h - origin.bottom;
        y.value = 0;
        p.value = 0;
        p.value = reduceMotion
          ? withTiming(1, { duration: 160 }, (done) => {
              if (done) scheduleOnRN(finishOpen);
            })
          : withTiming(
              1,
              { duration: 400, easing: Easing.bezier(0.22, 1, 0.36, 1) },
              (done) => {
                if (done) scheduleOnRN(finishOpen);
              },
            );
      } else {
        bubbleRef.current = false;
        p.value = 1;
        y.value = winH;
        y.value = reduceMotion
          ? withTiming(0, { duration: 160 }, (done) => {
              if (done) scheduleOnRN(finishOpen);
            })
          : withSpring(0, AnimationPresets.gentleSpring, (done) => {
              if (done) scheduleOnRN(finishOpen);
            });
      }
    };
    if (visible) {
      const wasMounted = mountedRef.current;
      dismissedByDragRef.current = false;
      dragVelocityRef.current = 0;
      rawDragY.value = 0;
      dragActive.value = 0;
      crossedThreshold.value = 0;
      mountedRef.current = true;
      setMounted(true);
      if (!animateIn) {
        bubbleRef.current = false;
        p.value = 1;
        y.value = 0;
        finishOpen();
      } else {
        if (IS_ANDROID) setHwLayer(true);
        if (IS_ANDROID && !wasMounted) {
          // Prepare initial off-screen/bubble state before painting, then wait two frames so
          // mounting the modal subtree does not swallow the opening animation frames on Android.
          if (origin) {
            bubbleRef.current = true;
            ox.value = origin.x;
            oy.value = size.h - origin.bottom;
            y.value = 0;
            p.value = 0;
          } else {
            bubbleRef.current = false;
            p.value = 1;
            y.value = winH;
          }
          raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(startOpenAnim);
          });
        } else {
          startOpenAnim();
        }
      }
    } else if (mountedRef.current) {
      if (IS_ANDROID) setHwLayer(true);
      dragActive.value = withTiming(0, { duration: 140 });
      if (dismissedByDragRef.current || !bubbleRef.current) {
        // Continue downward from current drag position so release never snaps back toward origin.
        const remaining = Math.max(1, winH - Math.max(0, y.value));
        const velBoost = Math.min(dragVelocityRef.current / 2200, 0.5);
        const exitDuration = reduceMotion
          ? 140
          : Math.round(Math.max(150, Math.min(260, (remaining / winH) * 280 * (1 - velBoost * 0.45))));
        y.value = withTiming(
          winH,
          { duration: exitDuration, easing: Easing.bezier(0.32, 0, 0.67, 0) },
          (done) => {
            if (done) scheduleOnRN(finishExit);
          },
        );
      } else {
        y.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) });
        p.value = withTiming(
          0,
          {
            duration: reduceMotion ? 140 : 300,
            easing: Easing.bezier(0.38, 0, 0.24, 1),
          },
          (done) => {
            if (done) scheduleOnRN(finishExit);
          },
        );
      }
    }
    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
    // The open/close animation is driven by `visible` only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pan = usePanGesture({
    enabled: visible && !paused,
    activeOffsetY: 10,
    failOffsetX: [-24, 24],
    onUpdate: (e) => {
      'worklet';
      if (dragActive.value < 0.5) {
        dragActive.value = withTiming(1, { duration: 120 });
      }
      const nextRaw = rawDragY.value + e.changeY;
      rawDragY.value = nextRaw;
      const mapped = rubberBandUp(nextRaw);
      y.value = mapped;
      const armed = mapped > DISMISS_DISTANCE ? 1 : 0;
      if (armed !== crossedThreshold.value) {
        crossedThreshold.value = armed;
        scheduleOnRN(fireDetentHaptic);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      dragActive.value = withTiming(0, { duration: 180 });
      rawDragY.value = 0;
      crossedThreshold.value = 0;
      if (y.value > DISMISS_DISTANCE || e.velocityY > 700) {
        scheduleOnRN(commitDragClose, e.velocityY);
      } else {
        y.value = withSpring(0, AnimationPresets.spring);
      }
    },
  });

  // the card's bottom edge = the tab bar's bottom edge, with the bar's pill radius, so the outlines merge
  const bottomInset = Math.max(insets.bottom, 12);
  const W = size.w;
  const H = size.h;
  const restSide = sideFor(W);
  const restW = W - restSide * 2;
  const restH = H - TOP_INSET - bottomInset;
  const restCx = restSide + restW / 2;
  const restCy = TOP_INSET + restH / 2;
  const minBubbleScale = Math.max(BUBBLE_D / Math.max(1, restW), BUBBLE_D / Math.max(1, restH));

  // Android: strictly GPU-composited transform + opacity on a static box (zero Yoga layout / clipPath
  // rebuilds per frame). iOS: keeps the exact dynamic clipping circle rect + GPU translateY for drag.
  const boxStyle = useAnimatedStyle(() => {
    const pp = p.value;
    const dragScale = reduceMotion
      ? 1
      : interpolate(y.value, [-40, 0, H * 0.6], [1.01, 1, 0.945], Extrapolation.CLAMP);

    if (IS_ANDROID) {
      const bubbleScale = minBubbleScale + (1 - minBubbleScale) * pp;
      const tx = (ox.value - restCx) * (1 - pp);
      const ty = (oy.value - restCy) * (1 - pp) + y.value;
      return {
        opacity: interpolate(pp, [0, 0.14], [0, 1], Extrapolation.CLAMP),
        transform: [
          { translateX: tx },
          { translateY: ty },
          { scale: bubbleScale * dragScale },
        ],
      };
    }

    const b = boxFor(pp, W, H, ox.value, oy.value, bottomInset);
    const bubbleR = (Math.min(b.w, b.h) / 2) * (1 - pp);
    const dragPeel = interpolate(y.value, [0, H * 0.55], [0, 1], Extrapolation.CLAMP);
    const topR = Math.max(bubbleR, 28 + dragPeel * 6);
    const bottomR = Math.max(bubbleR, BAR_HALF + dragPeel * 4);
    return {
      left: b.left,
      top: b.top,
      width: b.w,
      height: b.h,
      borderTopLeftRadius: topR,
      borderTopRightRadius: topR,
      borderBottomLeftRadius: bottomR,
      borderBottomRightRadius: bottomR,
      transform: [{ translateY: y.value }, { scale: dragScale }],
      opacity: interpolate(pp, [0, 0.1], [0, 1], Extrapolation.CLAMP),
    };
  });

  // The page inside stays full-screen and subtly scales/rises as the bubble opens.
  const pageStyle = useAnimatedStyle(() => {
    const pp = p.value;
    if (IS_ANDROID) {
      return {
        opacity: interpolate(pp, [0.12, 0.55], [0, 1], Extrapolation.CLAMP),
      };
    }
    const b = boxFor(pp, W, H, ox.value, oy.value, bottomInset);
    const contentScale = reduceMotion ? 1 : interpolate(pp, [0.15, 1], [0.955, 1], Extrapolation.CLAMP);
    const contentShiftY = reduceMotion ? 0 : interpolate(pp, [0.15, 1], [16, 0], Extrapolation.CLAMP);
    return {
      left: restSide - b.left,
      top: TOP_INSET - b.top,
      opacity: interpolate(pp, [0.18, 0.62], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: contentShiftY }, { scale: contentScale }],
    };
  });

  const grabberStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dragActive.value, [0, 1], [0.72, 1], Extrapolation.CLAMP),
    transform: [
      { scaleX: interpolate(dragActive.value, [0, 1], [1, 1.48], Extrapolation.CLAMP) },
      { scaleY: interpolate(dragActive.value, [0, 1], [1, 1.18], Extrapolation.CLAMP) },
    ],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: Math.min(
      p.value,
      interpolate(y.value, [0, H * 0.55], [1, 0], Extrapolation.CLAMP),
    ),
  }));

  if (!mounted) return null;

  const zoneHeight = 20;

  const contentPaused = paused || !visible;

  return (
    <View
      style={styles.root}
      pointerEvents={visible && !paused ? 'box-none' : 'none'}
      accessibilityViewIsModal={visible && !paused}
      accessibilityElementsHidden={contentPaused}
      importantForAccessibility={contentPaused ? 'no-hide-descendants' : 'auto'}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0 && (width !== size.w || height !== size.h)) {
          setSize({ w: width, h: height });
        }
      }}>
      {/* Swallows taps outside the card: they neither close the modal nor reach the app behind it. */}
      <Animated.View
        pointerEvents={visible && !paused ? 'auto' : 'none'}
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={42} tint={theme.scheme === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}
      </Animated.View>
      <Animated.View
        renderToHardwareTextureAndroid={IS_ANDROID && hwLayer}
        style={[
          styles.box,
          IS_ANDROID && {
            left: restSide,
            top: TOP_INSET,
            width: restW,
            height: restH,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            borderBottomLeftRadius: BAR_HALF,
            borderBottomRightRadius: BAR_HALF,
          },
          {
            backgroundColor: backgroundColor ?? (theme.scheme === 'dark' ? theme.canvas : '#F9F2F2'),
          },
          boxStyle,
        ]}>
        <Animated.View
          style={[
            styles.page,
            IS_ANDROID
              ? { left: 0, top: 0, width: restW, height: restH }
              : { width: restW, height: restH },
            pageStyle,
          ]}>
          <ScreenPauseProvider value={contentPaused}>{children}</ScreenPauseProvider>
          {/* Drag-to-dismiss lives on the top strip so it never competes with page scrolling. */}
          <GestureDetector gesture={pan}>
            <View style={[styles.dragZone, { height: zoneHeight }]} collapsable={false}>
              <Animated.View style={[styles.grabber, { top: 7 }, grabberStyle]} />
            </View>
          </GestureDetector>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 40,
  },
  backdrop: {
    backgroundColor: 'rgba(15, 10, 12, 0.45)',
  },
  box: {
    position: 'absolute',
    overflow: 'hidden',
  },
  page: {
    position: 'absolute',
  },
  dragZone: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  grabber: {
    position: 'absolute',
    left: '50%',
    marginLeft: -18,
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.16)',
  },
});

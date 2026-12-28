import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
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
import { AnimationPresets, Shadows } from '@/constants/theme';
import { useAppTheme } from '@/theme/useAppTheme';
import { ScreenPauseProvider } from '@/components/navigation/ScreenPauseContext';
import { useRegisterModalPause } from '@/store/modalPause';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** Centered dialog card over a dimmed backdrop with symmetric open/close transitions. */
export const CenterModal: React.FC<Props> = ({ visible, onClose, children }) => {
  const theme = useAppTheme();
  useRegisterModalPause(visible);
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const mountedRef = useRef(visible);
  const progress = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    cancelAnimation(progress);
    let raf1 = 0;
    let raf2 = 0;
    if (visible) {
      const wasMounted = mountedRef.current;
      mountedRef.current = true;
      setMounted(true);
      const runOpen = () => {
        progress.value = reduceMotion
          ? withTiming(1, { duration: 140 })
          : withSpring(1, AnimationPresets.spring);
      };
      if (Platform.OS === 'android' && !wasMounted) {
        progress.value = 0;
        raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(runOpen);
        });
      } else {
        runOpen();
      }
    } else if (mountedRef.current) {
      progress.value = withTiming(
        0,
        { duration: reduceMotion ? 110 : 165, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) {
            scheduleOnRN(setMounted, false);
          }
        },
      );
      mountedRef.current = false;
    }
    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [visible, reduceMotion, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.7, 1], [0, 0.95, 1], Extrapolation.CLAMP),
    transform: [
      {
        translateY: reduceMotion
          ? 0
          : interpolate(progress.value, [0, 1], [14, 0], Extrapolation.CLAMP),
      },
      {
        scale: reduceMotion
          ? 1
          : interpolate(progress.value, [0, 1], [0.92, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  if (!mounted) return null;

  return (
    <Modal visible={mounted} transparent hardwareAccelerated animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close dialog" />
        </Animated.View>
        <View style={styles.center} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor:
                  theme.scheme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.06)',
              },
              cardStyle,
            ]}>
            <ScreenPauseProvider value={false}>{children}</ScreenPauseProvider>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: 'rgba(20, 8, 10, 0.5)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    gap: 14,
    ...Shadows.modal,
  },
});

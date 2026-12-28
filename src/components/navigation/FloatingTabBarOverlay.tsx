import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { BrandColors, Shadows, iosShadow } from '@/constants/theme';
import { HomeTab, LiquidTabBar } from '@/features/home/LiquidTabBar';
import { setTabBarCollapsed, useTabBarCollapsed } from '@/store/tabBarCollapse';
import { useAppTheme } from '@/theme/useAppTheme';
import { useKeyboard } from '@/utils/useKeyboard';

/** Bottom space pages reserve so their last content clears the floating tab bar. */
export const FLOATING_BAR_CLEARANCE = 100;

interface Props {
  active: HomeTab;
  onChange: (tab: HomeTab) => void;
  androidBlurTarget?: React.ComponentProps<typeof LiquidTabBar>['androidBlurTarget'];
  showAdd?: boolean;
  /** Slides the bar down and fades it out (animated) while true. */
  hide?: boolean;
}

/**
 * The single app-wide floating liquid-glass tab bar (the Home one). Mounted once in the app shell,
 * above every page, so it never slides or re-mounts while pages navigate underneath it.
 * It slides down and fades out while the keyboard is open (it would otherwise float over the
 * keyboard / the field being typed in) and comes back when the keyboard closes.
 * Screens such as AdBooks can also collapse it into a compact button on the right side on scroll.
 */
export const GlobalTabBar: React.FC<Props> = ({ active, onChange, androidBlurTarget, showAdd, hide = false }) => {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  const theme = useAppTheme();
  const collapsed = useTabBarCollapsed();
  const hidden = useSharedValue(0);
  const collapseProgress = useSharedValue(collapsed ? 1 : 0);

  useEffect(() => {
    hidden.value = withTiming((keyboard.visible || hide) ? 1 : 0, { duration: (keyboard.visible || hide) ? 220 : 240 });
  }, [keyboard.visible, hide, hidden]);

  useEffect(() => {
    collapseProgress.value = withTiming(collapsed ? 1 : 0, { duration: 240 });
  }, [collapsed, collapseProgress]);

  const hideStyle = useAnimatedStyle(() => ({
    opacity: 1 - hidden.value,
    transform: [{ translateY: hidden.value * 90 }],
  }));

  const barAnimStyle = useAnimatedStyle(() => ({
    opacity: 1 - collapseProgress.value,
    transform: [
      { translateX: collapseProgress.value * 110 },
      { scale: 1 - collapseProgress.value * 0.14 },
    ],
  }));

  const fabAnimStyle = useAnimatedStyle(() => ({
    opacity: collapseProgress.value,
    transform: [
      { scale: 0.72 + collapseProgress.value * 0.28 },
    ],
  }));

  const isHidden = keyboard.visible || hide;

  return (
    <Animated.View
      pointerEvents={isHidden ? 'none' : 'box-none'}
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }, hideStyle]}>
      <Animated.View
        pointerEvents={!isHidden && !collapsed ? 'box-none' : 'none'}
        style={[styles.barWrap, barAnimStyle]}>
        <LiquidTabBar active={active} onChange={onChange} androidBlurTarget={androidBlurTarget} showAdd={showAdd} />
      </Animated.View>

      <Animated.View
        pointerEvents={!isHidden && collapsed ? 'auto' : 'none'}
        style={[styles.fabWrap, fabAnimStyle]}>
        <HapticPressable
          haptic="light"
          scaleTo={0.92}
          borderRadius={26}
          onPress={() => setTabBarCollapsed(false)}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
          style={[
            styles.fabButton,
            {
              backgroundColor:
                theme.scheme === 'dark' ? 'rgba(28, 28, 32, 0.92)' : 'rgba(255, 255, 255, 0.94)',
              borderColor:
                theme.scheme === 'dark' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.08)',
            },
          ]}>
          <View style={styles.fabInnerDot}>
            <Ionicons name="apps-outline" size={22} color="#FFFFFF" />
          </View>
        </HapticPressable>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center', zIndex: 45 },
  barWrap: { width: '100%', alignItems: 'center' },
  fabWrap: {
    position: 'absolute',
    right: 0,
    bottom: 6,
  },
  fabButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    ...iosShadow(Shadows.floatingBar),
  },
  fabInnerDot: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: BrandColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

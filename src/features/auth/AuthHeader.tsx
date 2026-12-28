import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AnimatedText } from '@/components/ui/AppText';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { SwitzerFonts } from '@/constants/typography';

const DEFAULT_LOGO = require('@/assets/images/login-logo.png');

const BAR_WIDTH = 132;
const BAR_HEIGHT = 6;

const COLOR_STOPS = [0, 0.39, 0.45, 0.79, 0.85, 1];
const FILL_COLORS = ['#E31E24', '#E31E24', '#EAB308', '#EAB308', '#16A34A', '#16A34A'];
const BADGE_BG_COLORS = ['#FEE2E2', '#FEE2E2', '#FEF9C3', '#FEF9C3', '#DCFCE7', '#DCFCE7'];
const BADGE_TEXT_COLORS = ['#B91C1C', '#B91C1C', '#A16207', '#A16207', '#15803D', '#15803D'];

interface AuthHeaderProps {
  showBack?: boolean;
  onBack?: () => void;
  logoSource?: ImageSource;
  /** Optional profile completion percentage (0..100). Renders a straight progress bar under the logo. */
  completion?: number;
}

export const AuthHeader: React.FC<AuthHeaderProps> = ({
  showBack = false,
  onBack,
  logoSource,
  completion,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const reduceMotion = useReducedMotion();

  const showBar = typeof completion === 'number';
  const clampedPct = showBar ? Math.max(0, Math.min(100, Math.round(completion))) : 0;

  const progress = useSharedValue(clampedPct / 100);

  useEffect(() => {
    if (!showBar) return;
    const target = clampedPct / 100;
    progress.value = reduceMotion
      ? target
      : withTiming(target, { duration: 360, easing: Easing.out(Easing.cubic) });
  }, [clampedPct, showBar, reduceMotion, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, COLOR_STOPS, FILL_COLORS),
    transform: [{ translateX: -BAR_WIDTH * (1 - progress.value) }],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, COLOR_STOPS, BADGE_BG_COLORS),
    borderColor: interpolateColor(progress.value, COLOR_STOPS, FILL_COLORS),
  }));

  const badgeTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(progress.value, COLOR_STOPS, BADGE_TEXT_COLORS),
  }));

  return (
    <View style={styles.container}>
      <View style={styles.actionSlot}>
        {showBack && (
          <HapticPressable
            onPress={onBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.backButton}>
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </HapticPressable>
        )}
      </View>

      <View style={styles.logoColumn}>
        <Image
          source={logoSource ?? DEFAULT_LOGO}
          style={styles.logo}
          contentFit="contain"
          transition={180}
        />

        {showBar && (
          <View style={styles.progressRow}>
            <View style={styles.track}>
              <Animated.View style={[styles.fill, fillStyle]} />
            </View>
            <Animated.View style={[styles.pctBadge, badgeStyle]}>
              <AnimatedText style={[styles.pctText, badgeTextStyle]}>
                {clampedPct}%
              </AnimatedText>
            </Animated.View>
          </View>
        )}
      </View>

      <View style={styles.actionSlot} />
    </View>
  );
};

const createStyles = (t: AppTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 14,
      width: '100%',
    },
    actionSlot: {
      width: 44,
      height: 70,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    backButton: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 19,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
      elevation: 2,
    },
    logoColumn: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    logo: {
      width: 72,
      height: 70,
    },
    progressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 10,
    },
    track: {
      width: BAR_WIDTH,
      height: BAR_HEIGHT,
      borderRadius: BAR_HEIGHT / 2,
      backgroundColor:
        t.scheme === 'dark' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.08)',
      overflow: 'hidden',
    },
    fill: {
      width: BAR_WIDTH,
      height: BAR_HEIGHT,
      borderRadius: BAR_HEIGHT / 2,
    },
    pctBadge: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 999,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pctText: {
      fontFamily: SwitzerFonts.bold,
      fontSize: 10,
      lineHeight: 13,
      letterSpacing: 0.2,
      fontVariant: ['tabular-nums'],
    },
  });

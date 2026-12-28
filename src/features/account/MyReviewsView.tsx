import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FLOATING_BAR_CLEARANCE } from '@/components/navigation/FloatingTabBarOverlay';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { Shadows, iosShadow } from '@/constants/theme';
import { SuisseFonts } from '@/constants/typography';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { ProfileReviews } from './ProfileReviews';

interface MyReviewsViewProps {
  onBack: () => void;
  onEditProfile: () => void;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
}

/** My Reviews: rating summary and the reviews clients left. */
export const MyReviewsView: React.FC<MyReviewsViewProps> = ({
  onBack,
  onEditProfile,
  onOpenMenu,
  onOpenSearch,
  onOpenNotifications,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const sticky = useStickyBar(160);

  return (
    <View style={styles.root}>
      <Animated.ScrollView bounces={false} overScrollMode="never"
        ref={sticky.scrollRef}
        onScroll={sticky.onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: 26, paddingBottom: insets.bottom + FLOATING_BAR_CLEARANCE },
        ]}>
        <View style={styles.titleRow}>
          <HapticPressable
            haptic="light"
            scaleTo={0.92}
            borderRadius={18}
            hitSlop={6}
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.backCircle}>
            <Ionicons name="arrow-back" size={18} color={theme.text} />
          </HapticPressable>
          <Text style={styles.title} accessibilityRole="header">
            My Reviews
          </Text>
        </View>

        <ProfileReviews hideHeading />
      </Animated.ScrollView>
      <StickyTopBar sticky={sticky} title="My Reviews" logo="adstreet" onBack={onBack} />
    </View>
  );
};

const createStyles = (t: AppTheme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: t.scheme === 'dark' ? t.canvas : '#F9F2F2' },
    // cancels scrollContent's padding so the header spans the full width at the very top
    headerBleed: { marginHorizontal: -16, marginTop: -18, marginBottom: 18 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 18 },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 16,
    },
    backCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: t.scheme === 'dark' ? t.surface : '#FFFFFF',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(0, 0, 0, 0.06)',
      alignItems: 'center',
      justifyContent: 'center',
      ...iosShadow(Shadows.card),
    },
    title: { fontFamily: SuisseFonts.worksMedium, fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: t.text, flexShrink: 1 },
  });

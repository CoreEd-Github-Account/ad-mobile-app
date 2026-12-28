import React from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FLOATING_BAR_CLEARANCE } from '@/components/navigation/FloatingTabBarOverlay';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { BrandColors, Radii, Shadows, iosShadow } from '@/constants/theme';
import {
  ProfileVisibility,
  setProfileVisibility,
  toggleContactVisibility,
  useAccountState,
} from '@/store/account';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';

interface PrivacySettingsViewProps {
  onBack: () => void;
  onEditProfile: () => void;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
}

const VISIBILITY_OPTIONS: { id: ProfileVisibility; label: string }[] = [
  { id: 'public', label: 'Public' },
  { id: 'connections', label: 'Connections Only' },
];

/** Figma 290:431 — Privacy settings: Profile Visibility & Contact Info Visibility. */
export const PrivacySettingsView: React.FC<PrivacySettingsViewProps> = ({
  onBack,
  onEditProfile,
  onOpenMenu,
  onOpenSearch,
  onOpenNotifications,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const account = useAccountState();

  const handleToggleContact = (field: 'showEmail' | 'showPhone') => {
    Haptics.selectionAsync().catch(() => {});
    toggleContactVisibility(field);
  };

  const sticky = useStickyBar(160);

  return (
    <View style={styles.root}>
      <Animated.ScrollView bounces={false} overScrollMode="never" keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled"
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
          <Text style={styles.sectionTitleInline} accessibilityRole="header">
            Privacy
          </Text>
        </View>

        <View style={styles.groupStack}>
          {/* Profile Visibility Card */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="eye-outline" size={18} color={BrandColors.primary} />
              <Text style={styles.cardHeading}>Profile Visibility</Text>
            </View>

            <View style={styles.segmentWrap}>
              {VISIBILITY_OPTIONS.map((opt) => {
                const active = account.profileVisibility === opt.id;
                return (
                  <HapticPressable
                    key={opt.id}
                    haptic="selection"
                    scaleTo={0.97}
                    borderRadius={Radii.pill}
                    onPress={() => setProfileVisibility(opt.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={opt.label}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}>
                    <Text
                      maxFontSizeMultiplier={1.25}
                      style={[styles.segmentText, active && styles.segmentTextActive]}
                      numberOfLines={1}>
                      {opt.label}
                    </Text>
                  </HapticPressable>
                );
              })}
            </View>
          </View>

          {/* Contact Info Visibility Card */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="shield-outline" size={18} color={BrandColors.primary} />
              <Text style={styles.cardHeading}>Contact Info Visibility</Text>
            </View>

            <View style={styles.nestedList}>
              <View style={styles.nestedRow}>
                <View style={styles.nestedLeft}>
                  <Ionicons name="mail-outline" size={17} color={BrandColors.primary} />
                  <Text style={styles.nestedLabel}>Email Address</Text>
                </View>
                <Switch
                  value={account.showEmail}
                  onValueChange={() => handleToggleContact('showEmail')}
                  trackColor={{ false: theme.surfaceAlt, true: '#34C759' }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={theme.surfaceAlt}
                  accessibilityLabel="Show email address on profile"
                />
              </View>

              <View style={styles.nestedRow}>
                <View style={styles.nestedLeft}>
                  <Ionicons name="call-outline" size={17} color={BrandColors.primary} />
                  <Text style={styles.nestedLabel}>Phone Number</Text>
                </View>
                <Switch
                  value={account.showPhone}
                  onValueChange={() => handleToggleContact('showPhone')}
                  trackColor={{ false: theme.surfaceAlt, true: '#34C759' }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={theme.surfaceAlt}
                  accessibilityLabel="Show phone number on profile"
                />
              </View>
            </View>
          </View>
        </View>
      </Animated.ScrollView>
      <StickyTopBar sticky={sticky} title="Privacy Settings" logo="adstreet" onBack={onBack} />
    </View>
  );
};

const createStyles = (t: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: t.scheme === 'dark' ? t.canvas : '#F9F2F2',
    },
    // cancels scrollContent's padding so the header spans the full width at the very top
    headerBleed: { marginHorizontal: -16, marginTop: -18, marginBottom: 18 },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 18,
    },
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
    sectionTitleInline: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 22,
      lineHeight: 28,
      letterSpacing: -0.5,
      color: t.text,
      flexShrink: 1,
    },
    sectionTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 22,
      lineHeight: 28,
      letterSpacing: -0.5,
      color: t.text,
      marginBottom: 14,
    },
    groupStack: {
      gap: 12,
    },
    card: {
      padding: 12,
      borderRadius: 10,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255, 255, 255, 0.78)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255, 255, 255, 0.92)',
      gap: 14,
      ...iosShadow(Shadows.card),
    },
    cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    cardHeading: {
      fontSize: 16,
      color: t.text,
    },
    segmentWrap: {
      flexDirection: 'row',
      padding: 4,
      borderRadius: Radii.pill,
      backgroundColor: t.scheme === 'dark' ? t.surfaceAlt : 'rgba(255, 255, 255, 0.85)',
      borderWidth: 1,
      borderColor: t.border,
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: Radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentBtnActive: {
      backgroundColor: BrandColors.primary,
      ...Shadows.buttonGlow,
    },
    segmentText: {
      fontSize: 14,
      color: t.text,
      fontFamily: SwitzerFonts.regular,
    },
    segmentTextActive: {
      color: '#FFFFFF',
      fontFamily: SwitzerFonts.semibold,
    },
    nestedList: {
      gap: 8,
    },
    nestedRow: {
      minHeight: 48,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: t.scheme === 'dark' ? t.surfaceAlt : 'rgba(255, 255, 255, 0.75)',
      borderWidth: 1,
      borderColor: t.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    nestedLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    nestedLabel: {
      fontSize: 15,
      color: t.text,
    },
  });

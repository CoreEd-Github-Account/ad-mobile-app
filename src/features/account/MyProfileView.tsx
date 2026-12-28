import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { Shadows, iosShadow } from '@/constants/theme';
import { useProposals } from '@/store/freelancer';
import { usePostedJobs } from '@/store/postedJobs';
import { fetchMyAdBazaarAds } from '@/services/api/adbazaar.service';
import { ADTALENT_JOBS } from '@/features/adtalent/adTalentData';
import { useAdTalentJobState } from '@/features/adtalent/adTalentStore';
import { useWalletStore } from '@/features/wallet/walletData';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { SwitzerFonts } from '@/constants/typography';
import { AccountProfileHeader } from './AccountProfileHeader';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const COIN = require('@/assets/images/adstreet-coin.png');

interface MyProfileViewProps {
  onBack: () => void;
  onEditProfile: () => void;
  onOpenSettings: () => void;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
  /** Targets for each menu row (provided by the app shell). */
  onOpenListings?: () => void;
  onOpenJobs?: (tab?: 'posted' | 'applications') => void;
  onOpenProposals?: () => void;
  onOpenWallet?: () => void;
  onOpenReviews?: () => void;
  onOpenPrivacy?: () => void;
  onOpenFontSize?: () => void;
}

interface MenuSubItem {
  key: string;
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
}

interface MenuItem {
  key: string;
  icon: IconName;
  label: string;
  /** Small muted value shown before the chevron (e.g. a count). */
  value?: string;
  coin?: boolean;
  onPress?: () => void;
  subItems?: MenuSubItem[];
}

/** My Profile: a clean menu list (icon, label, chevron) that opens each detail page. */
// The menu card fades in only the first time My Profile is shown; coming back to it (it re-mounts)
// must not replay the fade, which read as a flicker/refresh.
let profileIntroPlayed = false;

export const MyProfileView: React.FC<MyProfileViewProps> = ({
  onBack,
  onEditProfile,
  onOpenSettings,
  onOpenMenu,
  onOpenSearch,
  onOpenNotifications,
  onOpenListings,
  onOpenJobs,
  onOpenProposals,
  onOpenWallet,
  onOpenReviews,
  onOpenPrivacy,
  onOpenFontSize,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion() ?? false;
  const [introSeen] = React.useState(() => profileIntroPlayed);
  React.useEffect(() => {
    profileIntroPlayed = true;
  }, []);
  const sticky = useStickyBar(160);

  const listings = usePostedJobs();
  const proposals = useProposals();
  const wallet = useWalletStore();
  const { applied, posted } = useAdTalentJobState();
  const [adBazaarOpen, setAdBazaarOpen] = useState(false);
  const [adTalentOpen, setAdTalentOpen] = useState(false);
  const [myAdsCount, setMyAdsCount] = useState<number | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    fetchMyAdBazaarAds(controller.signal)
      .then((res) => {
        if (typeof res?.total === 'number') {
          setMyAdsCount(res.total);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const appliedCount = [...posted, ...ADTALENT_JOBS].filter((j) => applied.has(j.id)).length;
  const postedCount = posted.length;
  const listingsCount = myAdsCount ?? listings.length;

  const items: MenuItem[] = [
    {
      key: 'projects',
      icon: 'paper-plane-outline',
      label: 'My AdBazaar',
      value: String(listingsCount + proposals.length),
      onPress: () => setAdBazaarOpen((o) => !o),
      subItems: [
        {
          key: 'bazaar-listings',
          icon: 'megaphone-outline',
          label: 'My Listings',
          value: String(listingsCount),
          onPress: onOpenListings,
        },
        {
          key: 'bazaar-proposals',
          icon: 'document-text-outline',
          label: 'My Proposals',
          value: String(proposals.length),
          onPress: onOpenProposals,
        },
      ],
    },
    {
      key: 'jobs',
      icon: 'briefcase-outline',
      label: 'My AdTalent',
      value: String(postedCount + appliedCount),
      onPress: () => setAdTalentOpen((o) => !o),
      subItems: [
        {
          key: 'jobs-posted',
          icon: 'megaphone-outline',
          label: 'AdTalent (Posted By Me)',
          value: String(postedCount),
          onPress: () => onOpenJobs?.('posted'),
        },
        {
          key: 'jobs-applications',
          icon: 'paper-plane-outline',
          label: 'My Applications',
          value: String(appliedCount),
          onPress: () => onOpenJobs?.('applications'),
        },
      ],
    },
    {
      key: 'wallet',
      icon: 'wallet-outline',
      label: 'My Wallet',
      onPress: onOpenWallet,
    },
  ];

  const personalizedItems: MenuItem[] = [
    {
      key: 'privacy',
      icon: 'lock-closed-outline',
      label: 'Profile Visibility',
      onPress: onOpenPrivacy,
    },
    {
      key: 'font-size',
      icon: 'text-outline',
      label: 'Text Size',
      onPress: onOpenFontSize,
    },
  ];

  return (
    <View style={styles.root}>
      <Animated.ScrollView bounces={false} overScrollMode="never"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ref={sticky.scrollRef}
        onScroll={sticky.onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}>
        {/* Header scrolls away with the page; the slim sticky bar takes over */}
        <View style={styles.headerBleed}>
          <AccountProfileHeader
            rightAction="both"
            onBack={onBack}
            onOpenMenu={onOpenMenu}
            onOpenSearch={onOpenSearch}
            onOpenNotifications={onOpenNotifications}
            onPressEdit={onEditProfile}
            onPressSettings={onOpenSettings}
          />
        </View>

        <Animated.View
          entering={reduceMotion || introSeen ? undefined : FadeInDown.duration(300)}
          layout={reduceMotion ? undefined : LinearTransition.duration(200)}
          style={styles.card}>
          {items.map((item, i) => {
            const hasSub = Boolean(item.subItems?.length);
            const expanded =
              hasSub &&
              ((item.key === 'projects' && adBazaarOpen) ||
                (item.key === 'jobs' && adTalentOpen));
            const isLast = i === items.length - 1;
            return (
              <View key={item.key}>
                <HapticPressable
                  haptic={hasSub ? 'selection' : 'light'}
                  scaleTo={0.99}
                  borderRadius={0}
                  onPress={item.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={hasSub ? { expanded } : undefined}
                  style={[styles.row, (!isLast || expanded) && styles.rowDivider]}>
                  <Ionicons name={item.icon} size={22} color={theme.text} />
                  <Text maxFontSizeMultiplier={1.2} style={styles.label} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {item.value !== undefined ? (
                    <View style={styles.valueWrap}>
                      {item.coin ? <Image source={COIN} style={styles.coinImg} contentFit="contain" /> : null}
                      <Text maxFontSizeMultiplier={1.2} style={styles.value}>
                        {item.value}
                      </Text>
                    </View>
                  ) : null}
                  <Ionicons
                    name={hasSub ? (expanded ? 'chevron-up' : 'chevron-down') : 'chevron-forward'}
                    size={18}
                    color={theme.textMuted}
                  />
                </HapticPressable>
                {expanded && item.subItems ? (
                  <Animated.View
                    entering={reduceMotion ? undefined : FadeIn.duration(160)}
                    exiting={reduceMotion ? undefined : FadeOut.duration(110)}
                    style={[!isLast && styles.rowDivider]}>
                    {item.subItems.map((sub, si) => (
                      <HapticPressable
                        key={sub.key}
                        haptic="light"
                        scaleTo={0.99}
                        borderRadius={0}
                        onPress={sub.onPress}
                        accessibilityRole="button"
                        accessibilityLabel={sub.label}
                        style={[
                          styles.subRow,
                          si < item.subItems!.length - 1 && styles.rowDivider,
                        ]}>
                        <Ionicons name={sub.icon} size={18} color={theme.textSecondary} />
                        <Text maxFontSizeMultiplier={1.2} style={styles.subLabel} numberOfLines={1}>
                          {sub.label}
                        </Text>
                        {sub.value !== undefined ? (
                          <Text maxFontSizeMultiplier={1.2} style={styles.value}>
                            {sub.value}
                          </Text>
                        ) : null}
                        <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
                      </HapticPressable>
                    ))}
                  </Animated.View>
                ) : null}
              </View>
            );
          })}
        </Animated.View>

        <Text maxFontSizeMultiplier={1.2} style={styles.sectionHeading}>
          Personalized Settings
        </Text>
        <Animated.View
          entering={reduceMotion || introSeen ? undefined : FadeInDown.delay(60).duration(300)}
          style={styles.card}>
          {personalizedItems.map((item, i) => {
            const isLast = i === personalizedItems.length - 1;
            return (
              <HapticPressable
                key={item.key}
                haptic="light"
                scaleTo={0.99}
                borderRadius={0}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={[styles.row, !isLast && styles.rowDivider]}>
                <Ionicons name={item.icon} size={22} color={theme.text} />
                <Text maxFontSizeMultiplier={1.2} style={styles.label} numberOfLines={1}>
                  {item.label}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
              </HapticPressable>
            );
          })}
        </Animated.View>

      </Animated.ScrollView>
      <StickyTopBar sticky={sticky} title="My Profile" logo="adstreet" onBack={onBack} />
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
    card: {
      borderRadius: 20,
      paddingHorizontal: 16,
      backgroundColor: t.scheme === 'dark' ? t.surface : '#FFFFFF',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255, 255, 255, 0.92)',
      overflow: 'hidden',
      ...iosShadow(Shadows.card),
    },
    sectionHeading: {
      fontFamily: SwitzerFonts.semibold,
      fontSize: 13,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: t.textMuted,
      marginTop: 22,
      marginBottom: 10,
      marginStart: 6,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 58,
      paddingVertical: 12,
    },
    rowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: t.border,
    },
    label: {
      flex: 1,
      fontFamily: SwitzerFonts.medium,
      fontSize: 16,
      color: t.text,
    },
    subRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 48,
      paddingVertical: 10,
      paddingStart: 36,
    },
    subLabel: {
      flex: 1,
      fontFamily: SwitzerFonts.medium,
      fontSize: 14,
      color: t.textSecondary,
    },
    valueWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    value: {
      fontFamily: SwitzerFonts.medium,
      fontSize: 14,
      color: t.textMuted,
    },
    coinImg: { width: 18, height: 18 },
  });

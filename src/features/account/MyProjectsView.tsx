import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FLOATING_BAR_CLEARANCE } from '@/components/navigation/FloatingTabBarOverlay';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { HapticPressable } from '@/components/ui/HapticPressable';
import {
  fetchMyAdBazaarProposals,
  RemoteAdBazaarProposal,
} from '@/services/api/adbazaar.service';
import { BrandColors, Shadows, iosShadow } from '@/constants/theme';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';

type ProposalTab = 'pending' | 'confirmed';

interface MyProjectsViewProps {
  onBack: () => void;
  onEditProfile: () => void;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
  onOpenProject?: () => void;
  onOpenListings?: () => void;
  onBrowseJobs?: () => void;
}

/** My AdBazaar Proposals: Pending Proposals & Confirmed Proposals loaded live from PostgreSQL. */
export const MyProjectsView: React.FC<MyProjectsViewProps> = ({
  onBack,
  onOpenProject,
  onBrowseJobs,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const sticky = useStickyBar(160);

  const [tab, setTab] = useState<ProposalTab>('pending');
  const [proposals, setProposals] = useState<RemoteAdBazaarProposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchMyAdBazaarProposals(controller.signal)
      .then((res) => {
        if (Array.isArray(res?.proposals)) {
          setProposals(res.proposals);
        }
      })
      .catch(() => {
        setProposals([]);
      })
      .finally(() => {
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const pending = proposals.filter((p) => !p.confirmed);
  const confirmed = proposals.filter((p) => p.confirmed);
  const list = tab === 'pending' ? pending : confirmed;

  const tabs: { id: ProposalTab; label: string }[] = [
    { id: 'pending', label: `Pending (${pending.length})` },
    { id: 'confirmed', label: `Confirmed (${confirmed.length})` },
  ];

  return (
    <View style={styles.root}>
      <Animated.ScrollView
        bounces={false}
        overScrollMode="never"
        keyboardDismissMode="on-drag"
        ref={sticky.scrollRef}
        onScroll={sticky.onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 16) + 8,
            paddingBottom: insets.bottom + FLOATING_BAR_CLEARANCE,
          },
        ]}>
        <View style={styles.titleRow}>
          <HapticPressable
            haptic="light"
            scaleTo={0.92}
            borderRadius={19}
            hitSlop={6}
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.backCircle}>
            <Ionicons name="arrow-back" size={18} color={theme.text} />
          </HapticPressable>
          <Text style={styles.title} accessibilityRole="header">
            My Proposals
          </Text>
        </View>

        <View style={styles.segmentWrap}>
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <HapticPressable
                key={t.id}
                haptic="selection"
                scaleTo={0.96}
                borderRadius={10}
                onPress={() => setTab(t.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}>
                <Text
                  maxFontSizeMultiplier={1.25}
                  numberOfLines={1}
                  style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                  {t.label}
                </Text>
              </HapticPressable>
            );
          })}
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={BrandColors.primary} />
          </View>
        ) : list.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name={tab === 'pending' ? 'time-outline' : 'checkmark-circle-outline'}
                size={26}
                color={BrandColors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {tab === 'pending' ? 'No pending proposals' : 'No confirmed proposals'}
            </Text>
            <Text style={styles.emptyText}>
              {tab === 'pending'
                ? 'Proposals you submit on AdBazaar will appear here while awaiting approval.'
                : 'Accepted proposals will show up here.'}
            </Text>
            {tab === 'pending' ? (
              <HapticPressable
                haptic="medium"
                scaleTo={0.97}
                borderRadius={14}
                onPress={onBrowseJobs}
                accessibilityRole="button"
                accessibilityLabel="Browse AdBazaar"
                style={styles.browseBtn}>
                <Text style={styles.browseText}>Browse AdBazaar</Text>
              </HapticPressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.list}>
            {list.map((p) => {
              const badgeColor = p.confirmed ? '#10B981' : '#F59E0B';
              return (
                <HapticPressable
                  key={p.id}
                  haptic="light"
                  scaleTo={0.985}
                  borderRadius={18}
                  onPress={onOpenProject}
                  accessibilityRole="button"
                  accessibilityLabel={`${p.adTitle}, ${p.statusLabel}`}
                  style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {p.adTitle}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: `${badgeColor}1F` }]}>
                      <Text style={[styles.badgeText, { color: badgeColor }]}>
                        {p.statusLabel}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardMeta} numberOfLines={1}>
                    {p.company} · {p.budgetShort}
                  </Text>
                  {p.content ? (
                    <Text style={styles.cardContent} numberOfLines={2}>
                      {p.content}
                    </Text>
                  ) : null}
                  <Text style={styles.cardFooter} numberOfLines={1}>
                    {p.duration} · {p.posted}
                  </Text>
                </HapticPressable>
              );
            })}
          </View>
        )}
      </Animated.ScrollView>
      <StickyTopBar sticky={sticky} title="My Proposals" logo="adstreet" onBack={onBack} />
    </View>
  );
};

const createStyles = (t: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: t.scheme === 'dark' ? t.canvas : '#F9F2F2',
    },
    scrollContent: {
      paddingHorizontal: 16,
      gap: 16,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    backCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      ...iosShadow(Shadows.card),
    },
    title: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 22,
      color: t.text,
    },
    segmentWrap: {
      flexDirection: 'row',
      gap: 6,
      padding: 4,
      borderRadius: 14,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      ...iosShadow(Shadows.card),
    },
    segmentBtn: {
      flex: 1,
      minHeight: 38,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 10,
    },
    segmentBtnActive: {
      backgroundColor: BrandColors.primary,
    },
    segmentLabel: {
      fontFamily: SwitzerFonts.semibold,
      fontSize: 13.5,
      color: t.textSecondary,
    },
    segmentLabelActive: {
      color: '#FFFFFF',
    },
    loadingWrap: {
      paddingVertical: 40,
      alignItems: 'center',
    },
    list: {
      gap: 12,
    },
    card: {
      padding: 16,
      borderRadius: 18,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      gap: 6,
      ...iosShadow(Shadows.card),
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },
    cardTitle: {
      flex: 1,
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 16,
      lineHeight: 22,
      color: t.text,
    },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    badgeText: {
      fontFamily: SwitzerFonts.bold,
      fontSize: 11.5,
    },
    cardMeta: {
      fontFamily: SwitzerFonts.medium,
      fontSize: 13,
      color: t.textSecondary,
    },
    cardContent: {
      fontSize: 13.5,
      lineHeight: 19,
      color: t.text,
    },
    cardFooter: {
      fontSize: 12,
      color: t.textMuted,
      marginTop: 2,
    },
    emptyCard: {
      alignItems: 'center',
      padding: 28,
      borderRadius: 20,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      gap: 10,
      ...iosShadow(Shadows.card),
    },
    emptyIcon: {
      width: 52,
      height: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.scheme === 'dark' ? 'rgba(236, 32, 41, 0.14)' : '#FFF2F2',
    },
    emptyTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 17,
      color: t.text,
    },
    emptyText: {
      fontSize: 13.5,
      lineHeight: 20,
      color: t.textSecondary,
      textAlign: 'center',
    },
    browseBtn: {
      marginTop: 4,
      paddingHorizontal: 22,
      paddingVertical: 11,
      borderRadius: 14,
      backgroundColor: BrandColors.primary,
    },
    browseText: {
      color: '#FFFFFF',
      fontFamily: SwitzerFonts.bold,
      fontSize: 14,
    },
  });

import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FLOATING_BAR_CLEARANCE } from '@/components/navigation/FloatingTabBarOverlay';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { AdTalentJobCard } from '@/features/adtalent/AdTalentJobCard';
import { ADTALENT_JOBS } from '@/features/adtalent/adTalentData';
import { refreshAdTalentData, toggleSavedJob, useAdTalentJobState } from '@/features/adtalent/adTalentStore';
import { BrandColors, Shadows, iosShadow } from '@/constants/theme';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';

type JobsTab = 'posted' | 'applications';

interface MyJobsViewProps {
  initialTab?: JobsTab;
  onBack: () => void;
  onEditProfile: () => void;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
  /** Opens that job in AdTalent. */
  onOpenJob?: (jobId: string) => void;
  /** Opens the AdTalent jobs page. */
  onBrowseJobs?: () => void;
  /** Opens the AdTalent Post Job form. */
  onAddJob?: () => void;
}

/** My AdTalent: jobs posted by the user and their job applications. */
export const MyJobsView: React.FC<MyJobsViewProps> = ({
  initialTab = 'applications',
  onBack,
  onEditProfile,
  onOpenMenu,
  onOpenSearch,
  onOpenNotifications,
  onOpenJob,
  onBrowseJobs,
  onAddJob,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const sticky = useStickyBar(160);
  const { jobs: remoteJobs, saved, applied, posted } = useAdTalentJobState();
  const [tab, setTab] = useState<JobsTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    refreshAdTalentData();
  }, []);

  const seen = new Set<string>();
  const allJobs = [...posted, ...remoteJobs, ...ADTALENT_JOBS].filter((j) => {
    if (seen.has(j.id)) return false;
    seen.add(j.id);
    return true;
  });
  const appliedJobs = allJobs.filter((j) => applied.has(j.id));
  const postedJobs = posted;
  const list = tab === 'applications' ? appliedJobs : postedJobs;

  const tabs: { id: JobsTab; label: string }[] = [
    { id: 'posted', label: `Posted By Me (${postedJobs.length})` },
    { id: 'applications', label: `My Applications (${appliedJobs.length})` },
  ];

  return (
    <View style={styles.root}>
      <Animated.ScrollView bounces={false} overScrollMode="never"
        keyboardDismissMode="on-drag"
        ref={sticky.scrollRef}
        onScroll={sticky.onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, 16) + 8, paddingBottom: insets.bottom + FLOATING_BAR_CLEARANCE },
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
            My AdTalent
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

        {list.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name={tab === 'applications' ? 'paper-plane-outline' : 'megaphone-outline'}
                size={26}
                color={BrandColors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {tab === 'applications' ? 'No applications yet' : 'No posted roles yet'}
            </Text>
            <Text style={styles.emptyText}>
              {tab === 'applications'
                ? 'Jobs you apply to on AdTalent will show up here.'
                : 'AdTalent roles posted by you will show up here.'}
            </Text>
            <HapticPressable
              haptic="medium"
              scaleTo={0.97}
              borderRadius={14}
              onPress={tab === 'posted' ? (onAddJob ?? onBrowseJobs) : onBrowseJobs}
              accessibilityRole="button"
              accessibilityLabel={tab === 'posted' ? 'Add Jobs' : 'Browse jobs'}
              style={styles.browseBtn}>
              <Text style={styles.browseText}>
                {tab === 'posted' ? 'Add Jobs' : 'Browse jobs'}
              </Text>
            </HapticPressable>
          </View>
        ) : (
          <View style={styles.list}>
            {list.map((job) => (
              <AdTalentJobCard
                key={job.id}
                job={job}
                saved={saved.has(job.id)}
                applied={applied.has(job.id)}
                onPress={() => onOpenJob?.(job.id)}
                onToggleSave={() => toggleSavedJob(job.id)}
              />
            ))}
          </View>
        )}
      </Animated.ScrollView>
      <StickyTopBar sticky={sticky} title="My AdTalent" logo="adstreet" onBack={onBack} />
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
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 14,
    },
    backCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255, 255, 255, 0.85)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(0, 0, 0, 0.06)',
    },
    title: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 24,
      lineHeight: 30,
      color: t.text,
    },
    segmentWrap: {
      flexDirection: 'row',
      padding: 4,
      borderRadius: 10,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255, 255, 255, 0.7)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255, 255, 255, 0.9)',
      marginBottom: 16,
      ...iosShadow(Shadows.card),
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentBtnActive: {
      backgroundColor: BrandColors.primary,
      ...Shadows.buttonGlow,
    },
    segmentLabel: {
      fontSize: 14,
      color: t.text,
      fontFamily: SwitzerFonts.regular,
    },
    segmentLabelActive: {
      color: '#FFFFFF',
      fontFamily: SwitzerFonts.semibold,
    },
    list: { gap: 12 },
    emptyCard: {
      alignItems: 'center',
      gap: 8,
      padding: 24,
      borderRadius: 16,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255, 255, 255, 0.82)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255, 255, 255, 0.92)',
    },
    emptyIcon: {
      width: 52,
      height: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.primaryTint,
    },
    emptyTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 18,
      color: t.text,
    },
    emptyText: {
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      color: t.textMuted,
    },
    browseBtn: {
      marginTop: 6,
      paddingHorizontal: 22,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: BrandColors.primary,
    },
    browseText: {
      fontSize: 15,
      fontFamily: SwitzerFonts.semibold,
      color: '#FFFFFF',
    },
  });

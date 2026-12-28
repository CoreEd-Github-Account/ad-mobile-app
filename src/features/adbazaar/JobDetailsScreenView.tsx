import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/AppText';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { playSound } from '@/store/sound';
import { appToast } from '@/lib/toast';
import { getAdCoinBalance, spendAdCoins } from '@/features/wallet/walletData';
import { ApiError } from '@/services/api/client';
import {
  fetchMyAdBazaarAds,
  fetchMyAdBazaarProposals,
  submitAdBazaarProposal,
} from '@/services/api/adbazaar.service';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInRight, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenStatusBar } from '@/components/navigation/ScreenStatusBar';
import { SwipeBackContainer, SwipeBackHandle } from '@/components/navigation/SwipeBackContainer';
import { FLOATING_BAR_CLEARANCE } from '@/components/navigation/FloatingTabBarOverlay';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { HomeTopBar } from '@/features/home/HomeTopBar';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { JobListing } from './PopularJobs';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';

const ACCENT = '#EC2029';
const LIGHT_CANVAS = '#F9F2F2';
const LIGHT_WASH = '#F7CFD1';
const DARK_WASH = '#3A1418';
const APPLIED_GREEN = '#16A34A';
const ADCOIN_COST = 16;

// Dummy copy until the jobs API provides structured responsibilities / requirements.
const DEFAULT_RESPONSIBILITIES = [
  'Write copy for websites, social media, ads, campaigns, emails, and marketing materials.',
  'Develop engaging headlines, taglines, captions, and long-form content.',
  'Research topics, audiences, and industry trends to create relevant content.',
  'Collaborate with designers, marketers, and other teams to bring campaigns to life.',
  'Edit and proofread content for clarity, grammar, tone, and consistency.',
  'Adapt messaging for different audiences and platforms.',
  'Maintain and follow brand voice and communication guidelines.',
];
const DEFAULT_REQUIREMENTS = [
  'Excellent command of English.',
  'Ability to write in different tones and formats.',
  'Strong research and attention to detail.',
  'A portfolio of relevant writing samples is preferred.',
];

interface JobDetailsScreenViewProps {
  job: JobListing;
  onBack: () => void;
  /** Screen revealed underneath while this page slides away (swipe / hardware back). */
  renderPreviousScreen?: () => React.ReactNode;
  onApply?: (job: JobListing) => void;
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'AD';

const BulletList: React.FC<{ items: string[] }> = ({ items }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.bullets}>
      {items.map((line) => (
        <View key={line} style={styles.bulletRow}>
          <View style={styles.bulletDot} />
          <Text style={[styles.bodyText, { flex: 1 }]}>{line}</Text>
        </View>
      ))}
    </View>
  );
};

/** AdBazaar job page: header, role summary + Apply, about, responsibilities, requirements, poster. */
export const JobDetailsScreenView: React.FC<JobDetailsScreenViewProps> = ({
  job,
  onBack,
  renderPreviousScreen,
  onApply,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const swipeBackRef = useRef<SwipeBackHandle>(null);
  const [applySheetOpen, setApplySheetOpen] = useState(false);
  const [proposal, setProposal] = useState('');
  const [localApplied, setLocalApplied] = useState(false);
  const [isOwnAd, setIsOwnAd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Check if the logged-in user owns this ad or already submitted a proposal for it.
  React.useEffect(() => {
    const controller = new AbortController();
    fetchMyAdBazaarProposals(controller.signal)
      .then((res) => {
        if (Array.isArray(res?.appliedAdIds) && res.appliedAdIds.includes(job.id)) {
          setLocalApplied(true);
        }
      })
      .catch(() => {});
    fetchMyAdBazaarAds(controller.signal)
      .then((res) => {
        if (Array.isArray(res?.ads) && res.ads.some((a) => a.id === job.id)) {
          setIsOwnAd(true);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [job.id]);
  const applied = false;
  const sticky = useStickyBar(180);

  const isDark = theme.scheme === 'dark';
  const canvas = isDark ? theme.canvas : LIGHT_CANVAS;
  const company = job.postedBy?.name ?? job.subCategory ?? 'AdStreet';
  const tags = [job.category, job.duration].filter(Boolean) as string[];

  const handleHeaderBack = () => {
    if (swipeBackRef.current) {
      swipeBackRef.current.goBack();
    } else {
      onBack();
    }
  };

  const isApplied = applied || localApplied;

  const handleApply = () => {
    if (isApplied || isOwnAd) return;
    Haptics.selectionAsync().catch(() => {});
    setApplySheetOpen(true);
  };

  const handleSubmitProposal = async () => {
    const clean = proposal.trim();
    if (!clean) {
      appToast.warning('Proposal Required', 'Please enter your proposal content.');
      return;
    }
    if (submitting) return;
    // TODO: Re-enable AdCoin deduction after development.
    // if (!spendAdCoins(ADCOIN_COST, `Proposal for ${job.title}`)) {
    //   Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    //   appToast.warning(
    //     'Insufficient AdCoins',
    //     `You need ${ADCOIN_COST - getAdCoinBalance()} more AdCoins to send this proposal. Top up from My Wallet.`,
    //   );
    //   return;
    // }
    setSubmitting(true);
    try {
      await submitAdBazaarProposal(job.id, {
        content: clean,
        budget: job.budgetShort ?? undefined,
        jobDuration: job.duration ?? undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      playSound('success');
      setLocalApplied(true);
      setProposal('');
      setApplySheetOpen(false);
      appToast.success('Proposal Submitted', `Your proposal for ${job.title} has been sent.`);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to submit proposal. Please make sure you are logged in.';
      appToast.warning('Submission Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SwipeBackContainer
      ref={swipeBackRef}
      onBack={onBack}
      backgroundColor={canvas}
      renderPrevious={renderPreviousScreen}
      previousMounted>
      <Animated.View
        entering={reduceMotion ? undefined : FadeInRight.duration(260)}
        style={[styles.root, { backgroundColor: canvas }]}>
        <ScreenStatusBar style={theme.statusBar} />

        <Animated.ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled"
          ref={sticky.scrollRef}
          onScroll={sticky.onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + FLOATING_BAR_CLEARANCE }}>
          <LinearGradient
            colors={isDark ? [DARK_WASH, canvas] : [LIGHT_WASH, canvas]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
            {/* Same header row as Home */}
            <HomeTopBar tone="onLight" hideBrandAndSearch hideBell onBack={handleHeaderBack} />

            {/* Role summary */}
            <View style={styles.roleRow}>
              <LinearGradient
                colors={['#F0545B', '#C92F35']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.roleAvatar}>
                <Text style={styles.roleAvatarText}>{initialsOf(company)}</Text>
              </LinearGradient>
              <View style={styles.roleText}>
                <Text style={styles.roleTitle} numberOfLines={3} accessibilityRole="header">
                  {job.title}
                </Text>
                <Text style={styles.roleMeta} numberOfLines={2}>
                  {company}
                </Text>
              </View>
            </View>

            <View style={styles.tagsRow}>
              {tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
                <View style={[styles.costPill, { marginLeft: 'auto' }]}>
                  <Image
                    source={require('@/assets/images/adstreet-coin.png')}
                    style={styles.costCoin}
                    contentFit="contain"
                  />
                  <Text style={styles.costValue}>18</Text>
                </View>
            </View>
          </LinearGradient>

          <Animated.View
            entering={reduceMotion ? undefined : FadeInDown.duration(320).delay(60)}
            style={styles.body}>
            <View style={styles.aboutHeader}>
              <Text style={styles.sectionTitle}>About this project</Text>
              <View style={styles.budgetPill}>
                <Text style={styles.budgetLabel}>Budget: </Text>
                <Text style={styles.budgetValue}>{job.budget}</Text>
              </View>
            </View>
            <Text style={styles.bodyText}>
              {job.description ??
                'Professional services tailored to your brand goals, campaign timelines, and audience.'}
            </Text>

            <Text style={[styles.sectionTitle, styles.sectionGap]}>Responsibilities</Text>
            <BulletList items={DEFAULT_RESPONSIBILITIES} />

            <Text style={[styles.sectionTitle, styles.sectionGap]}>Requirements</Text>
            <BulletList items={DEFAULT_REQUIREMENTS} />

            <HapticPressable
              haptic="medium"
              scaleTo={0.97}
              borderRadius={18}
              disabled={isApplied || isOwnAd}
              onPress={handleApply}
              accessibilityRole="button"
              accessibilityLabel={
                isOwnAd
                  ? 'This is your own ad'
                  : isApplied
                    ? 'Proposal submitted'
                    : `Apply now for ${job.title}`
              }
              style={[
                styles.applyNowBtn,
                isApplied && styles.applyBtnApplied,
                isOwnAd && styles.applyBtnOwn,
              ]}>
              <Text style={styles.applyNowBtnText}>
                {isOwnAd ? 'Your Ad' : isApplied ? 'Submitted' : 'Apply Now'}
              </Text>
            </HapticPressable>

            {/* Poster */}
            <View style={styles.posterCard}>
              <Text style={styles.postedByLabel}>Posted by:</Text>
              <View style={styles.posterRow}>
                <LinearGradient
                  colors={['#2FC6A6', '#1B9E83']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.posterAvatar}>
                  <Text style={styles.posterAvatarText}>{initialsOf(job.postedBy?.name ?? 'AA')}</Text>
                </LinearGradient>
                <View style={styles.posterInfo}>
                  <Text style={styles.posterName} numberOfLines={2}>
                    {job.postedBy?.name ?? 'Abdullah Amir'}
                  </Text>
                  <Text style={styles.posterRole} numberOfLines={2}>
                    {job.postedBy?.role ?? company}
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </Animated.ScrollView>
        <StickyTopBar logo="adbazaar" sticky={sticky} title="Project Details" onBack={handleHeaderBack} />

        <BottomSheet visible={applySheetOpen} onClose={() => setApplySheetOpen(false)}>
          <View style={styles.sheetBody}>
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Proposal Content</Text>
              <HapticPressable
                onPress={() => setApplySheetOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Close proposal modal">
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </HapticPressable>
            </View>

            <TextInput
              value={proposal}
              onChangeText={setProposal}
              placeholder="Write your proposal *"
              placeholderTextColor={theme.textMuted}
              multiline
              textAlignVertical="top"
              style={styles.proposalInput}
              accessibilityLabel="Proposal Content"
            />

            <View style={styles.costRow}>
              <Text style={styles.costLabel}>AdCoin Cost</Text>
              <View style={styles.costPill}>
                <Image
                  source={require('@/assets/images/adstreet-coin.png')}
                  style={styles.coinIcon}
                  contentFit="contain"
                />
                <Text style={styles.costValue}>{ADCOIN_COST}</Text>
              </View>
            </View>

            <HapticPressable
              haptic="medium"
              scaleTo={0.97}
              borderRadius={50}
              onPress={handleSubmitProposal}
              accessibilityRole="button"
              accessibilityLabel="Submit proposal"
              style={styles.submitBtn}>
              <Text style={styles.submitBtnText}>Submit</Text>
            </HapticPressable>
          </View>
        </BottomSheet>

      </Animated.View>
    </SwipeBackContainer>
  );
};

const createStyles = (t: AppTheme) => {
  const isDark = t.scheme === 'dark';
  const ink = isDark ? t.text : '#2A2A2E';
  const muted = isDark ? t.textMuted : '#6B6B73';
  return StyleSheet.create({
    root: { flex: 1 },
    header: { paddingHorizontal: 20, paddingBottom: 18 },
    logo: { width: 101, height: 24, marginTop: 6, marginBottom: 16, borderRadius: 4 },
    roleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    roleAvatar: {
      width: 54,
      height: 54,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    roleAvatarText: { color: '#FFFFFF', fontSize: 18, fontFamily: SwitzerFonts.black, letterSpacing: 0.4 },
    roleText: { flex: 1, gap: 2 },
    roleTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 24,
      lineHeight: 30,
      letterSpacing: -0.5,
      includeFontPadding: false,
      color: ink,
    },
    roleMeta: { fontSize: 13, color: muted },
    sheetBody: {
      gap: 14,
      paddingBottom: 12,
    },
    sheetHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sheetTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 18,
      color: ink,
    },
    proposalInput: {
      minHeight: 130,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: t.border,
      backgroundColor: isDark ? t.surfaceAlt : '#F8FAFC',
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 14.5,
      lineHeight: 20,
      color: ink,
    },
    costRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    costLabel: {
      fontFamily: SwitzerFonts.semibold,
      fontSize: 14,
      color: ink,
    },
    costPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: t.border,
      backgroundColor: isDark ? t.surfaceAlt : '#FFF7ED',
    },
    coinIcon: {
      width: 18,
      height: 18,
    },
    costValue: {
      fontFamily: SwitzerFonts.bold,
      fontSize: 14,
      color: ink,
    },
    submitBtn: {
      minHeight: 50,
      borderRadius: 50,
      backgroundColor: ACCENT,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    submitBtnText: {
      color: '#FFFFFF',
      fontFamily: SwitzerFonts.bold,
      fontSize: 15.5,
    },
    applyBtn: {
      minHeight: 32,
      paddingHorizontal: 18,
      borderRadius: 10,
      backgroundColor: ACCENT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    applyBtnApplied: { backgroundColor: APPLIED_GREEN },
    applyBtnOwn: { backgroundColor: '#64748B', opacity: 0.8 },
    applyBtnText: { color: '#FFFFFF', fontSize: 13, fontFamily: SwitzerFonts.semibold },
    applyNowBtn: {
      marginTop: 20,
      minHeight: 50,
      borderRadius: 18,
      backgroundColor: ACCENT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    applyNowBtnText: {
      color: '#FFFFFF',
      fontSize: 15.5,
      fontFamily: SwitzerFonts.semibold,
      includeFontPadding: false,
    },
    tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
    tag: {
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 14,
      backgroundColor: isDark ? t.primaryTint : '#F9DCDD',
    },
    tagText: { fontSize: 12, fontFamily: SwitzerFonts.medium, color: isDark ? t.text : '#C92F35' },
    body: { paddingHorizontal: 20, paddingTop: 6 },
    aboutHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 10,
    },
    sectionTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 21,
      lineHeight: 27,
      letterSpacing: -0.4,
      includeFontPadding: false,
      color: ink,
    },
    sectionGap: { marginTop: 22, marginBottom: 10 },
    budgetPill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 10,
      backgroundColor: isDark ? t.surfaceAlt : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? t.border : '#F0E3E4',
    },
    budgetLabel: { fontSize: 11, color: muted },
    budgetValue: { fontSize: 11, fontFamily: SwitzerFonts.bold, color: ink },
    bodyText: { fontSize: 14, lineHeight: 21, color: isDark ? t.textSecondary : '#4B4B53' },
    bullets: { gap: 9 },
    bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    bulletDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      marginTop: 8,
      backgroundColor: ACCENT,
    },
    posterCard: {
      marginTop: 10,
      borderRadius: 18,
      padding: 14,
      gap: 10,
      backgroundColor: isDark ? t.surface : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? t.border : '#F0E3E4',
    },
    postedByLabel: { fontSize: 12, color: muted },
    posterRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    posterAvatar: {
      width: 46,
      height: 46,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    posterAvatarText: { color: '#FFFFFF', fontSize: 16, fontFamily: SwitzerFonts.black },
    posterInfo: { flex: 1, flexShrink: 1, minWidth: 0, gap: 2 },
    posterName: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 17,
      lineHeight: 22,
      includeFontPadding: false,
      color: ink,
    },
    posterRole: { fontSize: 12, color: muted },
    costCoin: { width: 16, height: 16 },
  });
};

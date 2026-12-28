import React, { useCallback, useEffect, useState } from 'react';
import { playSound } from '@/store/sound';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  FadeOutLeft,
  FadeOutRight,
  useReducedMotion,
} from 'react-native-reanimated';
import {
  BackSource,
  SwipeBackContainer,
  SwipeBackHandle,
} from '@/components/navigation/SwipeBackContainer';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatValidTillDate } from './CalendarPickerSheet';
import { JobPreviewView } from './JobPreviewView';
import { MyListingsView } from './MyListingsView';
import { PostJobFormView } from './PostJobFormView';
import { POST_AD_COST } from './PostCostPill';
import { appToast } from '@/lib/toast';
import { ApiError } from '@/services/api/client';
import {
  createAdBazaarAd,
  fetchMyAdBazaarAds,
  RemoteAdBazaarOpportunity,
  updateAdProposalStatus,
  updateMyAdBazaarStatus,
} from '@/services/api/adbazaar.service';
import { getAdCoinBalance, spendAdCoins } from '@/features/wallet/walletData';
import { AdDetailsView } from './AdDetailsView';
import { ProposalDetailsView } from './ProposalDetailsView';
import { setPostedJobs, usePostedJobs } from '@/store/postedJobs';
import {
  AdProposal,
  JobPostDraft,
  ProposalStatus,
  PostedJobItem,
  makeCompanyInitials,
} from './jobPostData';

export type JobPostScreenKey = 'form' | 'preview' | 'listings' | 'ad' | 'proposal';

interface PostJobFlowProps {
  initialScreen?: JobPostScreenKey;
  /** Changes every time the + tab is tapped: jump back to the Post an Ad form from anywhere. */
  resetToken?: number;
  onClose: () => void;
  onOpenMenu: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
  /** What shows underneath while the first screen slides away (instead of the Home tab). */
  renderRootPrevious?: () => React.ReactNode;
}

const createEmptyDraft = (): JobPostDraft => ({
  title: '',
  company: '',
  category: '',
  duration: '',
  location: 'Karachi',
  budget: '',
  validTillDate: '',
  description: '',
  photoUri: null,
  featured: false,
});

const AVATAR_PALETTES: readonly (readonly [string, string])[] = [
  ['#EC2029', '#781016'],
  ['#1E293B', '#0F172A'],
  ['#2563EB', '#1E3A8A'],
  ['#0D9488', '#115E59'],
];

/**
 * Orchestrates the AdBazaar "+" Add a Job Post flow:
 * Post a Job -> Job Preview -> My Listings -> Ad details (info + proposals).
 */
export const PostJobFlow: React.FC<PostJobFlowProps> = ({
  initialScreen = 'form',
  resetToken,
  onClose,
  renderRootPrevious,
  onOpenMenu,
  onOpenSearch,
  onOpenNotifications,
}) => {
  const reduceMotion = useReducedMotion();

  const [screen, setScreen] = useState<JobPostScreenKey>(initialScreen);
  const [history, setHistory] = useState<JobPostScreenKey[]>([]);
  const [navDir, setNavDir] = useState<'forward' | 'back'>('forward');
  // True when the swipe container already played the slide: swap screens with no own animation.
  const [instant, setInstant] = useState(false);
  const swipeRef = React.useRef<SwipeBackHandle>(null);
  const theme = useAppTheme();

  const [draft, setDraft] = useState<JobPostDraft>(createEmptyDraft);
  const jobs = usePostedJobs();
  const setJobs = setPostedJobs;
  const [selectedAdId, setSelectedAdId] = useState<string | null>(null);
  const [selectedProposal, setSelectedProposal] = useState<AdProposal | null>(null);
  const [proposalStatuses, setProposalStatuses] = useState<Record<string, ProposalStatus>>({});
  const [justPublishedId, setJustPublishedId] = useState<string | null>(null);
  const publishingRef = React.useRef(false);

  const mapRemoteToPosted = useCallback(
    (item: RemoteAdBazaarOpportunity, idx: number): PostedJobItem => ({
      id: item.id,
      initials: item.initials || makeCompanyInitials(item.company),
      avatarColors: AVATAR_PALETTES[idx % AVATAR_PALETTES.length]!,
      title: item.title,
      company: item.company,
      location: item.location || 'Pakistan',
      category: item.category || 'General',
      postedLabel: item.posted || 'Today',
      budget: (item.budgetShort || '').replace(/^PKR\s+/i, '') || String(item.budget),
      validTillDate: item.duration || 'Flexible',
      description: item.description,
      status:
        (item.status || '').toLowerCase() === 'deactive' ||
        (item.status || '').toLowerCase() === 'rejected' ||
        (item.status || '').toLowerCase() === 'closed'
          ? 'Closed'
          : 'Active',
      photoUri: null,
    }),
    [],
  );

  // Sync the logged-in user's real ads from PostgreSQL into My Listings.
  useEffect(() => {
    const controller = new AbortController();
    fetchMyAdBazaarAds(controller.signal)
      .then((res) => {
        if (!res || !Array.isArray(res.ads)) return;
        setJobs(res.ads.map(mapRemoteToPosted));
      })
      .catch(() => {
        // Keep cached/local listings if unauthenticated or offline.
      });
    return () => controller.abort();
  }, [mapRemoteToPosted, setJobs]);

  const lastReset = React.useRef(resetToken);
  useEffect(() => {
    if (resetToken === lastReset.current) return;
    lastReset.current = resetToken;
    setNavDir('back');
    setInstant(false);
    setHistory([]);
    setDraft(createEmptyDraft());
    setScreen('form');
  }, [resetToken]);

  const navigateForward = useCallback(
    (next: JobPostScreenKey) => {
      setNavDir('forward');
      setInstant(false);
      setHistory((prev) => [...prev, screen]);
      setScreen(next);
    },
    [screen],
  );

  const navigateBack = useCallback(
    (slid = false) => {
      setNavDir('back');
      setInstant(slid);
      if (history.length > 0) {
        const target = history[history.length - 1];
        setHistory((prev) => prev.slice(0, -1));
        setScreen(target);
        return;
      }
      onClose();
    },
    [history, onClose],
  );

  // Header button / hardware back / edge swipe all go through the container's slide.
  const goBack = useCallback(() => {
    if (swipeRef.current) swipeRef.current.goBack();
    else navigateBack(false);
  }, [navigateBack]);

  const handleContainerBack = useCallback(
    (_source: BackSource, slid: boolean) => navigateBack(slid),
    [navigateBack],
  );

  const handlePublishJob = useCallback(async () => {
    if (publishingRef.current) return;
    // TODO: Re-enable AdCoin check after development.
    // if (!draft.id && getAdCoinBalance() < POST_AD_COST) {
    //   appToast.warning(
    //     'Insufficient AdCoins',
    //     `You need ${POST_AD_COST - getAdCoinBalance()} more AdCoins to post this ad. Top up from My Wallet.`,
    //   );
    //   return;
    // }
    const cleanTitle = draft.title.trim() || 'New Ad';
    const cleanCompany = draft.company.trim() || 'AdStreet Client';
    const cleanLocation = draft.location.trim() || 'Karachi';
    const cleanBudget = draft.budget.trim() || '0';
    const cleanCategory = draft.category.trim() || 'General';
    const cleanDuration = draft.duration.trim() || '1 Month';
    const cleanValidTill = draft.validTillDate.trim();
    const cleanDescription =
      draft.description.trim() ||
      'Lead campaign creative direction, visual storytelling, and client pitch decks.';

    if (draft.id) {
      playSound('success');
      setJobs((prev) =>
        prev.map((item) =>
          item.id === draft.id
            ? {
                ...item,
                initials: makeCompanyInitials(cleanCompany),
                title: cleanTitle,
                company: cleanCompany,
                location: cleanLocation,
                category: cleanCategory,
                budget: cleanBudget,
                validTillDate: cleanValidTill || 'Flexible',
                description: cleanDescription,
                photoUri: draft.photoUri,
                status: 'Active',
              }
            : item,
        ),
      );
      setJustPublishedId(draft.id);
    } else {
      publishingRef.current = true;
      try {
        const res = await createAdBazaarAd({
          title: cleanTitle,
          description: cleanDescription,
          budget: cleanBudget,
          category: cleanCategory,
          duration: cleanDuration,
          validTill: cleanValidTill || undefined,
        });
        // TODO: Re-enable AdCoin deduction after development.
        // spendAdCoins(POST_AD_COST, `Posted ad: ${cleanTitle}`);
        playSound('success');
        const created = mapRemoteToPosted(res.ad, jobs.length);
        setJobs((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
        setJustPublishedId(created.id);
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message
            : 'Unable to publish your ad. Please make sure you are logged in.';
        appToast.warning('Post Failed', msg);
        return;
      } finally {
        publishingRef.current = false;
      }
    }

    setDraft(createEmptyDraft());
    setNavDir('forward');
    setInstant(false);
    setHistory(['form']);
    setScreen('listings');
  }, [draft, jobs.length, mapRemoteToPosted, setJobs]);

  const handleEditJobFromList = useCallback((job: PostedJobItem) => {
    setDraft({
      id: job.id,
      title: job.title,
      company: job.company,
      category: job.category,
      duration: '2 Month(s)',
      location: job.location,
      budget: job.budget,
      validTillDate: job.validTillDate,
      description: job.description,
      photoUri: job.photoUri ?? null,
    });
    setNavDir('back');
    setInstant(false);
    setHistory(['listings']);
    setScreen('form');
  }, []);

  const handleCloseJob = useCallback(async (id: string) => {
    try {
      await updateMyAdBazaarStatus(id, 'Deactive');
      setJobs((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'Closed' } : item)),
      );
      appToast.info('Ad Deactivated', 'Your ad is now set to Deactive.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to deactivate ad. Please try again.';
      appToast.warning('Update Failed', msg);
    }
  }, [setJobs]);

  const handleRenewJob = useCallback(async (id: string) => {
    try {
      await updateMyAdBazaarStatus(id, 'Active');
      setJobs((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: 'Active', postedLabel: 'Updated today' }
            : item,
        ),
      );
      appToast.success('Ad Activated', 'Your ad is now Active.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to activate ad. Please try again.';
      appToast.warning('Update Failed', msg);
    }
  }, [setJobs]);

  const handleCreateNewJob = useCallback(() => {
    setDraft(createEmptyDraft());
    setJustPublishedId(null);
    setNavDir('back');
    setInstant(false);
    setHistory([]);
    setScreen('form');
  }, []);

  const selectedJob = jobs.find((j) => j.id === selectedAdId) ?? null;

  const enteringAnim =
    instant
      ? undefined
      : reduceMotion
        ? FadeIn.duration(120)
        : (navDir === 'forward' ? FadeInRight : FadeInLeft).duration(220);

  const exitingAnim =
    instant
      ? undefined
      : reduceMotion
        ? FadeOut.duration(120)
        : (navDir === 'forward' ? FadeOutLeft : FadeOutRight).duration(180);

  const renderScreen = (key: JobPostScreenKey) => {
    switch (key) {
      case 'form':
        return (
          <PostJobFormView
            draft={draft}
            isEditing={Boolean(draft.id)}
            onChangeDraft={setDraft}
            onReviewJob={() => navigateForward('preview')}
            onBack={goBack}
            onOpenMyListings={() => navigateForward('listings')}
            onOpenMenu={onOpenMenu}
            onOpenSearch={onOpenSearch}
            onOpenNotifications={onOpenNotifications}
          />
        );
      case 'preview':
        return (
          <JobPreviewView
            draft={draft}
            onEdit={goBack}
            onPublish={handlePublishJob}
            onOpenMenu={onOpenMenu}
            onOpenSearch={onOpenSearch}
            onOpenNotifications={onOpenNotifications}
          />
        );
      case 'listings':
        return (
          <MyListingsView
            jobs={jobs}
            justPublishedId={justPublishedId}
            onEditJob={handleEditJobFromList}
            onCloseJob={handleCloseJob}
            onRenewJob={handleRenewJob}
            onCreateNewJob={handleCreateNewJob}
            onOpenAd={(job) => {
              setSelectedAdId(job.id);
              navigateForward('ad');
            }}
            onBack={goBack}
            onOpenMenu={onOpenMenu}
            onOpenSearch={onOpenSearch}
            onOpenNotifications={onOpenNotifications}
          />
        );
      case 'ad':
        return selectedJob ? (
          <AdDetailsView
            job={selectedJob}
            onBack={goBack}
            onEdit={handleEditJobFromList}
            statusOverrides={proposalStatuses}
            onOpenProposal={(p) => {
              setSelectedProposal(p);
              navigateForward('proposal');
            }}
            onOpenSearch={onOpenSearch}
            onOpenNotifications={onOpenNotifications}
          />
        ) : null;
      case 'proposal':
        return selectedProposal ? (
          <ProposalDetailsView
            proposal={selectedProposal}
            status={proposalStatuses[selectedProposal.id] ?? selectedProposal.status}
            onSetStatus={(id, status) => {
              setProposalStatuses((prev) => ({ ...prev, [id]: status }));
              updateAdProposalStatus(id, status).catch(() => {
                appToast.warning('Update Failed', 'Could not update proposal status.');
              });
            }}
            onBack={goBack}
            onOpenSearch={onOpenSearch}
            onOpenNotifications={onOpenNotifications}
          />
        ) : null;
    }
  };

  const previousKey = history.length > 0 ? history[history.length - 1] : null;

  return (
    <SwipeBackContainer
      ref={swipeRef}
      onBack={handleContainerBack}
      backgroundColor={theme.canvas}
      resetKey={`${screen}-${history.length}`}
      previousMounted={!previousKey && !renderRootPrevious}
      renderPrevious={
        previousKey ? () => renderScreen(previousKey) : (renderRootPrevious ?? (() => null))
      }>
      <View style={styles.root}>
        <Animated.View
          key={`jobpost-${screen}`}
          entering={enteringAnim}
          exiting={exitingAnim}
          style={styles.stage}>
          {renderScreen(screen)}
        </Animated.View>
      </View>
    </SwipeBackContainer>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stage: {
    flex: 1,
  },
});

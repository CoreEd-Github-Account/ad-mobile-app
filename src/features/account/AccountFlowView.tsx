import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  FadeOutLeft,
  FadeOutRight,
  useReducedMotion,
} from 'react-native-reanimated';
import { ScreenStatusBar } from '@/components/navigation/ScreenStatusBar';
import {
  BackSource,
  SwipeBackContainer,
  SwipeBackHandle,
} from '@/components/navigation/SwipeBackContainer';
import { PauseableLayer } from '@/components/navigation/ScreenPauseContext';
import { ModalNavProvider } from '@/components/navigation/ModalNavContext';
import { resetAccountState } from '@/store/account';
import { addProposal } from '@/store/freelancer';
import { setHomeMenuOpen } from '@/store/homeMenu';
import { appToast } from '@/lib/toast';
import { useAppTheme } from '@/theme/useAppTheme';
import { PostJobFlow } from '@/features/jobpost/PostJobFlow';
import { AdTalentFlowView } from '@/features/adtalent/AdTalentFlowView';
import { FreelancerFlow } from '@/features/freelancer/FreelancerFlow';
import { WalletFlowView } from '@/features/wallet/WalletFlowView';
import { GlobalSearchView } from '@/features/search/GlobalSearchView';
import { NotificationsScreenView } from '@/features/notifications/NotificationsScreenView';
import { AdBazaarScreenView } from '@/features/adbazaar/AdBazaarScreenView';
import { AdBazaarCategoryScreenView } from '@/features/adbazaar/AdBazaarCategoryScreenView';
import { AdBazaarQuickCategory } from '@/features/adbazaar/adBazaarData';
import { JobDetailsScreenView } from '@/features/adbazaar/JobDetailsScreenView';
import { ApplyJobScreenView } from '@/features/adbazaar/ApplyJobScreenView';
import { JobListing } from '@/features/adbazaar/PopularJobs';
import { AdLeaksFlowView } from '@/features/adleaks/AdLeaksFlowView';
import {
  HelpSupportView,
  PaymentMethodsView,
  SecuritySettingsView,
} from './AccountExtrasView';
import { AccountSettingsView, AccountSubRoute } from './AccountSettingsView';
import { EditProfileView } from './EditProfileView';
import { LanguageRegionView } from './LanguageRegionView';
import { MyJobsView } from './MyJobsView';
import { MyProjectsView } from './MyProjectsView';
import { MyReviewsView } from './MyReviewsView';
import { MyProfileView } from './MyProfileView';
import { NotificationPrefsView } from './NotificationPrefsView';
import { PrivacySettingsView } from './PrivacySettingsView';
import { FontSizeView } from '@/features/auth/FontSizeView';
import { markFontScaleConfigured } from '@/store/fontScale';

type ModalOverlay =
  | { kind: 'listings' }
  | { kind: 'post-job' }
  | { kind: 'adtalent'; jobId?: string }
  | { kind: 'adtalent-post' }
  | { kind: 'proposals' }
  | { kind: 'wallet' }
  | { kind: 'search' }
  | { kind: 'notifications' }
  | { kind: 'adbazaar' }
  | { kind: 'adbazaar-category'; category: AdBazaarQuickCategory }
  | { kind: 'job-details'; job: JobListing }
  | { kind: 'apply-job'; job: JobListing }
  | { kind: 'adleaks' };

interface AccountFlowViewProps {
  initialStep?: AccountSubRoute;
  onBack: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
  onLogoutComplete?: () => void;
  /** Optional external overrides; by default these open inside the modal stack. */
  onOpenListings?: () => void;
  onOpenJobs?: () => void;
  /** Opens one AdTalent job (from the My Jobs page). */
  onOpenJob?: (jobId: string) => void;
  /** Closes the modal and opens AdTalent -> Add Job page. */
  onAddTalentJob?: () => void;
  onOpenProposals?: () => void;
  onOpenWallet?: () => void;
  renderPreviousScreen?: () => React.ReactNode;
}

/**
 * Unified Account, My Profile & Settings navigation flow implementing Figma nodes:
 * - 278:2372 My Profile
 * - 278:2850 Edit Profile
 * - 278:3027 Account & Settings
 * - 279:3338 Notification Preferences
 * - 286:68   Language & Region
 * - 290:431  Privacy
 * - 292:1022 Log out confirmation modal
 * - 299:1220 Delete Your Account confirmation modal
 */
export const AccountFlowView: React.FC<AccountFlowViewProps> = ({
  initialStep = 'profile',
  onBack,
  onOpenSearch,
  onOpenNotifications,
  onLogoutComplete,
  onOpenListings,
  onOpenJobs,
  onOpenJob,
  onAddTalentJob,
  onOpenProposals,
  onOpenWallet,
  renderPreviousScreen,
}) => {
  const theme = useAppTheme();
  const reduceMotion = useReducedMotion() ?? false;
  const swipeBackRef = useRef<SwipeBackHandle>(null);

  const [step, setStep] = useState<AccountSubRoute>(initialStep);
  const [myJobsTab, setMyJobsTab] = useState<'posted' | 'applications'>('applications');
  const [history, setHistory] = useState<AccountSubRoute[]>([]);
  const [overlays, setOverlays] = useState<ModalOverlay[]>([]);
  const [navDir, setNavDir] = useState<'forward' | 'back'>('forward');
  const [instant, setInstant] = useState(false);
  const applyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (applyTimerRef.current) clearTimeout(applyTimerRef.current);
    };
  }, []);

  // Sync if caller switches entry route while mounted (e.g., from SideDrawer)
  useEffect(() => {
    if (applyTimerRef.current) {
      clearTimeout(applyTimerRef.current);
      applyTimerRef.current = null;
    }
    setStep(initialStep);
    setHistory([]);
    setOverlays([]);
    setNavDir('forward');
    setInstant(false);
  }, [initialStep]);

  const pushOverlay = useCallback((next: ModalOverlay) => {
    setOverlays((prev) => {
      const top = prev[prev.length - 1];
      if (
        top &&
        top.kind === next.kind &&
        (next.kind === 'search' || next.kind === 'notifications' || next.kind === 'wallet')
      ) {
        return prev;
      }
      return [...prev, next];
    });
  }, []);

  const popOverlay = useCallback(() => {
    if (applyTimerRef.current) {
      clearTimeout(applyTimerRef.current);
      applyTimerRef.current = null;
    }
    setOverlays((prev) => prev.slice(0, -1));
  }, []);

  const navigateForward = useCallback(
    (next: AccountSubRoute) => {
      if (next === step) return;
      setNavDir('forward');
      setInstant(false);
      setHistory((prev) => [...prev, step]);
      setStep(next);
    },
    [step],
  );

  const previousStep: AccountSubRoute | null =
    history.length > 0 ? history[history.length - 1] : null;

  const navigateBack = useCallback(
    (slid = false) => {
      setNavDir('back');
      setInstant(slid);
      if (history.length > 0) {
        const target = history[history.length - 1];
        setHistory((prev) => prev.slice(0, -1));
        setStep(target);
        return;
      }
      onBack();
    },
    [history, onBack],
  );

  const goBack = useCallback(() => {
    if (swipeBackRef.current) swipeBackRef.current.goBack();
    else navigateBack(false);
  }, [navigateBack]);

  const handleContainerBack = useCallback(
    (_source: BackSource, slid: boolean) => {
      navigateBack(slid);
    },
    [navigateBack],
  );

  const handleOpenMenu = () => setHomeMenuOpen(true);

  const handleLogoutConfirmed = () => {
    appToast.info('Signed out', 'Come back to AdStreet anytime.');
    onLogoutComplete?.();
  };

  const handleDeleteConfirmed = () => {
    resetAccountState();
    appToast.warning('Account deleted', 'Your local account profile has been removed.');
    onLogoutComplete?.();
  };

  const enteringAnim = instant
    ? undefined
    : reduceMotion
      ? FadeIn.duration(120)
      : (navDir === 'forward' ? FadeInRight : FadeInLeft)
          .duration(250)
          .easing(Easing.bezier(0.22, 1, 0.36, 1));

  const exitingAnim = instant
    ? undefined
    : reduceMotion
      ? FadeOut.duration(120)
      : (navDir === 'forward' ? FadeOutLeft : FadeOutRight)
          .duration(190)
          .easing(Easing.bezier(0.32, 0, 0.67, 0));

  const handleOpenSearch = useCallback(() => {
    if (onOpenSearch) {
      onOpenSearch();
      return;
    }
    pushOverlay({ kind: 'search' });
  }, [onOpenSearch, pushOverlay]);

  const handleOpenNotifications = useCallback(() => {
    if (onOpenNotifications) {
      onOpenNotifications();
      return;
    }
    pushOverlay({ kind: 'notifications' });
  }, [onOpenNotifications, pushOverlay]);

  const handleOpenListings = useCallback(() => {
    if (onOpenListings) {
      onOpenListings();
      return;
    }
    pushOverlay({ kind: 'listings' });
  }, [onOpenListings, pushOverlay]);

  const handleOpenJobs = useCallback(() => {
    if (onOpenJobs) {
      onOpenJobs();
      return;
    }
    pushOverlay({ kind: 'adtalent' });
  }, [onOpenJobs, pushOverlay]);

  const handleOpenJob = useCallback(
    (jobId: string) => {
      if (onOpenJob) {
        onOpenJob(jobId);
        return;
      }
      pushOverlay({ kind: 'adtalent', jobId });
    },
    [onOpenJob, pushOverlay],
  );

  const handleOpenProposals = useCallback(() => {
    if (onOpenProposals) {
      onOpenProposals();
      return;
    }
    pushOverlay({ kind: 'proposals' });
  }, [onOpenProposals, pushOverlay]);

  const handleOpenWallet = useCallback(() => {
    if (onOpenWallet) {
      onOpenWallet();
      return;
    }
    pushOverlay({ kind: 'wallet' });
  }, [onOpenWallet, pushOverlay]);

  const commonActions = {
    onBack: goBack,
    onEditProfile: () => navigateForward('edit-profile'),
    onOpenMenu: handleOpenMenu,
    onOpenSearch: handleOpenSearch,
    onOpenNotifications: handleOpenNotifications,
  };

  const renderStep = (key: AccountSubRoute) => {
    switch (key) {
      case 'profile':
        return (
          <MyProfileView
            {...commonActions}
            onOpenSettings={() => navigateForward('settings')}
            onOpenListings={handleOpenListings}
            onOpenJobs={(tab = 'applications') => {
              setMyJobsTab(tab);
              navigateForward('my-jobs');
            }}
            onOpenProposals={() => navigateForward('my-projects')}
            onOpenWallet={handleOpenWallet}
            onOpenReviews={() => navigateForward('my-reviews')}
            onOpenPrivacy={() => navigateForward('privacy')}
            onOpenFontSize={() => navigateForward('font-size')}
          />
        );
      case 'font-size':
        return (
          <FontSizeView
            onContinue={() => {
              markFontScaleConfigured();
              goBack();
            }}
          />
        );
      case 'my-reviews':
        return <MyReviewsView {...commonActions} />;
      case 'my-jobs':
        return (
          <MyJobsView
            {...commonActions}
            initialTab={myJobsTab}
            onOpenJob={handleOpenJob}
            onBrowseJobs={handleOpenJobs}
            onAddJob={() => {
              if (onAddTalentJob) {
                onAddTalentJob();
                return;
              }
              pushOverlay({ kind: 'adtalent-post' });
            }}
          />
        );
      case 'my-projects':
        return (
          <MyProjectsView
            {...commonActions}
            onOpenProject={handleOpenProposals}
            onOpenListings={handleOpenListings}
            onBrowseJobs={() => pushOverlay({ kind: 'adbazaar' })}
          />
        );
      case 'edit-profile':
        return (
          <EditProfileView
            onBack={goBack}
            onSaved={goBack}
            onOpenMenu={handleOpenMenu}
            onOpenSearch={handleOpenSearch}
            onOpenNotifications={handleOpenNotifications}
          />
        );
      case 'settings':
        return (
          <AccountSettingsView
            {...commonActions}
            onNavigate={navigateForward}
            onLogoutConfirmed={handleLogoutConfirmed}
            onDeleteConfirmed={handleDeleteConfirmed}
          />
        );
      case 'notif-prefs':
        return <NotificationPrefsView {...commonActions} />;
      case 'lang-region':
        return <LanguageRegionView {...commonActions} />;
      case 'privacy':
        return <PrivacySettingsView {...commonActions} />;
      case 'payments':
        return <PaymentMethodsView {...commonActions} />;
      case 'security':
        return <SecuritySettingsView {...commonActions} />;
      case 'help':
        return <HelpSupportView {...commonActions} />;
    }
  };

  const bgCanvas = theme.scheme === 'dark' ? theme.canvas : '#F9F2F2';

  const renderOverlay = (ov: ModalOverlay, index: number) => {
    const isTop = index === overlays.length - 1;
    let content: React.ReactNode = null;
    switch (ov.kind) {
      case 'listings':
        content = (
          <PostJobFlow
            initialScreen="listings"
            onClose={popOverlay}
            onOpenMenu={handleOpenMenu}
            onOpenSearch={() => pushOverlay({ kind: 'search' })}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
          />
        );
        break;
      case 'post-job':
        content = (
          <PostJobFlow
            initialScreen="form"
            onClose={popOverlay}
            onOpenMenu={handleOpenMenu}
            onOpenSearch={() => pushOverlay({ kind: 'search' })}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
          />
        );
        break;
      case 'adtalent':
        content = (
          <AdTalentFlowView
            initialJobId={ov.jobId}
            onBack={popOverlay}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
          />
        );
        break;
      case 'adtalent-post':
        content = (
          <AdTalentFlowView
            initialPostOpen
            onBack={popOverlay}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
          />
        );
        break;
      case 'proposals':
        content = (
          <FreelancerFlow
            onClose={popOverlay}
            onOpenMenu={handleOpenMenu}
            onOpenSearch={() => pushOverlay({ kind: 'search' })}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
            onBrowseJobs={() => pushOverlay({ kind: 'adbazaar' })}
          />
        );
        break;
      case 'wallet':
        content = (
          <WalletFlowView
            onBack={popOverlay}
            onOpenSearch={() => pushOverlay({ kind: 'search' })}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
            hideHeader
          />
        );
        break;
      case 'search':
        content = (
          <SwipeBackContainer
            onBack={popOverlay}
            previousMounted
            backgroundColor={bgCanvas}>
            <GlobalSearchView
              onBack={popOverlay}
              onOpenMenu={handleOpenMenu}
              onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
              onPressJob={(job) => pushOverlay({ kind: 'job-details', job })}
              onOpenAdBazaar={() => pushOverlay({ kind: 'adbazaar' })}
              onOpenAdLeaks={() => pushOverlay({ kind: 'adleaks' })}
              onPostJob={() => pushOverlay({ kind: 'post-job' })}
            />
          </SwipeBackContainer>
        );
        break;
      case 'notifications':
        content = (
          <SwipeBackContainer
            onBack={popOverlay}
            previousMounted
            backgroundColor={bgCanvas}>
            <NotificationsScreenView
              onBack={popOverlay}
              onOpenMenu={handleOpenMenu}
              onOpenSearch={() => pushOverlay({ kind: 'search' })}
              onOpenWallet={() => pushOverlay({ kind: 'wallet' })}
              onNavigateTarget={(target) => {
                if (target === 'adbazaar') pushOverlay({ kind: 'adbazaar' });
                else if (target === 'adleaks') pushOverlay({ kind: 'adleaks' });
                else if (target === 'payments') pushOverlay({ kind: 'wallet' });
              }}
            />
          </SwipeBackContainer>
        );
        break;
      case 'adbazaar':
        content = (
          <AdBazaarScreenView
            onBack={popOverlay}
            onSelectCategory={(category) => pushOverlay({ kind: 'adbazaar-category', category })}
            onPressJob={(job) => pushOverlay({ kind: 'job-details', job })}
            onOpenSearch={() => pushOverlay({ kind: 'search' })}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
            onPostAd={() => pushOverlay({ kind: 'post-job' })}
            paused={!isTop}
          />
        );
        break;
      case 'adbazaar-category':
        content = (
          <AdBazaarCategoryScreenView
            category={ov.category}
            onBack={popOverlay}
            onPressJob={(job) => pushOverlay({ kind: 'job-details', job })}
          />
        );
        break;
      case 'job-details':
        content = (
          <JobDetailsScreenView
            job={ov.job}
            onBack={popOverlay}
            onApply={(job) => pushOverlay({ kind: 'apply-job', job })}
          />
        );
        break;
      case 'apply-job':
        content = (
          <ApplyJobScreenView
            job={ov.job}
            onBack={popOverlay}
            onSubmitted={(job, d) => {
              addProposal(job, d.message, d.budget);
              if (applyTimerRef.current) clearTimeout(applyTimerRef.current);
              applyTimerRef.current = setTimeout(() => {
                applyTimerRef.current = null;
                setOverlays((prev) => [
                  ...prev.filter((o) => o.kind !== 'apply-job' && o.kind !== 'job-details'),
                  { kind: 'proposals' },
                ]);
              }, 700);
            }}
          />
        );
        break;
      case 'adleaks':
        content = (
          <AdLeaksFlowView
            onBack={popOverlay}
            onOpenSearch={() => pushOverlay({ kind: 'search' })}
            onOpenNotifications={() => pushOverlay({ kind: 'notifications' })}
          />
        );
        break;
    }

    return (
      <Animated.View
        key={`modal-ov-${index}-${ov.kind}`}
        entering={
          reduceMotion
            ? FadeIn.duration(120)
            : FadeInRight.duration(260).easing(Easing.bezier(0.22, 1, 0.36, 1))
        }
        exiting={
          reduceMotion
            ? FadeOut.duration(110)
            : FadeOutRight.duration(200).easing(Easing.bezier(0.32, 0, 0.67, 0))
        }
        style={StyleSheet.absoluteFill}>
        <PauseableLayer paused={!isTop} style={StyleSheet.absoluteFill}>
          {content}
        </PauseableLayer>
      </Animated.View>
    );
  };

  const modalNavValue = React.useMemo(
    () => ({
      openSearch: handleOpenSearch,
      openNotifications: handleOpenNotifications,
      openWallet: handleOpenWallet,
    }),
    [handleOpenSearch, handleOpenNotifications, handleOpenWallet],
  );

  return (
    <ModalNavProvider value={modalNavValue}>
      <View style={[styles.root, { backgroundColor: bgCanvas }]}>
        <PauseableLayer paused={overlays.length > 0} style={styles.root}>
          <SwipeBackContainer
            ref={swipeBackRef}
            onBack={handleContainerBack}
            resetKey={`${step}-${history.length}`}
            backgroundColor={bgCanvas}
            renderPrevious={() =>
              previousStep ? renderStep(previousStep) : renderPreviousScreen?.()
            }
            previousMounted={!previousStep}>
            <View style={[styles.root, { backgroundColor: bgCanvas }]}>
              <ScreenStatusBar style="light" />
              <Animated.View
                key={`account-${step}`}
                entering={enteringAnim}
                exiting={exitingAnim}
                style={styles.stage}>
                {renderStep(step)}
              </Animated.View>
            </View>
          </SwipeBackContainer>
        </PauseableLayer>
        {overlays.map(renderOverlay)}
      </View>
    </ModalNavProvider>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  stage: { flex: 1 },
});

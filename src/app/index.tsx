import { useAppTheme } from '@/theme/useAppTheme';
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { useLocalSearchParams } from 'expo-router';
import { SplashScreenView } from '@/features/splash/SplashScreenView';
import { OnboardingScreenView } from '@/features/onboarding/OnboardingScreenView';
import { FreelancerFlow } from '@/features/freelancer/FreelancerFlow';
import { SignUpFlow } from '@/features/auth/SignUpFlow';
import { HomeScreenView, HomeMenuHandlers } from '@/features/home/HomeScreenView';
import { setOpenNotificationsHandler, setOpenSearchHandler, setOpenWalletHandler } from '@/store/navActions';
import { useLiveNotifications } from '@/store/notifications';
import { HomeMenuHost } from '@/features/home/HomeMenuHost';
import { WelcomeSignupModal } from '@/features/home/WelcomeSignupModal';
import { AdBazaarScreenView } from '@/features/adbazaar/AdBazaarScreenView';
import { FontSizeView } from '@/features/auth/FontSizeView';
import { hasConfiguredFontScale, markFontScaleConfigured } from '@/store/fontScale';
import { AdLeaksFlowView, AdLeaksStep } from '@/features/adleaks/AdLeaksFlowView';
import { AdGuruFlowView, AdGuruStep } from '@/features/adguru/AdGuruFlowView';
import type { AdGuruTab } from '@/features/adguru/adGuruData';
import { AdReadFlowView, AdReadStep } from '@/features/adread/AdReadFlowView';
import { AdTalentFlowView } from '@/features/adtalent/AdTalentFlowView';
import { AdProFlowView } from '@/features/adpro/AdProFlowView';
import { AdBooksFlowView, AdBooksStep } from '@/features/adbooks/AdBooksFlowView';
import type { AdBooksHubTab } from '@/features/adbooks/adBooksData';
import { AdMeetFlowView, AdMeetStep } from '@/features/admeet/AdMeetFlowView';
import type { ChatStep } from '@/features/chat/ChatFlowView';
import { WalletFlowView, WalletStep } from '@/features/wallet/WalletFlowView';
import { AccountFlowView } from '@/features/account/AccountFlowView';
import { FullScreenModal, type ModalOrigin } from '@/components/navigation/FullScreenModal';
import { PauseableLayer } from '@/components/navigation/ScreenPauseContext';
import { tabIconAnchor } from '@/features/home/LiquidTabBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AccountSubRoute } from '@/features/account/AccountSettingsView';
import { AdBazaarCategoryScreenView } from '@/features/adbazaar/AdBazaarCategoryScreenView';
import {
  ADBAZAAR_QUICK_CATEGORIES,
  AdBazaarQuickCategory,
} from '@/features/adbazaar/adBazaarData';
import { addProposal } from '@/store/freelancer';
import { setHomeMenuOpen } from '@/store/homeMenu';
import { PostJobFlow } from '@/features/jobpost/PostJobFlow';
import { ApplyJobScreenView } from '@/features/adbazaar/ApplyJobScreenView';
import { JobDetailsScreenView } from '@/features/adbazaar/JobDetailsScreenView';
import { JobListing } from '@/features/adbazaar/PopularJobs';
import type { HomeTab } from '@/features/home/LiquidTabBar';
import { GlobalTabBar } from '@/components/navigation/FloatingTabBarOverlay';
import { BlurTargetView } from 'expo-blur';
import { SwitzerFonts } from '@/constants/typography';
import { HapticPressable } from '@/components/ui/HapticPressable';

type AppScreen = 'splash' | 'onboarding' | 'signup' | 'fontsize' | 'home';
const APP_SCREENS: readonly AppScreen[] = ['splash', 'onboarding', 'signup', 'fontsize', 'home'];

export default function AppEntry() {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  // Dev-only deep link for fast UI inspection and the screenshot harness: /?screen=signup&step=5
  // (screen: splash | onboarding | signup | home, step: 1-12). Ignored outside __DEV__.
  const params = useLocalSearchParams<{
    screen?: string;
    step?: string;
    open?: string;
    tab?: string;
    jobStep?: string;
    leakStep?: string;
    guruStep?: string;
    guruTab?: string;
    readStep?: string;
    booksStep?: string;
    booksTab?: string;
    meetStep?: string;
    chatStep?: string;
    walletStep?: string;
    accountStep?: string;
  }>();
  const devScreen = __DEV__ ? APP_SCREENS.find((s) => s === params.screen) : undefined;
  const devStep = __DEV__ ? Number(params.step) : NaN;
  const devJobStep =
    __DEV__ &&
    (params.jobStep === 'form' ||
      params.jobStep === 'preview' ||
      params.jobStep === 'listings' ||
      params.jobStep === 'ad')
      ? params.jobStep
      : undefined;
  const devLeakStep: AdLeaksStep | undefined =
    __DEV__ &&
    (params.leakStep === 'feed' ||
      params.leakStep === 'article' ||
      params.leakStep === 'submit')
      ? params.leakStep
      : undefined;
  const devGuruStep: AdGuruStep | undefined =
    __DEV__ &&
    (params.guruStep === 'hub' ||
      params.guruStep === 'course-detail' ||
      params.guruStep === 'course-player' ||
      params.guruStep === 'my-courses' ||
      params.guruStep === 'booking' ||
      params.guruStep === 'thread')
      ? params.guruStep
      : undefined;
  const devGuruTab: AdGuruTab | undefined =
    __DEV__ &&
    (params.guruTab === 'trainings' ||
      params.guruTab === 'courses' ||
      params.guruTab === 'activities')
      ? params.guruTab
      : undefined;
  const devReadStep: AdReadStep | undefined =
    __DEV__ &&
    (params.readStep === 'hub' ||
      params.readStep === 'player' ||
      params.readStep === 'thread')
      ? params.readStep
      : undefined;
  const devBooksStep: AdBooksStep | undefined =
    __DEV__ &&
    (params.booksStep === 'hub' ||
      params.booksStep === 'company-detail' ||
      params.booksStep === 'add-company' ||
      params.booksStep === 'guru-profile' ||
      params.booksStep === 'guru-booking' ||
      params.booksStep === 'order-summary' ||
      params.booksStep === 'booking-status')
      ? params.booksStep
      : undefined;
  const devBooksTab: AdBooksHubTab | undefined =
    __DEV__ &&
    (params.booksTab === 'companies' || params.booksTab === 'gurus')
      ? params.booksTab
      : undefined;
  const devMeetStep: AdMeetStep | undefined =
    __DEV__ &&
    (params.meetStep === 'hub' ||
      params.meetStep === 'event-detail' ||
      params.meetStep === 'checkout')
      // Disabled AdMeet features (commented out, kept for future re-enable):
      // || params.meetStep === 'my-tickets'
      // || params.meetStep === 'create-event'
      // || params.meetStep === 'session-info'
      // || params.meetStep === 'live-session'
      // || params.meetStep === 'create-room'
      ? params.meetStep
      : undefined;
  const devChatStep: ChatStep | undefined =
    __DEV__ &&
    (params.chatStep === 'inbox' ||
      params.chatStep === 'thread' ||
      params.chatStep === 'new-group')
      ? params.chatStep
      : undefined;
  const devWalletStep: WalletStep | undefined =
    __DEV__ && (params.walletStep === 'wallet' || params.walletStep === 'buy-coins')
      ? params.walletStep
      : undefined;
  const VALID_ACCOUNT_STEPS: readonly AccountSubRoute[] = [
    'profile',
    'edit-profile',
    'settings',
    'notif-prefs',
    'lang-region',
    'payments',
    'privacy',
    'security',
    'help',
  ];
  const devAccountStep = __DEV__
    ? VALID_ACCOUNT_STEPS.find((s) => s === params.accountStep)
    : undefined;
  const initialScreen: AppScreen = devScreen ?? 'splash';
  const initialSignUpStep = (
    Number.isInteger(devStep) && devStep >= 1 && devStep <= 12 ? devStep : 11
  ) as NonNullable<React.ComponentProps<typeof SignUpFlow>['initialStep']>;

  const [currentScreen, setCurrentScreen] = useState<AppScreen>(initialScreen);
  // Category page shown on top of Home (Home stays mounted underneath, so back is a pure slide-off).
  // Dev deep link: /?screen=home&open=adbazaar|adleaks|adguru|adread|adbooks|admeet|adpro|adtalent|wallet
  const [openCategory, setOpenCategory] = useState<
    'adbazaar' | 'adleaks' | 'adguru' | 'adread' | 'adbooks' | 'admeet' | 'adpro' | 'adtalent' | 'wallet' | null
  >(
    __DEV__ && (params.open === 'adbazaar' || params.open === 'creators')
      ? 'adbazaar'
      : __DEV__ && params.open === 'adleaks'
        ? 'adleaks'
        : __DEV__ && params.open === 'adguru'
          ? 'adguru'
          : __DEV__ && params.open === 'adread'
            ? 'adread'
            : __DEV__ && params.open === 'adbooks'
              ? 'adbooks'
              : __DEV__ && params.open === 'admeet'
                ? 'admeet'
                : __DEV__ && params.open === 'adpro'
                  ? 'adpro'
                  : __DEV__ && params.open === 'adtalent'
                    ? 'adtalent'
                  : __DEV__ && params.open === 'wallet'
                    ? 'wallet'
                    : null,
  );
  const [adGuruStep, setAdGuruStep] = useState<AdGuruStep>(devGuruStep ?? 'hub');
  const [adReadStep, setAdReadStep] = useState<AdReadStep>(devReadStep ?? 'hub');
  const [adMeetStep, setAdMeetStep] = useState<AdMeetStep>(devMeetStep ?? 'hub');
  const [chatStep, setChatStep] = useState<ChatStep>(devChatStep ?? 'inbox');
  const [selectedBazaarCategory, setSelectedBazaarCategory] = useState<AdBazaarQuickCategory | null>(
    __DEV__ && params.open === 'creators' ? ADBAZAAR_QUICK_CATEGORIES[0] : null,
  );
  const [adMeetEventId, setAdMeetEventId] = useState<string | undefined>(undefined);
  const [adLeakArticleId, setAdLeakArticleId] = useState<string | undefined>(undefined);
  // Opened a page from My Profile / My Jobs? No longer needed to escape the modal: AccountFlowView
  // keeps every modal-opened flow inside FullScreenModal.
  const [adTalentJobId, setAdTalentJobId] = useState<string | undefined>(undefined);
  const [adReadEpisodeId, setAdReadEpisodeId] = useState<string | undefined>(undefined);
  const [adGuruItemId, setAdGuruItemId] = useState<string | undefined>(undefined);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [applyJob, setApplyJob] = useState<JobListing | null>(null);
  const applyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (applyTimerRef.current) clearTimeout(applyTimerRef.current);
    };
  }, []);
  const [openAccountStep, setOpenAccountStep] = useState<AccountSubRoute | null>(
    __DEV__ && params.open === 'account' ? (devAccountStep ?? 'profile') : null,
  );
  // My Profile / Settings open as a full-screen modal (slide up, drag down to dismiss). The modal keeps
  // rendering its last page while it slides out, and the floating tab bar stays hidden until it is gone.
  const [lastAccountStep, setLastAccountStep] = useState<AccountSubRoute>('profile');
  // true once the modal fully covers the screen: only then does the floating tab bar disappear
  const [accountCovering, setAccountCovering] = useState(false);
  // where the modal grows out of (the Profile tab icon); null = slide up from the bottom
  const [accountOrigin, setAccountOrigin] = useState<ModalOrigin | null>(null);
  // true when coming back to My Profile from a page that was opened from it: no slide, it is already there
  const [accountInstant, setAccountInstant] = useState(false);
  useEffect(() => {
    if (!openAccountStep) return;
    setLastAccountStep(openAccountStep);
  }, [openAccountStep]);
  useEffect(() => {
    // closing starts: bring the tab bar back so the bubble can shrink into its icon
    if (!openAccountStep) setAccountCovering(false);
  }, [openAccountStep]);
  const accountStepShown = openAccountStep ?? lastAccountStep;
  const openAccountModal = (step: AccountSubRoute, instant = false, origin: ModalOrigin | null = null) => {
    setAccountInstant(instant);
    setAccountOrigin(origin);
    setOpenAccountStep(step);
  };
  // Floating tab bar tapped on an inner page: close every pushed page and show that Home tab.
  const [homeTab, setHomeTab] = useState<HomeTab>(
    __DEV__ && params.tab === 'search'
      ? 'search'
      : __DEV__ && params.tab === 'chat'
        ? 'chat'
        : __DEV__ && params.tab === 'notifications'
          ? 'notifications'
          : __DEV__ && params.tab === 'add'
            ? 'add'
            : 'home',
  );
  const blurTargetRef = useRef<React.ComponentRef<typeof View>>(null);
  const [addTapKey, setAddTapKey] = useState(0);
  // Tapping + on the floating bar while AdLeaks is open starts a new article.
  const [leakSubmitKey, setLeakSubmitKey] = useState(0);
  const [booksAddKey, setBooksAddKey] = useState(0);
  const [talentAddKey, setTalentAddKey] = useState(0);
  const [talentStartOnPost, setTalentStartOnPost] = useState(false);
  // Side menu is hosted here, outside the blur target: on Android a Modal inside it never shows.
  const menuHandlersRef = useRef<HomeMenuHandlers | null>(null);
  // + tapped on the AdBazaar page: the Add flow opens as an overlay ON TOP of AdBazaar (like AdLeaks keeps
  // its page), so back just slides it off and reveals AdBazaar underneath.
  const [bazaarAddOpen, setBazaarAddOpen] = useState(false);
  const [proposalsOpen, setProposalsOpen] = useState(false);
  useEffect(() => {
    if (openCategory !== 'adbazaar') setBazaarAddOpen(false);
  }, [openCategory]);
  const goToHomeTab = (tab: HomeTab) => {
    setProposalsOpen(false);
    if (tab === 'profile') {
      // Tapping Profile while the modal is open closes it (the bar's Profile icon toggles it).
      if (openAccountStep) {
        setOpenAccountStep(null);
        return;
      }
      // Profile opens My Profile as a full-screen modal over the current page; closing it returns there.
      openAccountModal(
        'profile',
        false,
        tabIconAnchor('profile', {
          windowWidth,
          bottomInset: insets.bottom,
          showAdd:
            openCategory === 'adbazaar' ||
            openCategory === 'adleaks' ||
            openCategory === 'adtalent' ||
            homeTab === 'add',
        }),
      );
      return;
    }
    if (tab === 'add' && openCategory === 'adleaks') {
      setLeakSubmitKey((k) => k + 1);
      return;
    }
    if (tab === 'add' && openCategory === 'adbooks') {
      setBooksAddKey((k) => k + 1);
      return;
    }
    if (tab === 'add' && openCategory === 'adtalent') {
      setTalentAddKey((k) => k + 1);
      return;
    }
    if (tab === 'add' && openCategory === 'adbazaar') {
      setAddTapKey((k) => k + 1);
      setApplyJob(null);
      setSelectedJob(null);
      setSelectedBazaarCategory(null);
      setBazaarAddOpen(true);
      return;
    }
    setBazaarAddOpen(false);
    if (tab === 'add') setAddTapKey((k) => k + 1);
    setApplyJob(null);
    setSelectedJob(null);
    setSelectedBazaarCategory(null);
    setOpenCategory(null);
    setOpenAccountStep(null);
    setHomeTab(tab);
  };
  useEffect(() => {
    setOpenSearchHandler(() => goToHomeTab('search'));
    setOpenNotificationsHandler(() => goToHomeTab('notifications'));
    setOpenWalletHandler(() => {
      setOpenAccountStep(null);
      setOpenCategory('wallet');
    });
    return () => {
      setOpenSearchHandler(null);
      setOpenNotificationsHandler(null);
      setOpenWalletHandler(null);
    };
  });

  useLiveNotifications({
    // Paused for now: set back to `currentScreen === 'home'` to resume the live notification pushes.
    enabled: false,
    intervalMs: 180000,
    onPressToast: (item) => {
      if (item.target === 'adbazaar') {
        setOpenAccountStep(null);
        setOpenCategory('adbazaar');
      } else if (item.target === 'adleaks') {
        setOpenAccountStep(null);
        setOpenCategory('adleaks');
      } else if (item.target === 'payments') {
        setOpenCategory(null);
        openAccountModal('payments');
      } else {
        goToHomeTab('notifications');
      }
    },
  });
  const [isSplashMounted, setIsSplashMounted] = useState(initialScreen === 'splash');
  const [isSplashMerging, setIsSplashMerging] = useState(false);
  const [hasCompletedSplash, setHasCompletedSplash] = useState(initialScreen !== 'splash');
  // Set when we arrive at sign-up by sliding Home away (back): the slide already played, so the
  // sign-up screen must not run its own entrance animation on top of it.
  const [signupInstantEntry, setSignupInstantEntry] = useState(false);
  useEffect(() => {
    if (currentScreen !== 'signup') setSignupInstantEntry(false);
  }, [currentScreen]);

  const handleSplashTransitionStart = () => {
    setIsSplashMerging(true);
  };

  const handleSplashFinish = () => {
    // Hand the logo over without a gap: Onboarding's own emblem becomes visible first, and the
    // Splash (its logo already at rest in the same spot) is removed two frames later. Removing it in
    // the same commit left one frame with no logo at all (the flicker).
    setIsSplashMerging(false);
    setHasCompletedSplash(true);
    setCurrentScreen('onboarding');
    requestAnimationFrame(() => requestAnimationFrame(() => setIsSplashMounted(false)));
  };

  const handleOnboardingProceed = () => {
    setCurrentScreen('signup');
  };

  // Sign-up -> Onboarding (back). The departing sign-up flow (already slid off-screen, still
  // showing the frozen Onboarding preview) stays mounted for two frames, so the real Onboarding
  // can mount and lay out behind it. Unmounting it immediately exposed a half-laid-out Onboarding
  // for a frame (content jumping up, then settling).
  const [leavingSignup, setLeavingSignup] = useState(false);
  const [leavingHome, setLeavingHome] = useState(false);
  const [pendingWelcome, setPendingWelcome] = useState(false);
  const [welcomeModalOpen, setWelcomeModalOpen] = useState(false);
  useEffect(() => {
    if (currentScreen === 'home' && pendingWelcome) {
      const timer = setTimeout(() => {
        setPendingWelcome(false);
        setWelcomeModalOpen(true);
      }, 320);
      return () => clearTimeout(timer);
    }
  }, [currentScreen, pendingWelcome]);
  const handleBackToOnboarding = () => {
    setCurrentScreen('onboarding');
    setLeavingSignup(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setLeavingSignup(false)));
  };

  const handleBackToSignup = () => {
    setLeavingHome(false);
    setSignupInstantEntry(true);
    setCurrentScreen('signup');
  };

  const handleReplaySplash = () => {
    setHasCompletedSplash(false);
    setIsSplashMerging(false);
    setIsSplashMounted(true);
    setCurrentScreen('splash');
  };

  const modalOpen = currentScreen === 'home' && openAccountStep !== null;
  const jobsCover = !!selectedJob || !!applyJob;
  const homePaused = !!openCategory || proposalsOpen || jobsCover || modalOpen;
  const categoryPaused = modalOpen || jobsCover || proposalsOpen;
  const bazaarPaused =
    bazaarAddOpen || !!selectedBazaarCategory || jobsCover || proposalsOpen || modalOpen;
  const bazaarAddPaused = modalOpen || jobsCover || proposalsOpen;
  const bazaarCategoryPaused = modalOpen || jobsCover || proposalsOpen;
  const jobDetailsPaused = modalOpen || !!applyJob || proposalsOpen;
  const applyJobPaused = modalOpen || proposalsOpen;
  const proposalsPaused = modalOpen;

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <BlurTargetView ref={blurTargetRef} style={StyleSheet.absoluteFill}>
      {/* 1. Base Onboarding Screen (Mounted during Splash for seamless zero-flicker background and blossom transition) */}
      {(currentScreen === 'onboarding' || isSplashMounted) && (
        <View style={StyleSheet.absoluteFill}>
          <OnboardingScreenView
            animateEntrance={!hasCompletedSplash}
            active={currentScreen === 'onboarding' || isSplashMerging}
            isSpinning={isSplashMerging}
            onGetStarted={handleOnboardingProceed}
            onSkip={handleOnboardingProceed}
          />
        </View>
      )}

      {/* 2. Splash Screen Overlay (Crossfades & merges seamlessly into Onboarding) */}
      {isSplashMounted && (
        <SplashScreenView
          onTransitionStart={handleSplashTransitionStart}
          onFinish={handleSplashFinish}
        />
      )}

      {/* 3. Sign Up & Login Flow (Opens directly to Log in screen after Onboarding) */}
      {(currentScreen === 'signup' || leavingSignup) && (
        <View style={StyleSheet.absoluteFill}>
          <SignUpFlow
            initialStep={initialSignUpStep}
            instantEntry={signupInstantEntry}
            onBackToOnboarding={handleBackToOnboarding}
            // revealed underneath while the first step slides away (swipe / hardware back)
            renderPreviousScreen={() => <OnboardingScreenView animateEntrance={false} />}
            onComplete={() => {
              setPendingWelcome(true);
              setCurrentScreen(hasConfiguredFontScale() ? 'home' : 'fontsize');
            }}
            onLoginSuccess={() => {
              setPendingWelcome(false);
              setCurrentScreen(hasConfiguredFontScale() ? 'home' : 'fontsize');
            }}
          />
        </View>
      )}

      {/* 3b. Text size (right after log in, first time only): slider with live font preview */}
      {currentScreen === 'fontsize' && (
        <View style={StyleSheet.absoluteFill}>
          <FontSizeView
            onContinue={() => {
              markFontScaleConfigured();
              setCurrentScreen('home');
            }}
          />
        </View>
      )}

      {/* 4. Home Screen */}
      {currentScreen === 'home' && (
        <PauseableLayer paused={homePaused} style={StyleSheet.absoluteFill}>
          <HomeScreenView
            menuHandlersRef={menuHandlersRef}
            tab={homeTab}
            addTapKey={addTapKey}
            initialJobStep={devJobStep}
            initialChatStep={devChatStep}
            onChatStepChange={setChatStep}
            onTabChange={setHomeTab}
            onBack={handleBackToSignup}
            renderPreviousScreen={() => (
              <>
                <LeaveSignal onChange={setLeavingHome} />
                <SignUpFlow initialStep={initialSignUpStep} instantEntry />
              </>
            )}
            onLogout={() => {
              setOpenAccountStep(null);
              setOpenCategory(null);
              setCurrentScreen('signup');
            }}
            onMenuSelect={(item) => {
              setOpenCategory(null);
              setSelectedBazaarCategory(null);
              setSelectedJob(null);
              setApplyJob(null);
              setOpenAccountStep(null);
              setProposalsOpen(item === 'proposals');
              if (item === 'settings') openAccountModal('settings');
              else if (item === 'profile') openAccountModal('profile');
              else if (item === 'help') openAccountModal('help');
              else if (item === 'privacy') openAccountModal('privacy');
            }}
            onOpenNotifications={() => goToHomeTab('notifications')}
            onSelectCategory={(cat) => {
              setOpenAccountStep(null);
              if (cat.type === 'adbazaar') setOpenCategory('adbazaar');
              else if (cat.type === 'adleaks') setOpenCategory('adleaks');
              else if (cat.type === 'adguru') {
                setAdGuruStep(devGuruStep ?? 'hub');
                setOpenCategory('adguru');
              } else if (cat.type === 'adread') {
                setAdReadStep(devReadStep ?? 'hub');
                setOpenCategory('adread');
              } else if (cat.type === 'adbooks') {
                setOpenCategory('adbooks');
              } else if (cat.type === 'admeet') {
                setAdMeetStep(devMeetStep ?? 'hub');
                setOpenCategory('admeet');
              } else if (cat.type === 'adtalent') {
                setOpenCategory('adtalent');
              } else if (cat.type === 'adpro') {
                setOpenCategory('adpro');
              } else console.log('Selected category:', cat.name);
            }}
            onPressJob={(job) => setSelectedJob(job)}
            onOpenAdBazaar={() => setOpenCategory('adbazaar')}
            onOpenAdLeaks={() => setOpenCategory('adleaks')}
            onOpenItem={(module, id) => {
              setOpenAccountStep(null);
              if (module === 'adguru') {
                setAdGuruItemId(id);
                setAdGuruStep('hub');
              } else if (module === 'admeet') {
                setAdMeetEventId(id);
                setAdMeetStep('hub');
              } else if (module === 'adread') {
                setAdReadEpisodeId(id);
                setAdReadStep('player');
              } else {
                setAdLeakArticleId(id);
              }
              setOpenCategory(module);
            }}
            onOpenWallet={() => {
              setOpenAccountStep(null);
              setOpenCategory('wallet');
            }}
          />
        </PauseableLayer>
      )}

      {/* 5. My Wallet & Buy AdCoins flow (over Home) */}
      {currentScreen === 'home' && openCategory === 'wallet' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <WalletFlowView
            initialStep={devWalletStep}
            onBack={() => setOpenCategory(null)}
            onOpenSearch={() => goToHomeTab('search')}
            onOpenNotifications={() => goToHomeTab('notifications')}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdMeet events, tickets, live rooms & creation flow (over Home) */}
      {currentScreen === 'home' && openCategory === 'admeet' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <AdMeetFlowView
            onOpenNotifications={() => goToHomeTab('notifications')}
            initialStep={devMeetStep}
            initialEventId={adMeetEventId}
            onStepChange={setAdMeetStep}
            onBack={() => {
              setAdMeetStep('hub');
              setAdMeetEventId(undefined);
              setOpenCategory(null);
            }}
            onOpenSearch={() => goToHomeTab('search')}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdBooks agencies, gurus & booking flow (over Home) */}
      {currentScreen === 'home' && openCategory === 'adbooks' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <AdBooksFlowView
            addCompanyKey={booksAddKey}
            onOpenNotifications={() => goToHomeTab('notifications')}
            initialStep={devBooksStep}
            initialTab={devBooksTab}
            onBack={() => setOpenCategory(null)}
            onOpenSearch={() => goToHomeTab('search')}
            onOpenAdLeaks={() => setOpenCategory('adleaks')}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdTalent jobs module (over Home) */}
      {currentScreen === 'home' && openCategory === 'adtalent' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <AdTalentFlowView
            onOpenNotifications={() => goToHomeTab('notifications')}
            initialJobId={adTalentJobId}
            startWithPostOverlay={talentStartOnPost}
            postRequestKey={talentAddKey}
            onBack={() => {
              setAdTalentJobId(undefined);
              setTalentStartOnPost(false);
              setOpenCategory(null);
            }}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdPro Services directory & application flow (over Home) */}
      {currentScreen === 'home' && openCategory === 'adpro' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <AdProFlowView
            onOpenNotifications={() => goToHomeTab('notifications')}
            onOpenSearch={() => goToHomeTab('search')}
            onBack={() => setOpenCategory(null)}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdRead insights, episodes & Q&A flow (over Home) */}
      {currentScreen === 'home' && openCategory === 'adread' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <AdReadFlowView
            onOpenNotifications={() => goToHomeTab('notifications')}
            initialStep={adReadEpisodeId ? 'player' : devReadStep}
            initialEpisodeId={adReadEpisodeId}
            onStepChange={setAdReadStep}
            onBack={() => {
              setAdReadStep('hub');
              setAdReadEpisodeId(undefined);
              setOpenCategory(null);
            }}
            onOpenSearch={() => goToHomeTab('search')}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdGuru learning & community flow (over Home) */}
      {currentScreen === 'home' && openCategory === 'adguru' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <AdGuruFlowView
            onOpenNotifications={() => goToHomeTab('notifications')}
            initialStep={devGuruStep}
            initialTab={devGuruTab}
            initialItemId={adGuruItemId}
            onStepChange={setAdGuruStep}
            onBack={() => {
              setAdGuruStep('hub');
              setAdGuruItemId(undefined);
              setOpenCategory(null);
            }}
            onOpenSearch={() => goToHomeTab('search')}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdLeaks global page (over Home) */}
      {currentScreen === 'home' && openCategory === 'adleaks' && (
        <PauseableLayer paused={categoryPaused} style={StyleSheet.absoluteFill}>
          <AdLeaksFlowView
            onOpenNotifications={() => goToHomeTab('notifications')}
            initialStep={adLeakArticleId ? 'article' : devLeakStep}
            initialArticleId={adLeakArticleId}
            submitRequestKey={leakSubmitKey}
            onBack={() => {
              setAdLeakArticleId(undefined);
              setOpenCategory(null);
            }}
            onOpenSearch={() => goToHomeTab('search')}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5. AdBazaar page (over Home) */}
      {currentScreen === 'home' && openCategory === 'adbazaar' && (
        <PauseableLayer paused={bazaarPaused} style={StyleSheet.absoluteFill}>
          <AdBazaarScreenView
            onBack={() => {
              setSelectedBazaarCategory(null);
              setSelectedJob(null);
              setOpenCategory(null);
            }}
            onSelectCategory={(category) => setSelectedBazaarCategory(category)}
            onPressJob={(job) => setSelectedJob(job)}
            onPostAd={() => goToHomeTab('add')}
            paused={bazaarPaused}
            renderPreviousScreen={() => <HomeScreenView />}
          />
        </PauseableLayer>
      )}

      {/* 5a. + from AdBazaar: Add flow over the AdBazaar page */}
      {currentScreen === 'home' && openCategory === 'adbazaar' && bazaarAddOpen && (
        <PauseableLayer paused={bazaarAddPaused} style={[StyleSheet.absoluteFill, { zIndex: 25 }]}>
                    <PostJobFlow
            resetToken={addTapKey}
            onClose={() => setBazaarAddOpen(false)}
            onOpenMenu={() => setHomeMenuOpen(true)}
            onOpenSearch={() => goToHomeTab('search')}
            onOpenNotifications={() => goToHomeTab('notifications')}
          />
        </PauseableLayer>
      )}

      {/* 5b. AdBazaar Category page (over AdBazaar, e.g. Content Creators) */}
      {currentScreen === 'home' && openCategory === 'adbazaar' && selectedBazaarCategory && (
        <PauseableLayer paused={bazaarCategoryPaused} style={StyleSheet.absoluteFill}>
          <AdBazaarCategoryScreenView
            category={selectedBazaarCategory}
            onBack={() => {
              setSelectedJob(null);
              setSelectedBazaarCategory(null);
            }}
            onPressJob={(job) => setSelectedJob(job)}
            renderPreviousScreen={() => <AdBazaarScreenView onBack={() => {}} />}
          />
        </PauseableLayer>
      )}

      {/* 6. Job Details page (over AdBazaar Category, AdBazaar, or Home Global Search) */}
      {currentScreen === 'home' && selectedJob && (
        <PauseableLayer paused={jobDetailsPaused} style={StyleSheet.absoluteFill}>
          <JobDetailsScreenView
            job={selectedJob}
            onApply={(job) => setApplyJob(job)}
            onBack={() => {
              setApplyJob(null);
              setSelectedJob(null);
            }}
            renderPreviousScreen={() =>
              selectedBazaarCategory ? (
                <AdBazaarCategoryScreenView
                  category={selectedBazaarCategory}
                  onBack={() => {}}
                 
                />
              ) : openCategory === 'adbazaar' ? (
                <AdBazaarScreenView onBack={() => {}} />
              ) : (
                <HomeScreenView initialTab="search" />
              )
            }
          />
        </PauseableLayer>
      )}

      {/* 7. Apply to this role (over Job Details) */}
      {currentScreen === 'home' && selectedJob && applyJob && (
        <PauseableLayer paused={applyJobPaused} style={StyleSheet.absoluteFill}>
          <ApplyJobScreenView
            job={applyJob}
            onBack={() => {
              if (applyTimerRef.current) {
                clearTimeout(applyTimerRef.current);
                applyTimerRef.current = null;
              }
              setApplyJob(null);
            }}
            onSubmitted={(job, d) => {
              addProposal(job, d.message, d.budget);
              // brief beat to show "Proposal Sent", then land on My Proposals
              if (applyTimerRef.current) clearTimeout(applyTimerRef.current);
              applyTimerRef.current = setTimeout(() => {
                applyTimerRef.current = null;
                setApplyJob(null);
                setSelectedJob(null);
                setSelectedBazaarCategory(null);
                setOpenCategory(null);
                setOpenAccountStep(null);
                setProposalsOpen(true);
              }, 700);
            }}
            renderPreviousScreen={() => (
              <JobDetailsScreenView job={selectedJob} onBack={() => {}} />
            )}
          />
        </PauseableLayer>
      )}

      {/* 8. Account, My Profile & Settings flow: full-screen modal over whatever page is open.
          Every page opened from inside the modal stays inside this FullScreenModal. */}
      <FullScreenModal
        visible={modalOpen}
        animateIn={!accountInstant}
        onRequestClose={() => setOpenAccountStep(null)}
        origin={accountOrigin}
        onOpened={() => setAccountCovering(true)}>
          <AccountFlowView
            initialStep={accountStepShown}
            onBack={() => setOpenAccountStep(null)}
            onOpenJobs={() => {
              setAdTalentJobId(undefined);
              setTalentStartOnPost(false);
              setSelectedJob(null);
              setApplyJob(null);
              setSelectedBazaarCategory(null);
              setProposalsOpen(false);
              setOpenAccountStep(null);
              setOpenCategory('adtalent');
            }}
            onAddTalentJob={() => {
              setAdTalentJobId(undefined);
              setSelectedJob(null);
              setApplyJob(null);
              setSelectedBazaarCategory(null);
              setProposalsOpen(false);
              setOpenAccountStep(null);
              if (openCategory === 'adtalent') {
                setTalentAddKey((k) => k + 1);
              } else {
                setTalentStartOnPost(true);
                setOpenCategory('adtalent');
              }
            }}
            onLogoutComplete={() => {
              setOpenAccountStep(null);
              setOpenCategory(null);
              setCurrentScreen('signup');
            }}
          />
      </FullScreenModal>

      {/* 9. My Proposals (side menu) over Home */}
      {currentScreen === 'home' && proposalsOpen && (
        <PauseableLayer paused={proposalsPaused} style={[StyleSheet.absoluteFill, { zIndex: 26 }]}>
          <FreelancerFlow
            onClose={() => setProposalsOpen(false)}
            onOpenMenu={() => setHomeMenuOpen(true)}
            onOpenSearch={() => goToHomeTab('search')}
            onOpenNotifications={() => goToHomeTab('notifications')}
            onBrowseJobs={() => {
              setProposalsOpen(false);
              setOpenCategory('adbazaar');
            }}
          />
        </PauseableLayer>
      )}

      </BlurTargetView>

      {currentScreen === 'home' && (
        <HomeMenuHost handlersRef={menuHandlersRef} />
      )}

      {currentScreen === 'home' && (
        <WelcomeSignupModal
          visible={welcomeModalOpen}
          onClose={() => setWelcomeModalOpen(false)}
        />
      )}

      {/* One floating tab bar for every page */}
      {currentScreen === 'home' &&
        !leavingHome &&
        !(
          (openCategory === null && homeTab === 'chat' && chatStep === 'thread') ||
          (openCategory === 'adguru' && adGuruStep === 'thread') ||
          (openCategory === 'adread' && adReadStep === 'thread')
          // Disabled AdMeet feature (live-session):
          // || (openCategory === 'admeet' && adMeetStep === 'live-session')
        ) && (
        <GlobalTabBar
          active={openAccountStep ? 'profile' : bazaarAddOpen && openCategory === 'adbazaar' ? 'add' : homeTab}
          onChange={goToHomeTab}
          androidBlurTarget={blurTargetRef}
          showAdd={
            openCategory === 'adbazaar' ||
            openCategory === 'adleaks' ||
            openCategory === 'adtalent' ||
            homeTab === 'add'
          }
        />
      )}
    </View>
  );
}

/** Signals when SwipeBackContainer mounts the previous-screen preview (e.g. leaving Home -> Log in). */
const LeaveSignal: React.FC<{ onChange: (leaving: boolean) => void }> = ({ onChange }) => {
  useEffect(() => {
    onChange(true);
    return () => onChange(false);
  }, [onChange]);
  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
});

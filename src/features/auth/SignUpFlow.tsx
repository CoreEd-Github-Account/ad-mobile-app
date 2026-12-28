import { useAppTheme } from '@/theme/useAppTheme';
import { AUTH_CONTENT_TOP } from './authLayout';
import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  Alert,
} from 'react-native';
import { Text } from '@/components/ui/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenStatusBar } from '@/components/navigation/ScreenStatusBar';
import Animated, {
  FadeInRight,
  FadeInLeft,
  FadeOutLeft,
  FadeOutRight,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  BackSource,
  SwipeBackContainer,
  SwipeBackHandle,
} from '@/components/navigation/SwipeBackContainer';
import { AuthBackground } from './AuthBackground';
import { AuthHeader } from './AuthHeader';
import { SignUp01View } from './SignUp01View';
import { SignUp02View } from './SignUp02View';
import { SignUp03View } from './SignUp03View';
import { SignUp04View, UserRole } from './SignUp04View';
import { SignUp05Data, SignUp05View, SignUpProfileType } from './SignUp05View';
import { ApiError } from '@/services/api/client';
import {
  getLastLoginEmail,
  loginPlatformAccount,
  signupPlatformAccount,
  updatePlatformProfile,
} from '@/services/api/platform-auth.service';
import { SignUp06View } from './SignUp06View';
import { SignUp07View } from './SignUp07View';
import { SignUp08View } from './SignUp08View';
import { SignUp09View } from './SignUp09View';
import { SignUp10View, AppLanguage } from './SignUp10View';
import { SignUp11View } from './SignUp11View';
import { SignUp12View } from './SignUp12View';
import { ChooseInterestsView } from './ChooseInterestsView';
import { ComingSoonModal } from './ComingSoonModal';
import {
  UploadPortfolioModal,
  PortfolioAttachment,
} from './UploadPortfolioModal';
import { SocialProvider } from './SocialButton';
import { HapticPressable } from '@/components/ui/HapticPressable';

type SignUpStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

interface SignUpFlowProps {
  initialStep?: SignUpStep;
  onBackToOnboarding?: () => void;
  onComplete?: () => void;
  onNavigateLogin?: () => void;
  onLoginSuccess?: () => void;
  /** Screen shown underneath while the first step slides away (swipe / back button). */
  renderPreviousScreen?: () => React.ReactNode;
  /** Mount without the entrance animation (we arrived via a back slide that already played). */
  instantEntry?: boolean;
}

/**
 * The step that "back" returns to, or null when back leaves the flow.
 * Single source of truth for the real back action AND the swipe-back preview.
 */
const getPreviousStep = (
  step: SignUpStep,
  loginEntrySource: 'onboarding' | 'step1' | 'flow',
  otpSource: 'signup' | 'forgot_password'
): SignUpStep | null => {
  switch (step) {
    case 13:
      return 5;
    case 12:
      return 11;
    case 11:
      if (loginEntrySource === 'step1') return 1;
      if (loginEntrySource === 'flow') return 5;
      return null;
    case 10:
      return 9;
    case 9:
    case 8:
      return 7;
    case 7:
    case 6:
      return 5;
    case 5:
      return 2;
    case 4:
      return 3;
    case 3:
      return otpSource === 'forgot_password' ? 12 : 1;
    case 2:
      return 3;
    case 1:
      return 11;
    default:
      return null;
  }
};

export const SignUpFlow: React.FC<SignUpFlowProps> = ({
  initialStep = 11,
  onBackToOnboarding,
  onComplete,
  onNavigateLogin,
  onLoginSuccess,
  renderPreviousScreen,
  instantEntry = false,
}) => {
  const theme = useAppTheme();
  const [step, setStep] = useState<SignUpStep>(initialStep);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  // True while a back slide already played: steps swap without their own enter/exit animation.
  const [instant, setInstant] = useState(instantEntry);
  const pendingBack = useRef(false);
  const submittingRef = useRef(false);
  const backRef = useRef<SwipeBackHandle>(null);

  // Form States (01-03, 05)
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState<string[]>(['', '', '', '', '', '']);

  // Profile & Role States (04-06)
  const [role, setRole] = useState<UserRole>('company');
  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+92');
  const [dob, setDob] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [profileType, setProfileType] = useState<SignUpProfileType | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('');
  const [skills, setSkills] = useState<string[]>(['Design', 'Prototype']);
  const [startingPrice, setStartingPrice] = useState('100');

  // Portfolio States (07-09)
  const [portfolioAttachments, setPortfolioAttachments] = useState<
    PortfolioAttachment[]
  >([
    {
      id: 'default-portfolio',
      source: require('@/assets/images/portfolio-sample-1.png'),
      title: 'Mobile App Project',
    },
  ]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [socialModalProvider, setSocialModalProvider] = useState<SocialProvider | null>(null);

  // Language & Auth States (10-12)
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [loginEmail, setLoginEmail] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');

  // Pre-fill the login email with the last signed-in email (kept after logout).
  useEffect(() => {
    let active = true;
    getLastLoginEmail().then((saved) => {
      if (!active || !saved) return;
      setLoginEmail((prev) => prev || saved);
      setForgotEmail((prev) => prev || saved);
    });
    return () => {
      active = false;
    };
  }, []);
  const [otpSource, setOtpSource] = useState<'signup' | 'forgot_password'>('signup');
  const [loginEntrySource, setLoginEntrySource] = useState<'onboarding' | 'step1' | 'flow'>('onboarding');

  // Full Bidirectional Back Navigation with Synced Haptics
  const performBack = () => {
    Keyboard.dismiss();
    setDirection('backward');
    const previous = getPreviousStep(step, loginEntrySource, otpSource);
    if (previous !== null) {
      setStep(previous);
    } else if (onBackToOnboarding) {
      onBackToOnboarding();
    } else {
      // nothing to go back to: keep normal transitions and slide the screen back in
      setInstant(false);
      backRef.current?.cancelBack();
    }
  };

  // Called by the SwipeBackContainer (hardware back, header button, edge swipe). The haptic is
  // played there. When `slid` is true the container already slid the screen away, so swap steps
  // instantly: first render with animations off (so the departing step has no exit animation),
  // then navigate in the effect below.
  const handleBack = (_source: BackSource, slid = false) => {
    if (slid) {
      pendingBack.current = true;
      setInstant(true);
    } else {
      performBack();
    }
  };

  useEffect(() => {
    if (instant && pendingBack.current) {
      pendingBack.current = false;
      performBack();
    }
  }, [instant]);

  // Normal transitions come back as soon as a step change has been rendered.
  useEffect(() => {
    setInstant(false);
  }, [step]);

  const advanceStep = (nextStep: SignUpStep) => {
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setDirection('forward');
    setStep(nextStep);
  };

  // Step 1: Create an account (Email only) -> advances to Step 3 (OTP Verification)
  const handleStep1Continue = () => {
    setOtpSource('signup');
    advanceStep(3);
  };

  // Step 2: Password & Confirm Password -> creates account in DB, advances to Step 5 (Profile Setup)
  const handleStep2Submit = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      Alert.alert('Invalid Email', 'Please go back and enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters long.');
      return;
    }
    if (confirmPassword && password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Password and Confirm Password must match.');
      return;
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      await signupPlatformAccount(trimmedEmail, password);
      advanceStep(5);
    } catch (error) {
      const msg =
        error instanceof ApiError
          ? error.message
          : 'Unable to create account. Please try again.';
      Alert.alert('Sign Up Failed', msg);
    } finally {
      submittingRef.current = false;
    }
  };

  // Step 3: OTP Verification (Used in Create Account & Forgot Password)
  const handleVerifyOtp = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (otpSource === 'signup') {
      advanceStep(2); // Advances to Step 2 (Create Password)
    } else {
      Alert.alert(
        'Code Verified ✅',
        'Your email has been verified. You can now log in.',
        [
          {
            text: 'Continue to Log in',
            onPress: () => {
              setDirection('forward');
              setStep(11);
            },
          },
        ]
      );
    }
  };

  // Step 4: Role Selection -> advances to Step 5 (Profile Setup)
  const handleStep4Continue = () => {
    advanceStep(5);
  };

  // Step 5: Profile Setup -> updates user profile in DB, advances to Step 13 (Choose Your Interests)
  const handleStep5Continue = async (data?: SignUp05Data) => {
    const finalEmail = data?.email || email;
    if (finalEmail.trim()) {
      setLoginEmail(finalEmail.trim());
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      await updatePlatformProfile({
        accountType: data?.profileType ?? profileType,
        fullName: data?.fullName ?? fullName,
        phone: data?.phone ?? phone,
        subProfileType: data?.subProfileType ?? null,
        country: data?.country ?? null,
        visibility: data?.visibility ?? null,
        dob: data?.dob ?? dob,
      });
      advanceStep(13);
    } catch (error) {
      const msg =
        error instanceof ApiError
          ? error.message
          : 'Unable to save profile details. Please try again.';
      Alert.alert('Save Profile Failed', msg);
    } finally {
      submittingRef.current = false;
    }
  };

  // Account created: save interests (if any) and go straight to Home.
  const completeSignUp = async () => {
    Keyboard.dismiss();
    if (selectedInterests.length > 0) {
      await updatePlatformProfile({ interests: selectedInterests }).catch(() => {});
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (onComplete) {
      onComplete();
    } else if (onLoginSuccess) {
      onLoginSuccess();
    } else {
      setLoginEntrySource('flow');
      advanceStep(11); // standalone use without a parent: fall back to Log in
    }
  };

  // Step 6: Skills & Services -> advances to Step 7 (Upload Portfolio)
  const handleStep6Continue = () => {
    advanceStep(7);
  };

  // Step 7/9: Portfolio Continue -> advances to Step 10 (Language Selection)
  const handlePortfolioContinue = () => {
    advanceStep(10);
  };

  // Step 10: Language Confirm -> Navigates to Log In (Step 11)
  const handleLanguageConfirm = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    if (email.trim()) {
      setLoginEmail(email.trim());
    }
    advanceStep(11);
  };

  // Step 11: Sign In Action
  const handleSignIn = async (enteredPassword: string) => {
    const trimmedEmail = loginEmail.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (!enteredPassword) {
      Alert.alert('Password Required', 'Please enter your password.');
      return;
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      const { user } = await loginPlatformAccount(trimmedEmail, enteredPassword);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      if (onLoginSuccess) {
        onLoginSuccess();
      } else if (onComplete) {
        onComplete();
      } else {
        Alert.alert('Welcome Back! 👋', `Successfully signed in as ${user?.name || user?.email || trimmedEmail}`);
      }
    } catch (error) {
      const msg =
        error instanceof ApiError
          ? error.message
          : 'Invalid email or password.';
      Alert.alert('Login Failed', msg);
    } finally {
      submittingRef.current = false;
    }
  };

  // Step 12: Forgot Password Reset Code -> advances to Step 3 (OTP Verification)
  const handleSendResetCode = () => {
    setOtpSource('forgot_password');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    advanceStep(3); // Navigates to Step 3 OTP screen for password recovery
  };

  const handleAddSkill = (newSkill: string) => {
    if (!skills.includes(newSkill)) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setSkills((prev) => [...prev, newSkill]);
    }
  };

  const handleRemoveSkill = (removedSkill: string) => {
    Haptics.selectionAsync().catch(() => {});
    setSkills((prev) => prev.filter((s) => s !== removedSkill));
  };

  const handleSocialLogin = (provider: SocialProvider) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSocialModalProvider(provider);
  };

  const handleLoginPress = () => {
    Keyboard.dismiss();
    Haptics.selectionAsync().catch(() => {});
    setLoginEntrySource('onboarding');
    setDirection('backward');
    setStep(11);
  };

  const completedProfileFields =
    (avatarUri ? 1 : 0) +
    (profileType ? 1 : 0) +
    (fullName.trim().length > 0 ? 1 : 0) +
    (phone.replace(/[^\d]/g, '').length >= 6 ? 1 : 0) +
    (email.trim().length > 0 ? 1 : 0);
  const profileCompletion = Math.round((completedProfileFields / 5) * 40);

  // One full screen (background, header, step body) for `step`. Used for the live screen and,
  // with animations off, for the preview revealed underneath during a back slide.
  // (`step` intentionally shadows the state variable so the step blocks below read this one.)
  const renderShell = (step: SignUpStep, animate: boolean, isPreview = false) => {
    // Symmetrical Bidirectional Motion (Strict Skill Standard)
    const enteringAnimation = !animate
      ? undefined
      : direction === 'forward'
        ? FadeInRight.duration(280)
        : FadeInLeft.duration(280);

    const exitingAnimation = !animate
      ? undefined
      : direction === 'forward'
        ? FadeOutLeft.duration(180)
        : FadeOutRight.duration(180);

    return (
      <AuthBackground style={styles.container}>
        <ScreenStatusBar style={theme.statusBar} />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardContainer}>
          {/* Header with Centered Logo & Symmetrical Back Button */}
          <AuthHeader
            showBack={step !== 11 && step !== 3 && step !== 2 && step !== 5}
            onBack={() => backRef.current?.goBack()}
            completion={step === 5 || step === 13 ? profileCompletion : undefined}
          />

          {/* Step 13 manages its own scrollable tag list so the heading & CTA stay fixed */}
          {step === 13 ? (
            <Animated.View
              key="step-13"
              entering={enteringAnimation}
              exiting={exitingAnimation}
              style={{ flex: 1, paddingTop: 12 }}>
              <ChooseInterestsView
                selectedInterests={selectedInterests}
                onChangeInterests={setSelectedInterests}
                onContinue={completeSignUp}
              />
            </Animated.View>
          ) : step === 5 ? (
              <Animated.View
                key="step-5"
                entering={enteringAnimation}
                exiting={exitingAnimation}
                style={{ flex: 1, paddingTop: 12 }}>
                <SignUp05View
                  phone={phone}
                  onChangePhone={setPhone}
                  countryCode={countryCode}
                  onChangeCountryCode={setCountryCode}
                  email={email}
                  onChangeEmail={setEmail}
                  fullName={fullName}
                  onChangeFullName={setFullName}
                  dob={dob}
                  onChangeDob={setDob}
                  avatarUri={avatarUri}
                  onChangeAvatarUri={setAvatarUri}
                  profileType={profileType}
                  onChangeProfileType={setProfileType}
                  onContinue={handleStep5Continue}
                />
              </Animated.View>
          ) : (
          <ScrollView keyboardDismissMode="on-drag"
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
              {/* STEP 01: Create an Account (Email Input & Sign Up CTA) */}
              {step === 1 && (
                <Animated.View
                  key="step-1"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp01View
                    email={email}
                    onChangeEmail={setEmail}
                    onContinue={handleStep1Continue}
                    onLogin={handleLoginPress}
                    onSocialLogin={handleSocialLogin}
                  />
                </Animated.View>
              )}

              {/* STEP 02: Password & Confirm Password (Dedicated screen) */}
              {step === 2 && (
                <Animated.View
                  key="step-2"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp02View
                    password={password}
                    onChangePassword={setPassword}
                    confirmPassword={confirmPassword}
                    onChangeConfirmPassword={setConfirmPassword}
                    onSubmit={handleStep2Submit}
                    onLogin={handleLoginPress}
                  />
                </Animated.View>
              )}

              {/* STEP 03: OTP Verification (Used in Create Account & Forgot Password) */}
              {step === 3 && (
                <Animated.View
                  key="step-3"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp03View
                    email={
                      otpSource === 'forgot_password'
                        ? (forgotEmail || 'abc@gmail.com')
                        : (email || 'abc@gmail.com')
                    }
                    code={otpCode}
                    onChangeCode={setOtpCode}
                    onVerify={handleVerifyOtp}
                    autoFocus={!isPreview}
                    onChangeEmail={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setDirection('backward');
                      if (otpSource === 'forgot_password') {
                        setStep(12);
                      } else {
                        setStep(1);
                      }
                    }}
                    onResend={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      Alert.alert(
                        'Code Resent',
                        `A new verification code was sent to ${
                          otpSource === 'forgot_password'
                            ? (forgotEmail || 'your email')
                            : (email || 'your email')
                        }`
                      );
                    }}
                  />
                </Animated.View>
              )}

              {/* STEP 04: Role Selection (Commented out for now) */}
              {/* {step === 4 && (
                <Animated.View
                  key="step-4"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp04View
                    selectedRole={role}
                    onSelectRole={setRole}
                    onContinue={handleStep4Continue}
                  />
                </Animated.View>
              )} */}

              {/* STEP 05: Profile Setup */}

              {/* STEP 06: Skills & Services (Commented out for now) */}
              {/* {step === 6 && (
                <Animated.View
                  key="step-6"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp06View
                    category={category}
                    onChangeCategory={setCategory}
                    skills={skills}
                    onAddSkill={handleAddSkill}
                    onRemoveSkill={handleRemoveSkill}
                    startingPrice={startingPrice}
                    onChangeStartingPrice={setStartingPrice}
                    onContinue={handleStep6Continue}
                    onSkip={() => advanceStep(7)}
                  />
                </Animated.View>
              )} */}

              {/* STEP 07: Upload Portfolio (Empty State) (Commented out for now) */}
              {/* {step === 7 && (
                <Animated.View
                  key="step-7"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp07View
                    onOpenUploadModal={() => setShowUploadModal(true)}
                    onContinue={() => {
                      if (portfolioAttachments.length > 0) advanceStep(9);
                      else handlePortfolioContinue();
                    }}
                    onSkip={handlePortfolioContinue}
                  />
                </Animated.View>
              )} */}

              {/* STEP 08: Upload Modal Preview Screen (Commented out for now) */}
              {/* {step === 8 && (
                <Animated.View
                  key="step-8"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp08View
                    onUploadComplete={(attachments) => {
                      setPortfolioAttachments(attachments);
                      advanceStep(9);
                    }}
                    onClose={() => {
                      setDirection('backward');
                      setStep(7);
                    }}
                    onContinue={() => advanceStep(9)}
                    onSkip={handlePortfolioContinue}
                  />
                </Animated.View>
              )} */}

              {/* STEP 09: Upload Portfolio (Populated State) (Commented out for now) */}
              {/* {step === 9 && (
                <Animated.View
                  key="step-9"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp09View
                    portfolioItems={portfolioAttachments}
                    onOpenUploadModal={() => setShowUploadModal(true)}
                    onDeleteItem={(id) => {
                      const filtered = portfolioAttachments.filter(
                        (item) => item.id !== id
                      );
                      setPortfolioAttachments(filtered);
                      if (filtered.length === 0) {
                        setDirection('backward');
                        setStep(7);
                      }
                    }}
                    onContinue={handlePortfolioContinue}
                    onSkip={handlePortfolioContinue}
                  />
                </Animated.View>
              )} */}

              {/* STEP 10: Language Selection (Commented out for now) */}
              {/* {step === 10 && (
                <Animated.View
                  key="step-10"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp10View
                    selectedLanguage={language}
                    onSelectLanguage={setLanguage}
                    onConfirm={handleLanguageConfirm}
                    onSkip={handleLanguageConfirm}
                  />
                </Animated.View>
              )} */}

              {/* STEP 11: Log In */}
              {step === 11 && (
                <Animated.View
                  key="step-11"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp11View
                    email={loginEmail}
                    onChangeEmail={setLoginEmail}
                    onSignIn={handleSignIn}
                    onForgotPassword={() => advanceStep(12)}
                    onSignUp={() => {
                      Keyboard.dismiss();
                      Haptics.selectionAsync().catch(() => {});
                      setDirection('forward');
                      setStep(1);
                    }}
                    onSocialLogin={handleSocialLogin}
                  />
                </Animated.View>
              )}

              {/* STEP 12: Forgot Password */}
              {step === 12 && (
                <Animated.View
                  key="step-12"
                  entering={enteringAnimation}
                  exiting={exitingAnimation}>
                  <SignUp12View
                    email={forgotEmail}
                    onChangeEmail={setForgotEmail}
                    onSendCode={handleSendResetCode}
                  />
                </Animated.View>
              )}
            </ScrollView>
          )}
          </KeyboardAvoidingView>
      </SafeAreaView>
    </AuthBackground>
    );
  };

  const previousStep = getPreviousStep(step, loginEntrySource, otpSource);

  return (
    <>
      <SwipeBackContainer
        ref={backRef}
        onBack={handleBack}
        resetKey={step}
        renderPrevious={
          previousStep !== null
            ? () => renderShell(previousStep, false, true)
            : renderPreviousScreen
        }>
        {renderShell(step, !instant)}
      </SwipeBackContainer>

      {/* Modals live outside the sliding container so the preview layer never duplicates them */}
      {/* Global Upload Portfolio Modal (Triggers on Step 7 & 9, commented out for now) */}
      {/* <UploadPortfolioModal
        visible={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onUpload={(attachments) => {
          setPortfolioAttachments(attachments);
          setShowUploadModal(false);
          advanceStep(9);
        }}
      /> */}
      {/* Social Authentication Coming Soon Modal */}
      <ComingSoonModal
        visible={socialModalProvider !== null}
        provider={socialModalProvider}
        onClose={() => setSocialModalProvider(null)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    // Top-aligned (not centred) so text boxes keep the same position from screen to screen.
    justifyContent: 'flex-start',
    paddingTop: AUTH_CONTENT_TOP,
    paddingBottom: 24,
  },
  // "Set up your profile" keeps its original layout (it has its own long, centred form).
  scrollContentProfile: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 24,
  },
});

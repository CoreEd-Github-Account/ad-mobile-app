import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/AppText';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';
import { Image } from 'expo-image';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { GradientButton } from '@/components/ui/GradientButton';
import { HapticPressable } from '@/components/ui/HapticPressable';
import {
  AnimationPresets,
  BrandColors,
  Radii,
  Shadows,
  SurfaceColors,
} from '@/constants/theme';
import { AvatarPickerSheet } from './AvatarPickerSheet';
import { AvatarCropper } from './AvatarCropper';
import { AvatarImage, prepareSourceImage } from './avatarImage';
import { ProfileTextField, SelectField } from './ProfileFields';
import { useAppTheme } from '@/theme/useAppTheme';

export type SignUpProfileType = 'Company' | 'Individual/Freelancer';

const PROFILE_TYPE_OPTIONS: SignUpProfileType[] = [
  'Company',
  'Individual/Freelancer',
];

const PROFILE_TYPE_ICONS: Record<SignUpProfileType, React.ComponentProps<typeof Ionicons>['name']> = {
  Company: 'business-outline',
  'Individual/Freelancer': 'person-outline',
};

/** Profile-type dropdown options, per account type. */
const INDIVIDUAL_PROFILE_TYPES = [
  'Freelancer',
  'Consultant',
  'Podcaster',
  'Speaker',
  'Journalist',
  'Media Host',
  'Instructor',
  'Course Creator',
  'Mentor',
  'Teaching Assistant',
  'Student',
  'Others',
];
const COMPANY_PROFILE_TYPES = [
  'Agency',
  'Vendor',
  'Brand',
  'Media Owner',
  'Production House',
  'Supplier',
  'Guru / Consultant',
  'Course Creator',
  'Others',
];
const SUB_PROFILE_ICONS: Record<string, React.ComponentProps<typeof Ionicons>['name']> = {
  Freelancer: 'laptop-outline',
  Consultant: 'chatbubbles-outline',
  Podcaster: 'mic-outline',
  Speaker: 'megaphone-outline',
  Journalist: 'newspaper-outline',
  'Media Host': 'radio-outline',
  Instructor: 'school-outline',
  'Course Creator': 'book-outline',
  Mentor: 'people-outline',
  'Teaching Assistant': 'help-buoy-outline',
  Student: 'reader-outline',
  Agency: 'business-outline',
  Vendor: 'storefront-outline',
  Brand: 'pricetag-outline',
  'Media Owner': 'tv-outline',
  'Production House': 'videocam-outline',
  Supplier: 'cube-outline',
  'Guru / Consultant': 'bulb-outline',
  Others: 'ellipsis-horizontal-circle-outline',
};
const VISIBILITY_OPTIONS = [
  'Public (Anyone can view your profile)',
  'Private (Only visible to you)',
];

export interface CountryCodeOption {
  iso: string;
  name: string;
  flag: string;
  dialCode: string;
  /** Example national mobile number (without the country code); its length is the digit limit. */
  example: string;
}

const COUNTRY_CODES: CountryCodeOption[] = [
  { iso: 'PK', name: 'Pakistan', flag: '🇵🇰', dialCode: '+92', example: '312xxxxxxx' },
  { iso: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', dialCode: '+971', example: '50xxxxxxx' },
  { iso: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', dialCode: '+966', example: '5xxxxxxxx' },
  { iso: 'GB', name: 'United Kingdom', flag: '🇬🇧', dialCode: '+44', example: '7xxxxxxxxx' },
  { iso: 'US', name: 'United States', flag: '🇺🇸', dialCode: '+1', example: '555xxxxxxx' },
  { iso: 'CA', name: 'Canada', flag: '🇨🇦', dialCode: '+1', example: '555xxxxxxx' },
  { iso: 'IN', name: 'India', flag: '🇮🇳', dialCode: '+91', example: '98xxxxxxxx' },
  { iso: 'QA', name: 'Qatar', flag: '🇶🇦', dialCode: '+974', example: '5xxxxxxx' },
  { iso: 'BH', name: 'Bahrain', flag: '🇧🇭', dialCode: '+973', example: '3xxxxxxx' },
  { iso: 'KW', name: 'Kuwait', flag: '🇰🇼', dialCode: '+965', example: '5xxxxxxx' },
  { iso: 'OM', name: 'Oman', flag: '🇴🇲', dialCode: '+968', example: '9xxxxxxx' },
  { iso: 'TR', name: 'Turkey', flag: '🇹🇷', dialCode: '+90', example: '5xxxxxxxxx' },
  { iso: 'MY', name: 'Malaysia', flag: '🇲🇾', dialCode: '+60', example: '12xxxxxxxx' },
  { iso: 'SG', name: 'Singapore', flag: '🇸🇬', dialCode: '+65', example: '8xxxxxxx' },
  { iso: 'AU', name: 'Australia', flag: '🇦🇺', dialCode: '+61', example: '4xxxxxxxx' },
  { iso: 'DE', name: 'Germany', flag: '🇩🇪', dialCode: '+49', example: '151xxxxxxxx' },
];

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const CURRENT_YEAR = new Date().getFullYear();
const DOB_MAX_YEAR = CURRENT_YEAR - 13;
const DOB_MIN_YEAR = 1940;
const DOB_YEARS = Array.from(
  { length: DOB_MAX_YEAR - DOB_MIN_YEAR + 1 },
  (_, idx) => DOB_MAX_YEAR - idx
);

const daysInMonth = (year: number, monthIndex: number) =>
  new Date(year, monthIndex + 1, 0).getDate();

const formatDob = (day: number, monthIndex: number, year: number) =>
  `${String(day).padStart(2, '0')} ${MONTHS[monthIndex]} ${year}`;

export interface SignUp05Data {
  phone: string;
  countryCode: string;
  email: string;
  fullName: string;
  dob: string;
  avatarUri?: string | null;
  profileType?: SignUpProfileType | null;
  /** The dropdown choice (Freelancer, Agency, ...). */
  subProfileType?: string | null;
  country?: string | null;
  visibility?: string | null;
}

export interface SignUp05ViewProps {
  phone: string;
  onChangePhone: (text: string) => void;
  email: string;
  onChangeEmail: (text: string) => void;
  fullName?: string;
  onChangeFullName?: (text: string) => void;
  dob?: string;
  onChangeDob?: (text: string) => void;
  countryCode?: string;
  onChangeCountryCode?: (code: string) => void;
  avatarUri?: string | null;
  onChangeAvatarUri?: (uri: string | null) => void;
  profileType?: SignUpProfileType | null;
  onChangeProfileType?: (type: SignUpProfileType | null) => void;
  onContinue: (data?: SignUp05Data) => void;
  onSkip?: () => void;
}

/**
 * Sign up 05 — Set up your profile
 * Fields:
 * - Profile picture (with avatar picker & cropper)
 * - Profile type dropdown (Service Provider / Individual/Freelancer)
 * - Name
 * - Contact number (flag + country code selector pill separated from phone input)
 * - Email (autofilled from Step 1)
 * - Date of birth (3-column Expo Go BottomSheet picker)
 */
export const SignUp05View: React.FC<SignUp05ViewProps> = ({
  phone,
  onChangePhone,
  email,
  onChangeEmail,
  fullName: fullNameProp,
  onChangeFullName,
  dob: dobProp,
  onChangeDob,
  countryCode: countryCodeProp,
  onChangeCountryCode,
  avatarUri: avatarUriProp,
  onChangeAvatarUri,
  profileType: profileTypeProp,
  onChangeProfileType,
  onContinue,
  onSkip,
}) => {
  const reduceMotion = useReducedMotion();

  const [localName, setLocalName] = useState(fullNameProp ?? '');
  const [localDob, setLocalDob] = useState(dobProp ?? '');
  const [localCountryCode, setLocalCountryCode] = useState(countryCodeProp ?? '+92');
  const [subProfileType, setSubProfileType] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<string | null>(null);
  const [localProfileType, setLocalProfileType] = useState<SignUpProfileType | null>(
    profileTypeProp ?? null
  );

  const [avatar, setAvatar] = useState<AvatarImage | null>(
    avatarUriProp ? { uri: avatarUriProp, width: 512, height: 512 } : null
  );
  const [source, setSource] = useState<AvatarImage | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSession, setCropSession] = useState(0);

  const [countrySheetOpen, setCountrySheetOpen] = useState(false);
  const theme = useAppTheme();
  const [countrySearch, setCountrySearch] = useState('');

  const [dobSheetOpen, setDobSheetOpen] = useState(false);
  const [draftDay, setDraftDay] = useState(1);
  const [draftMonth, setDraftMonth] = useState(0);
  const [draftYear, setDraftYear] = useState(2000);

  const fullName = fullNameProp !== undefined ? fullNameProp : localName;
  const dob = dobProp !== undefined ? dobProp : localDob;
  const countryCode = countryCodeProp !== undefined ? countryCodeProp : localCountryCode;
  const profileType = profileTypeProp !== undefined ? profileTypeProp : localProfileType;
  const avatarUri = avatarUriProp !== undefined ? avatarUriProp : (avatar?.uri ?? null);

  const setNameValue = (v: string) => {
    setLocalName(v);
    onChangeFullName?.(v);
  };
  const setDobValue = (v: string) => {
    setLocalDob(v);
    onChangeDob?.(v);
  };
  const setCountryValue = (code: string) => {
    setLocalCountryCode(code);
    onChangeCountryCode?.(code);
  };
  const setProfileTypeValue = (val: SignUpProfileType) => {
    if (val !== profileType) setSubProfileType(null);
    setLocalProfileType(val);
    onChangeProfileType?.(val);
  };
  const setAvatarValue = (next: AvatarImage | null) => {
    setAvatar(next);
    onChangeAvatarUri?.(next?.uri ?? null);
  };

  const selectedCountry =
    COUNTRY_CODES.find((c) => c.dialCode === countryCode) ?? COUNTRY_CODES[0];

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const maxDayForDraft = daysInMonth(draftYear, draftMonth);
  const safeDraftDay = Math.min(draftDay, maxDayForDraft);
  const dobDays = useMemo(
    () => Array.from({ length: maxDayForDraft }, (_, i) => i + 1),
    [maxDayForDraft]
  );

  // Small pop whenever the photo changes (skipped on first render).
  const pop = useSharedValue(1);
  const popReady = useRef(false);
  useEffect(() => {
    if (!popReady.current) {
      popReady.current = true;
      return;
    }
    if (reduceMotion) return;
    pop.value = withSequence(
      withTiming(1.07, { duration: 120 }),
      withSpring(1, AnimationPresets.bouncySpring)
    );
  }, [avatarUri, reduceMotion, pop]);
  const avatarPopStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }],
  }));

  const handleContinue = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const digits = phone.replace(/[^\d]/g, '');
    onContinue({
      phone: digits ? `${countryCode}-${digits}` : '',
      countryCode,
      email: email.trim(),
      fullName: fullName.trim(),
      dob,
      avatarUri,
      profileType,
      subProfileType,
      country,
      visibility,
    });
  };

  const handlePickAvatar = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSheetOpen(true);
  };

  const afterSheetCloses = (action: () => void | Promise<void>) => {
    setSheetOpen(false);
    setTimeout(() => {
      void action();
    }, 380);
  };

  const openCropper = (image: AvatarImage) => {
    setSource(image);
    setCropSession((n) => n + 1);
    setCropOpen(true);
  };

  const cropPickedAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    try {
      const prepared = await prepareSourceImage({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
      });
      openCropper(prepared);
    } catch {
      Alert.alert('Photo unavailable', "We couldn't open that photo. Please try another one.");
    }
  };

  const handleChooseLibrary = () =>
    afterSheetCloses(async () => {
      try {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: 'images',
          allowsEditing: false,
          quality: 1,
        });
        if (!result.canceled && result.assets[0]) {
          await cropPickedAsset(result.assets[0]);
        }
      } catch {
        Alert.alert('Photos unavailable', "We couldn't open your photo library.");
      }
    });

  const handleTakePhoto = () =>
    afterSheetCloses(async () => {
      try {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Camera access needed',
            'Allow camera access in Settings to take a profile photo.',
            [
              { text: 'Not now', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ]
          );
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: 'images',
          allowsEditing: false,
          quality: 1,
        });
        if (!result.canceled && result.assets[0]) {
          await cropPickedAsset(result.assets[0]);
        }
      } catch {
        Alert.alert('Camera unavailable', "We couldn't open the camera on this device.");
      }
    });

  const handleAdjustCurrent = () =>
    afterSheetCloses(() => {
      if (source) openCropper(source);
    });

  const handleRemove = () => {
    setSheetOpen(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setAvatarValue(null);
    setSource(null);
  };

  const handleCropDone = (result: AvatarImage, croppedFrom: AvatarImage) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setAvatarValue(result);
    setSource(croppedFrom);
    setCropOpen(false);
  };

  const handleConfirmDob = () => {
    Haptics.selectionAsync().catch(() => {});
    setDobValue(formatDob(safeDraftDay, draftMonth, draftYear));
    setDobSheetOpen(false);
  };

  return (
    <View style={[styles.container, { flex: 1 }]}>
      {/* Title Section (stays fixed; everything below scrolls) */}
      <View style={styles.titleSection}>
        <Text style={[styles.heading, { color: theme.text }]}>Set up your profile</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Provide your details to complete your profile
        </Text>
        {email.trim().length > 0 && (
          <Text style={[styles.emailLabel, { color: theme.text }]} numberOfLines={1}>
            {email.trim()}
          </Text>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
      {/* Profile Picture */}
      <View style={styles.avatarSection}>
        <View style={styles.avatarWrapper}>
          <Animated.View style={[styles.avatarShadow, avatarPopStyle]}>
            <HapticPressable
              haptic="light"
              scaleTo={0.96}
              borderRadius={46}
              onPress={handlePickAvatar}
              accessibilityRole="button"
              accessibilityLabel={avatarUri ? 'Change profile photo' : 'Add profile photo'}
              style={styles.avatarPressable}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                  transition={200}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={42} color="#94A3B8" />
                </View>
              )}
            </HapticPressable>
          </Animated.View>

          <View style={styles.cameraBadgeShadow}>
            <HapticPressable
              haptic="light"
              borderRadius={16}
              onPress={handlePickAvatar}
              accessibilityRole="button"
              accessibilityLabel={avatarUri ? 'Edit profile photo' : 'Add profile photo'}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={styles.cameraBadge}>
              <Feather
                name={avatarUri ? 'edit-2' : 'camera'}
                size={14}
                color={BrandColors.primary}
              />
            </HapticPressable>
          </View>
        </View>
      </View>

      {/* Fields */}
      <View style={styles.formGroup}>
        {/* 1. Profile Type Dropdown (Company / Individual/Freelancer) */}
        <SelectField
          icon="briefcase-outline"
          label="Select account type"
          value={profileType}
          options={PROFILE_TYPE_OPTIONS}
          optionIcons={PROFILE_TYPE_ICONS}
          onChange={(val) => setProfileTypeValue(val as SignUpProfileType)}
        />

        {/* Everything below appears only once an account type is chosen. */}
        {profileType ? (
          <Animated.View
            key={profileType}
            entering={reduceMotion ? undefined : FadeInDown.duration(260)}
            style={{ gap: 14 }}>
            {/* 1. Full Name / Company Name */}
            <ProfileTextField
              icon={profileType === 'Company' ? 'business-outline' : 'person-outline'}
              placeholder={profileType === 'Company' ? 'Company Name' : 'Full Name'}
              value={fullName}
              onChangeText={setNameValue}
              autoCapitalize="words"
              textContentType={profileType === 'Company' ? 'organizationName' : 'name'}
              autoComplete={profileType === 'Company' ? 'organization' : 'name'}
              returnKeyType="next"
            />

          {/* Contact Number (Flag + Country Code pill separated from phone input) */}
          <View style={styles.phoneRow}>
            <View style={styles.countryCodeShadow}>
              <HapticPressable
                haptic="light"
                scaleTo={0.97}
                borderRadius={Radii.pill}
                onPress={() => {
                  setCountrySearch('');
                  setCountrySheetOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Country code ${selectedCountry.name} ${selectedCountry.dialCode}`}
                style={styles.countryCodePill}>
                <Text style={styles.flagText}>{selectedCountry.flag}</Text>
                <Text style={styles.dialCodeText}>{selectedCountry.dialCode}</Text>
                <Ionicons name="chevron-down" size={14} color="#64748B" />
              </HapticPressable>
            </View>

            <Text style={styles.phoneSeparator}>-</Text>

            <View style={styles.phoneInputShell}>
              <TextInput
                style={styles.phoneInput}
                placeholder={selectedCountry.example}
                placeholderTextColor={SurfaceColors.textMuted}
                value={phone}
                onChangeText={(txt) => onChangePhone(txt.replace(/[^\d]/g, ''))}
                keyboardType="phone-pad"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={selectedCountry.example.length}
                returnKeyType="next"
                accessibilityLabel="Contact number"
              />
            </View>
          </View>


          {/* 4. Profile Type (depends on account type) */}
          <SelectField
            key={`sub-${profileType}`}
            icon="ribbon-outline"
            label="Select your profile type"
            value={subProfileType}
            options={profileType === 'Company' ? COMPANY_PROFILE_TYPES : INDIVIDUAL_PROFILE_TYPES}
            optionIcons={SUB_PROFILE_ICONS}
            onChange={setSubProfileType}
          />

          {/* 5. Country */}
          <SelectField
            icon="earth-outline"
            label="Country"
            value={country}
            options={COUNTRY_CODES.map((c) => c.name)}
            optionFlags={Object.fromEntries(COUNTRY_CODES.map((c) => [c.name, c.flag]))}
            searchable
            onChange={setCountry}
          />

          {/* 6. Profile visibility */}
          <SelectField
            icon="eye-outline"
            label="Profile visibility"
            value={visibility}
            options={VISIBILITY_OPTIONS}
            onChange={setVisibility}
          />
          </Animated.View>
        ) : null}
      </View>

      {/* Primary Continue CTA */}
      <GradientButton
        title="Continue"
        showArrow={true}
        onPress={handleContinue}
        style={styles.ctaButtonWrapper}
      />

      {onSkip && (
        <View style={styles.skipSection}>
          <HapticPressable
            haptic="selection"
            borderRadius={Radii.pill}
            onPress={onSkip}
            style={styles.skipButton}>
            <Text style={styles.skipButtonText}>Skip for now</Text>
          </HapticPressable>
        </View>
      )}

      </ScrollView>

      {/* Country Code Selector Sheet */}
      <BottomSheet visible={countrySheetOpen} onClose={() => setCountrySheetOpen(false)}>
        <Text style={styles.sheetHeading}>Country Code</Text>
        <View style={styles.sheetSearchWrap}>
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            value={countrySearch}
            onChangeText={setCountrySearch}
            placeholder="Search country or code..."
            placeholderTextColor={SurfaceColors.textMuted}
            autoCorrect={false}
            style={styles.sheetSearchInput}
          />
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.countryList}>
          {filteredCountries.map((item) => {
            const active =
              item.iso === selectedCountry.iso && item.dialCode === selectedCountry.dialCode;
            return (
              <HapticPressable
                key={`${item.iso}-${item.dialCode}`}
                haptic="selection"
                borderRadius={Radii.lg}
                onPress={() => {
                  setCountryValue(item.dialCode);
                  setCountrySheetOpen(false);
                }}
                style={[styles.countryRow, active && styles.countryRowActive]}>
                <Text style={styles.countryRowFlag}>{item.flag}</Text>
                <Text style={styles.countryRowName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.countryRowDial}>{item.dialCode}</Text>
              </HapticPressable>
            );
          })}
        </ScrollView>
      </BottomSheet>


      <AvatarPickerSheet
        visible={sheetOpen}
        hasPhoto={!!avatarUri}
        onClose={() => setSheetOpen(false)}
        onTakePhoto={handleTakePhoto}
        onChooseLibrary={handleChooseLibrary}
        onAdjustCurrent={handleAdjustCurrent}
        onRemove={handleRemove}
      />

      {source && (
        <AvatarCropper
          key={cropSession}
          visible={cropOpen}
          image={source}
          onCancel={() => setCropOpen(false)}
          onDone={handleCropDone}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 24,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 18,
  },
  heading: {
    fontSize: 24,
    lineHeight: 32,
    color: SurfaceColors.textPrimary,
    textAlign: 'center',
    fontFamily: SuisseFonts.worksBold,
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: SurfaceColors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
  emailLabel: {
    fontSize: 13,
    lineHeight: 18,
    color: SurfaceColors.textPrimary,
    fontFamily: SwitzerFonts.bold,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
  },
  avatarSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  avatarWrapper: {
    position: 'relative',
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarShadow: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#F1F5F9',
    ...Shadows.card,
  },
  avatarPressable: {
    width: 92,
    height: 92,
  },
  avatarImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarPlaceholder: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadgeShadow: {
    position: 'absolute',
    bottom: -2,
    end: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
  cameraBadge: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  formGroup: {
    gap: 14,
    marginBottom: 22,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryCodeShadow: {
    height: 52,
    borderRadius: Radii.pill,
    backgroundColor: '#FFFFFF',
    ...Shadows.card,
  },
  countryCodePill: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    backgroundColor: '#FFFFFF',
  },
  flagText: {
    fontSize: 16,
  },
  dialCodeText: {
    fontFamily: SwitzerFonts.semibold,
    fontSize: 14,
    color: SurfaceColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  phoneSeparator: {
    fontFamily: SwitzerFonts.semibold,
    fontSize: 16,
    color: '#94A3B8',
  },
  phoneInputShell: {
    flex: 1,
    height: 52,
    borderRadius: Radii.pill,
    backgroundColor: '#FFFFFF',
    ...Shadows.card,
  },
  phoneInput: {
    height: 52,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    paddingHorizontal: 18,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: 15,
    color: SurfaceColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  dobShadow: {
    height: 52,
    borderRadius: Radii.pill,
    backgroundColor: '#FFFFFF',
    ...Shadows.card,
  },
  dobField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingStart: 18,
    paddingEnd: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    backgroundColor: '#FFFFFF',
  },
  dobIcon: {
    marginEnd: 10,
  },
  dobText: {
    flex: 1,
    fontSize: 15,
    color: SurfaceColors.textPrimary,
    marginEnd: 8,
    fontVariant: ['tabular-nums'],
  },
  dobPlaceholder: {
    color: SurfaceColors.textMuted,
  },
  ctaButtonWrapper: {
    width: '100%',
    marginTop: 6,
    marginBottom: 14,
  },
  skipSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 20,
  },
  skipButton: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  skipButtonText: {
    fontSize: 13,
    color: SurfaceColors.textSecondary,
    fontFamily: SwitzerFonts.medium,
  },
  sheetHeading: {
    fontSize: 20,
    lineHeight: 26,
    color: SurfaceColors.textPrimary,
    textAlign: 'center',
    fontFamily: SuisseFonts.worksBold,
    letterSpacing: -0.2,
    marginBottom: 14,
    includeFontPadding: false,
  },
  sheetSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: SurfaceColors.borderLight,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  sheetSearchInput: {
    flex: 1,
    fontSize: 14,
    color: SurfaceColors.textPrimary,
    paddingVertical: 0,
  },
  countryList: {
    maxHeight: 300,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 14,
    marginBottom: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: SurfaceColors.borderLight,
  },
  countryRowActive: {
    borderColor: BrandColors.primary,
    backgroundColor: BrandColors.primaryLight,
  },
  countryRowFlag: {
    fontSize: 18,
  },
  countryRowName: {
    flex: 1,
    fontSize: 14,
    color: SurfaceColors.textPrimary,
  },
  countryRowDial: {
    fontFamily: SwitzerFonts.semibold,
    fontSize: 14,
    color: SurfaceColors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  dobColumns: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  dobCol: {
    flex: 1,
  },
  dobColLabel: {
    fontFamily: SwitzerFonts.semibold,
    fontSize: 12,
    color: SurfaceColors.textSecondary,
    textAlign: 'center',
    marginBottom: 6,
  },
  dobColScroll: {
    maxHeight: 220,
  },
  dobOption: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    backgroundColor: '#F8FAFC',
  },
  dobOptionActive: {
    backgroundColor: BrandColors.primary,
  },
  dobOptionText: {
    fontFamily: SwitzerFonts.medium,
    fontSize: 14,
    color: SurfaceColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  dobOptionTextActive: {
    fontFamily: SwitzerFonts.bold,
    color: '#FFFFFF',
  },
  dobConfirmBtn: {
    width: '100%',
    marginBottom: 8,
  },
});

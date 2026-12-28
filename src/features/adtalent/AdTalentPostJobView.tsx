import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInRight, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { ScreenStatusBar } from '@/components/navigation/ScreenStatusBar';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { SwipeBackContainer, SwipeBackHandle } from '@/components/navigation/SwipeBackContainer';
import { FLOATING_BAR_CLEARANCE } from '@/components/navigation/FloatingTabBarOverlay';
import { HomeTopBar } from '@/features/home/HomeTopBar';
import { ADBAZAAR_QUICK_CATEGORIES } from '@/features/adbazaar/adBazaarData';
import { BrandColors, Radii } from '@/constants/theme';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';
import { appToast } from '@/lib/toast';
import { createAdTalentJob } from '@/services/api/adtalent.service';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import {
  ADTALENT_BLUE,
  AdTalentJob,
  AdTalentJobType,
  AdTalentWorkMode,
} from './adTalentData';

interface Props {
  onBack: (source?: 'hardware' | 'button' | 'gesture', slid?: boolean) => void;
  onSubmitJob: (job: AdTalentJob) => void;
  onOpenNotifications?: () => void;
}

const JOB_TYPES: readonly AdTalentJobType[] = ['Full-time', 'Part-time', 'Contract', 'Internship'];
const WORK_MODES: readonly AdTalentWorkMode[] = ['On-site', 'Hybrid', 'Remote'];
const LOCATIONS = ['Karachi', 'Lahore', 'Islamabad', 'Remote'] as const;

type PickerKind = 'category' | 'type' | 'workMode' | 'location' | null;

const makeInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'AT';

/** AdTalent "Post a Job" form opened via the floating '+' button or "Add Jobs" in My AdTalent. */
export const AdTalentPostJobView: React.FC<Props> = ({
  onBack,
  onSubmitJob,
  onOpenNotifications,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const swipeBackRef = useRef<SwipeBackHandle>(null);
  const sticky = useStickyBar(160);
  const isDark = theme.scheme === 'dark';
  const canvas = isDark ? theme.canvas : '#F9F2F2';

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [categoryId, setCategoryId] = useState(ADBAZAAR_QUICK_CATEGORIES[0].id);
  const [jobType, setJobType] = useState<AdTalentJobType>('Full-time');
  const [workMode, setWorkMode] = useState<AdTalentWorkMode>('Hybrid');
  const [location, setLocation] = useState<string>('Karachi');
  const [salary, setSalary] = useState('');
  const [experience, setExperience] = useState('');
  const [description, setDescription] = useState('');
  const [picker, setPicker] = useState<PickerKind>(null);
  const [tried, setTried] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const selectedCategory =
    ADBAZAAR_QUICK_CATEGORIES.find((c) => c.id === categoryId) ?? ADBAZAAR_QUICK_CATEGORIES[0];

  const errors = {
    title: title.trim() ? '' : 'Enter a job title',
    company: company.trim() ? '' : 'Enter your company name',
    description: description.trim() ? '' : 'Add a short role description',
  };
  const valid = !errors.title && !errors.company && !errors.description;

  const handleSubmit = async () => {
    setTried(true);
    if (!valid || submitting) return;
    setSubmitting(true);
    const cleanTitle = title.trim();
    const cleanCompany = company.trim();
    try {
      const created = await createAdTalentJob({
        title: cleanTitle,
        company: cleanCompany,
        location,
        workMode,
        type: jobType,
        salary: salary.trim() || 'Negotiable',
        category: selectedCategory.label,
        categoryId: selectedCategory.id,
        experience: experience.trim() || '2+ years',
        description: description.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      appToast.success('Job posted', `${cleanTitle} is now live on AdTalent.`);
      onSubmitJob(created);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error?.message ||
        'Please login and try again.';
      appToast.error('Could not post job', Array.isArray(msg) ? msg[0] : String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const pickerOptions =
    picker === 'category'
      ? ADBAZAAR_QUICK_CATEGORIES.map((c) => ({ key: c.id, label: c.label }))
      : picker === 'type'
        ? JOB_TYPES.map((t) => ({ key: t, label: t }))
        : picker === 'workMode'
          ? WORK_MODES.map((m) => ({ key: m, label: m }))
          : picker === 'location'
            ? LOCATIONS.map((l) => ({ key: l, label: l }))
            : [];

  const activePickerKey =
    picker === 'category'
      ? categoryId
      : picker === 'type'
        ? jobType
        : picker === 'workMode'
          ? workMode
          : picker === 'location'
            ? location
            : '';

  const pickerTitle =
    picker === 'category'
      ? 'Select Category'
      : picker === 'type'
        ? 'Select Job Type'
        : picker === 'workMode'
          ? 'Select Work Mode'
          : 'Select Location';

  const handlePickOption = (key: string) => {
    if (picker === 'category') setCategoryId(key);
    else if (picker === 'type') setJobType(key as AdTalentJobType);
    else if (picker === 'workMode') setWorkMode(key as AdTalentWorkMode);
    else if (picker === 'location') setLocation(key);
    setPicker(null);
  };

  return (
    <SwipeBackContainer
      ref={swipeBackRef}
      onBack={onBack}
      backgroundColor={canvas}
      previousMounted
      renderPrevious={() => null}>
      <Animated.View
        entering={reduceMotion ? undefined : FadeInRight.duration(240)}
        style={[styles.root, { backgroundColor: canvas }]}>
        <ScreenStatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Animated.ScrollView
            ref={sticky.scrollRef}
            onScroll={sticky.onScroll}
            scrollEventThrottle={16}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: insets.bottom + FLOATING_BAR_CLEARANCE }}>
            <LinearGradient
              colors={isDark ? ['#3A1418', canvas] : ['#F7CFD1', canvas]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
              <HomeTopBar
                tone="onLight"
                hideBrandAndSearch
                hideBell
                onBack={() => swipeBackRef.current?.goBack()}
                onOpenNotifications={onOpenNotifications}
              />
              <Text style={styles.title} accessibilityRole="header">
                Post an AdTalent Job
              </Text>
              <Text style={styles.subtitle}>
                Reach advertising and creative professionals across Pakistan.
              </Text>
            </LinearGradient>

            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Job Title *</Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. Senior Copywriter"
                  placeholderTextColor={theme.textMuted}
                  autoCapitalize="words"
                  style={[styles.input, tried && !!errors.title && styles.inputError]}
                />
                {tried && errors.title ? <Text style={styles.errorText}>{errors.title}</Text> : null}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Company Name *</Text>
                <TextInput
                  value={company}
                  onChangeText={setCompany}
                  placeholder="e.g. Grey Advertising"
                  placeholderTextColor={theme.textMuted}
                  autoCapitalize="words"
                  textContentType="organizationName"
                  style={[styles.input, tried && !!errors.company && styles.inputError]}
                />
                {tried && errors.company ? <Text style={styles.errorText}>{errors.company}</Text> : null}
              </View>

              <View style={styles.row2}>
                <View style={styles.halfField}>
                  <Text style={styles.label}>Category</Text>
                  <HapticPressable
                    haptic="selection"
                    scaleTo={0.98}
                    borderRadius={16}
                    onPress={() => setPicker('category')}
                    style={styles.select}>
                    <Text style={styles.selectText} numberOfLines={1}>
                      {selectedCategory.label}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
                  </HapticPressable>
                </View>

                <View style={styles.halfField}>
                  <Text style={styles.label}>Location</Text>
                  <HapticPressable
                    haptic="selection"
                    scaleTo={0.98}
                    borderRadius={16}
                    onPress={() => setPicker('location')}
                    style={styles.select}>
                    <Text style={styles.selectText} numberOfLines={1}>
                      {location}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
                  </HapticPressable>
                </View>
              </View>

              <View style={styles.row2}>
                <View style={styles.halfField}>
                  <Text style={styles.label}>Job Type</Text>
                  <HapticPressable
                    haptic="selection"
                    scaleTo={0.98}
                    borderRadius={16}
                    onPress={() => setPicker('type')}
                    style={styles.select}>
                    <Text style={styles.selectText} numberOfLines={1}>
                      {jobType}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
                  </HapticPressable>
                </View>

                <View style={styles.halfField}>
                  <Text style={styles.label}>Work Mode</Text>
                  <HapticPressable
                    haptic="selection"
                    scaleTo={0.98}
                    borderRadius={16}
                    onPress={() => setPicker('workMode')}
                    style={styles.select}>
                    <Text style={styles.selectText} numberOfLines={1}>
                      {workMode}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
                  </HapticPressable>
                </View>
              </View>

              <View style={styles.row2}>
                <View style={styles.halfField}>
                  <Text style={styles.label}>Salary Range</Text>
                  <TextInput
                    value={salary}
                    onChangeText={setSalary}
                    placeholder="PKR 120k – 160k"
                    placeholderTextColor={theme.textMuted}
                    style={styles.input}
                  />
                </View>

                <View style={styles.halfField}>
                  <Text style={styles.label}>Experience</Text>
                  <TextInput
                    value={experience}
                    onChangeText={setExperience}
                    placeholder="e.g. 3+ years"
                    placeholderTextColor={theme.textMuted}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Role Description *</Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Describe responsibilities, expectations, and key skills..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  textAlignVertical="top"
                  style={[styles.input, styles.inputMulti, tried && !!errors.description && styles.inputError]}
                />
                {tried && errors.description ? (
                  <Text style={styles.errorText}>{errors.description}</Text>
                ) : null}
              </View>

              <HapticPressable
                haptic="medium"
                scaleTo={0.97}
                borderRadius={Radii.pill}
                onPress={handleSubmit}
                accessibilityRole="button"
                accessibilityLabel="Post Job"
                style={styles.submitBtn}>
                <Text style={styles.submitText}>Post Job</Text>
              </HapticPressable>
            </View>
          </Animated.ScrollView>
        </KeyboardAvoidingView>

        <StickyTopBar
          logo="adtalent"
          sticky={sticky}
          title="Post Job"
          hideBackToTop
          onBack={() => swipeBackRef.current?.goBack()}
          onOpenNotifications={onOpenNotifications}
        />

        <BottomSheet visible={Boolean(picker)} onClose={() => setPicker(null)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{pickerTitle}</Text>
            {pickerOptions.map((opt) => {
              const active = opt.key === activePickerKey;
              return (
                <HapticPressable
                  key={opt.key}
                  haptic="selection"
                  scaleTo={0.98}
                  borderRadius={12}
                  onPress={() => handlePickOption(opt.key)}
                  style={[styles.sheetRow, active && styles.sheetRowActive]}>
                  <Text style={[styles.sheetRowText, active && styles.sheetRowTextActive]}>
                    {opt.label}
                  </Text>
                  {active ? <Ionicons name="checkmark" size={18} color={BrandColors.primary} /> : null}
                </HapticPressable>
              );
            })}
          </View>
        </BottomSheet>
      </Animated.View>
    </SwipeBackContainer>
  );
};

const createStyles = (t: AppTheme) =>
  StyleSheet.create({
    root: { flex: 1 },
    header: {
      paddingHorizontal: 16,
      paddingBottom: 18,
      gap: 6,
    },
    title: {
      marginTop: 10,
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 24,
      lineHeight: 30,
      letterSpacing: -0.5,
      includeFontPadding: false,
      color: t.text,
    },
    subtitle: {
      fontFamily: SwitzerFonts.regular,
      fontSize: 13,
      lineHeight: 19,
      includeFontPadding: false,
      color: t.textSecondary,
    },
    form: {
      paddingHorizontal: 16,
      gap: 14,
    },
    field: { gap: 6 },
    row2: { flexDirection: 'row', gap: 10 },
    halfField: { flex: 1, gap: 6 },
    label: {
      fontFamily: SwitzerFonts.semibold,
      fontSize: 13,
      includeFontPadding: false,
      color: t.text,
      paddingStart: 2,
    },
    input: {
      minHeight: 46,
      borderRadius: 16,
      paddingHorizontal: 14,
      paddingVertical: 11,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      fontFamily: SwitzerFonts.regular,
      fontSize: 14,
      color: t.text,
    },
    inputMulti: {
      minHeight: 112,
      paddingTop: 12,
    },
    inputError: {
      borderColor: BrandColors.primary,
    },
    errorText: {
      fontFamily: SwitzerFonts.medium,
      fontSize: 12,
      color: BrandColors.primary,
      paddingStart: 2,
    },
    select: {
      minHeight: 46,
      borderRadius: 16,
      paddingHorizontal: 14,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    selectText: {
      flex: 1,
      fontFamily: SwitzerFonts.medium,
      fontSize: 13,
      color: t.text,
    },
    submitBtn: {
      marginTop: 8,
      minHeight: 50,
      borderRadius: Radii.pill,
      backgroundColor: BrandColors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitText: {
      fontFamily: SwitzerFonts.semibold,
      fontSize: 15,
      includeFontPadding: false,
      color: '#FFFFFF',
    },
    sheet: {
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: 12,
      gap: 6,
    },
    sheetTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 18,
      color: t.text,
      marginBottom: 6,
    },
    sheetRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 12,
    },
    sheetRowActive: {
      backgroundColor: t.scheme === 'dark' ? 'rgba(227, 30, 36, 0.14)' : 'rgba(227, 30, 36, 0.08)',
    },
    sheetRowText: {
      fontFamily: SwitzerFonts.medium,
      fontSize: 14,
      color: t.text,
    },
    sheetRowTextActive: {
      fontFamily: SwitzerFonts.semibold,
      color: BrandColors.primary,
    },
  });

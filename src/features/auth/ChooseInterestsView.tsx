import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeInDown,
  useReducedMotion,
} from 'react-native-reanimated';
import { ADPRO_CATEGORIES } from '@/constants/adproCategories';
import { GradientButton } from '@/components/ui/GradientButton';
import { HapticPressable } from '@/components/ui/HapticPressable';
import {
  BrandColors,
  Radii,
  SurfaceColors,
} from '@/constants/theme';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';
import { appToast } from '@/lib/toast';

export const MAX_INTERESTS = 5;

export interface ChooseInterestsViewProps {
  selectedInterests: string[];
  onChangeInterests: (interests: string[]) => void;
  onContinue: () => void;
  onSkip?: () => void;
}

/**
 * Sign-up step after Profile Setup: Choose Your Interests (tag chips, max 5 selectable).
 */
export const ChooseInterestsView: React.FC<ChooseInterestsViewProps> = ({
  selectedInterests,
  onChangeInterests,
  onContinue,
  onSkip,
}) => {
  const reduceMotion = useReducedMotion();
  const count = selectedInterests.length;
  const atLimit = count >= MAX_INTERESTS;

  const handleToggle = (id: string) => {
    const exists = selectedInterests.includes(id);
    if (exists) {
      Haptics.selectionAsync().catch(() => {});
      onChangeInterests(selectedInterests.filter((item) => item !== id));
      return;
    }
    if (atLimit) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      appToast.info(
        'Maximum reached',
        `You can select up to ${MAX_INTERESTS} interests.`,
      );
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    onChangeInterests([...selectedInterests, id]);
  };

  const handleContinue = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onContinue();
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleSection}>
        <Text style={styles.heading}>Choose your interests</Text>
        <Text style={styles.subtitle}>
          Select up to {MAX_INTERESTS} categories to personalize your AdStreet feed
        </Text>

        <View style={[styles.counterPill, atLimit && styles.counterPillMax]}>
          <Text style={[styles.counterText, atLimit && styles.counterTextMax]}>
            {count} / {MAX_INTERESTS} selected
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.tagsScroll}
        contentContainerStyle={styles.tagsWrap}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {ADPRO_CATEGORIES.map((cat, idx) => {
          const selected = selectedInterests.includes(cat.id);
          const dimmed = atLimit && !selected;
          return (
            <Animated.View
              key={cat.id}
              entering={
                reduceMotion
                  ? undefined
                  : FadeInDown.delay(Math.min(idx * 18, 220)).duration(240)
              }>
              <HapticPressable
                haptic="selection"
                scaleTo={0.96}
                borderRadius={Radii.pill}
                onPress={() => handleToggle(cat.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected, disabled: dimmed }}
                accessibilityLabel={cat.title}
                style={[
                  styles.tagChip,
                  selected && styles.tagChipSelected,
                  dimmed && styles.tagChipDimmed,
                ]}>
                <Ionicons
                  name={selected ? 'checkmark-circle' : cat.icon}
                  size={15}
                  color={BrandColors.primary}
                />
                <Text
                  style={[styles.tagText, selected && styles.tagTextSelected]}
                  numberOfLines={1}>
                  {cat.title}
                </Text>
              </HapticPressable>
            </Animated.View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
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
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 20,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 16,
    flexShrink: 0,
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
    paddingHorizontal: 12,
  },
  counterPill: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(227, 30, 36, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(227, 30, 36, 0.2)',
  },
  counterPillMax: {
    backgroundColor: BrandColors.primary,
    borderColor: BrandColors.primary,
  },
  counterText: {
    fontFamily: SwitzerFonts.semibold,
    fontSize: 12,
    color: BrandColors.primary,
    fontVariant: ['tabular-nums'],
  },
  counterTextMax: {
    color: '#FFFFFF',
  },
  tagsScroll: {
    flex: 1,
  },
  // flat, left-aligned chips (no card, no shadows) like a tag picker
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 10,
    paddingBottom: 16,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(15, 10, 12, 0.055)',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  tagChipSelected: {
    backgroundColor: 'rgba(227, 30, 36, 0.10)',
    borderColor: BrandColors.primary,
  },
  tagChipDimmed: {
    opacity: 0.45,
  },
  tagText: {
    fontFamily: SwitzerFonts.medium,
    fontSize: 13,
    color: SurfaceColors.textPrimary,
    flexShrink: 1,
  },
  tagTextSelected: {
    fontFamily: SwitzerFonts.semibold,
    color: BrandColors.primary,
  },
  footer: {
    flexShrink: 0,
    paddingTop: 8,
  },
  ctaButtonWrapper: {
    width: '100%',
    marginTop: 4,
    marginBottom: 12,
  },
  skipSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 12,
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
});

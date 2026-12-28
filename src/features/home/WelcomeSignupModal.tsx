import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Text } from '@/components/ui/AppText';
import { CenterModal } from '@/components/ui/CenterModal';
import { GradientButton } from '@/components/ui/GradientButton';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { BrandColors } from '@/constants/theme';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';
import { useAppTheme } from '@/theme/useAppTheme';

const LOGO = require('@/assets/images/login-logo.png');

export interface WelcomeSignupModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Post-signup welcome dialog shown on Home after completing Choose Your Interests.
 */
export const WelcomeSignupModal: React.FC<WelcomeSignupModalProps> = ({
  visible,
  onClose,
}) => {
  const theme = useAppTheme();

  const handleDismiss = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onClose();
  };

  return (
    <CenterModal visible={visible} onClose={handleDismiss}>
      <View style={styles.root}>
        {/* Top-end close button */}
        <HapticPressable
          haptic="light"
          scaleTo={0.92}
          borderRadius={18}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel="Close welcome message"
          style={[
            styles.closeBtn,
            {
              backgroundColor:
                theme.scheme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#F5F5F7',
            },
          ]}>
          <Ionicons name="close" size={18} color={theme.text} />
        </HapticPressable>

        {/* AdStreet diamond mark with subtle verified accent */}
        <View style={styles.logoWrap}>
          <Image source={LOGO} style={styles.logo} contentFit="contain" />
          <View
            style={[
              styles.checkBadge,
              { borderColor: theme.surface },
            ]}>
            <Ionicons name="checkmark" size={12} color="#FFFFFF" />
          </View>
        </View>

        <Text
          style={[styles.title, { color: theme.text }]}
          accessibilityRole="header">
          Welcome to AdStreet
        </Text>

        <Text style={[styles.body, { color: theme.textSecondary }]}>
          Thanks for signing up. Your account is ready, and your feed is set to the interests you picked. Discover briefs, connect with creatives, and follow what is moving across the industry.
        </Text>

        <GradientButton
          title="Explore Home"
          showArrow={false}
          onPress={handleDismiss}
          style={styles.cta}
        />
      </View>
    </CenterModal>
  );
};

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    paddingTop: 12,
    paddingHorizontal: 6,
    paddingBottom: 4,
  },
  closeBtn: {
    position: 'absolute',
    top: -4,
    end: -4,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  logoWrap: {
    position: 'relative',
    marginTop: 6,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 60,
    height: 58,
  },
  checkBadge: {
    position: 'absolute',
    bottom: -2,
    end: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#16A34A',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: SuisseFonts.worksMedium,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 10,
  },
  body: {
    fontFamily: SwitzerFonts.regular,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 20,
  },
  cta: {
    width: '100%',
    borderRadius: 16,
    shadowColor: BrandColors.primary,
  },
});

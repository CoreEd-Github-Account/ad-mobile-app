import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { useModalNav } from '@/components/navigation/ModalNavContext';
import { useAccountState } from '@/store/account';
import { SuisseFonts } from '@/constants/typography';

interface AccountProfileHeaderProps {
  compact?: boolean;
  onBack?: () => void;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
  onPressEdit?: () => void;
  onPressSettings?: () => void;
  rightAction?: 'edit' | 'settings' | 'both' | 'none';
}

const DEFAULT_AVATAR = require('@/assets/images/account/profile-avatar.png');

export const AccountProfileHeader: React.FC<AccountProfileHeaderProps> = ({
  compact = false,
  onBack,
  onOpenMenu,
  onOpenSearch,
  onOpenNotifications,
  onPressEdit,
  onPressSettings,
  rightAction = 'edit',
}) => {
  const insets = useSafeAreaInsets();
  const inModal = Boolean(useModalNav());
  const account = useAccountState();
  const avatarSource = account.avatarUri ? { uri: account.avatarUri } : DEFAULT_AVATAR;

  return (
    <LinearGradient
      colors={['#EC2029', '#6C2326']}
      locations={[0, 1]}
      start={{ x: 0, y: 0.88 }}
      end={{ x: 1, y: 0.12 }}
      style={[
        styles.header,
        {
          paddingTop: inModal ? 36 : Math.max(insets.top, 12) + 4,
          paddingBottom: compact ? 12 : inModal ? 14 : 18,
        },
      ]}>
      {compact ? (
        onBack ? (
          <View style={styles.backRow}>
            <HapticPressable
              haptic="light"
              scaleTo={0.92}
              borderRadius={17}
              hitSlop={6}
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.actionCircle}>
              <Ionicons name="arrow-back" size={17} color="#FFFFFF" />
            </HapticPressable>
          </View>
        ) : null
      ) : (
        <View style={styles.identityRow}>
          {onBack && (
            <HapticPressable
              haptic="light"
              scaleTo={0.92}
              borderRadius={17}
              hitSlop={6}
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.actionCircle}>
              <Ionicons name="arrow-back" size={17} color="#FFFFFF" />
            </HapticPressable>
          )}
          <Image
            source={avatarSource}
            style={styles.avatar}
            contentFit="cover"
          />

          <View style={styles.identityText}>
            <View style={styles.nameRow}>
              <Text
                maxFontSizeMultiplier={1.3}
                style={styles.name}
                numberOfLines={2}>
                {account.name}
              </Text>
            </View>

            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.92)" />
              <Text
                maxFontSizeMultiplier={1.25}
                style={styles.locationText}
                numberOfLines={1}>
                {account.city}
              </Text>
            </View>
          </View>

          {rightAction !== 'none' && (
            <View style={styles.rightActions}>
              {(rightAction === 'settings' || rightAction === 'both') && onPressSettings && (
                <HapticPressable
                  haptic="light"
                  scaleTo={0.92}
                  borderRadius={17}
                  hitSlop={6}
                  onPress={onPressSettings}
                  accessibilityRole="button"
                  accessibilityLabel="Account Settings"
                  style={styles.actionCircle}>
                  <Ionicons name="settings-outline" size={16} color="#FFFFFF" />
                </HapticPressable>
              )}
              {(rightAction === 'edit' || rightAction === 'both') && onPressEdit && (
                <HapticPressable
                  haptic="light"
                  scaleTo={0.92}
                  borderRadius={17}
                  hitSlop={6}
                  onPress={onPressEdit}
                  accessibilityRole="button"
                  accessibilityLabel="Edit Profile"
                  style={styles.actionCircle}>
                  <Ionicons name="pencil" size={15} color="#FFFFFF" />
                </HapticPressable>
              )}
            </View>
          )}
        </View>
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 14,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  identityText: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontFamily: SuisseFonts.worksMedium,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: -0.4,
    color: '#FFFFFF',
    flexShrink: 1,
  },
  verifiedBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedImg: {
    width: 17,
    height: 17,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  locationText: {
    fontSize: 13,
    lineHeight: 16,
    color: 'rgba(255, 255, 255, 0.94)',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import React from 'react';
import { Linking, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Text } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

const SIDAT_URL = 'https://www.sidat.net/';

/**
 * Small attribution line shown at the very end of a page's scrolling content
 * (inside the ScrollView / as a FlatList's ListFooterComponent), above the bottom padding
 * that clears the floating tab bar.
 */
export const PoweredBy: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  const theme = useAppTheme();
  return (
    <Pressable
      onPress={() => {
        Linking.openURL(SIDAT_URL).catch(() => {});
      }}
      hitSlop={8}
      accessibilityRole="link"
      accessibilityLabel="Powered by Sidat Technologies & Digital, opens sidat.net"
      style={[styles.wrap, style]}>
      <Text numberOfLines={1} style={[styles.text, { color: theme.textMuted }]}>
        Powered By
      </Text>
      <Image
        source={require('@/assets/images/sidat-logo.png')}
        style={styles.logo}
        contentFit="contain"
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 20, paddingBottom: 8 },
  logo: { width: 28, height: 26 },
  text: { fontSize: 13, lineHeight: 17, opacity: 0.75, letterSpacing: 0.2 },
});

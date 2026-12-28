import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/AppText';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FLOATING_BAR_CLEARANCE } from '@/components/navigation/FloatingTabBarOverlay';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { HapticPressable } from '@/components/ui/HapticPressable';
import {
  iosShadow,
  BrandColors,
  Radii,
  Shadows,
  SignaturePastelGradient,
} from '@/constants/theme';
import { AppTheme } from '@/theme/colors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import {
  ADBOOKS_PALETTE,
  AdBooksCompany,
  AdBooksGuru,
  AdBooksHubTab,
  COMPANY_DIRECTORY_FILTERS,
  COMPANY_LOCATIONS,
  type CompanyLocation,
  CompanyDirectoryFilter,
  GURU_DIRECTORY_FILTERS,
  GuruDirectoryFilter,
  useAdBooksStore,
} from './adBooksData';
import { ModuleBannerHeader } from '@/components/ui/ModuleBannerHeader';
import { CompanyLogoTile, GuruAvatarTile } from './AdBooksParts';
import { StickyTopBar, useStickyBar } from '@/components/navigation/StickyTopBar';
import { setTabBarCollapsed } from '@/store/tabBarCollapse';
import { SuisseFonts, SwitzerFonts } from '@/constants/typography';

const CompanyRowCard = memo<{
  company: AdBooksCompany;
  index: number;
  reduceMotion: boolean;
  onPress: (c: AdBooksCompany) => void;
}>(({ company, index, reduceMotion, onPress }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <Animated.View
      entering={
        reduceMotion
          ? undefined
          : FadeInDown.delay(Math.min(index * 45, 220)).duration(260)
      }>
      <HapticPressable
        haptic="light"
        scaleTo={0.985}
        borderRadius={16}
        onPress={() => onPress(company)}
        accessibilityRole="button"
        accessibilityLabel={`View ${company.name}`}
        style={styles.companyCard}>
        <CompanyLogoTile company={company} size={62} />
        <View style={styles.companyCardBody}>
          <Text
            maxFontSizeMultiplier={1.2}
            style={styles.companyName}
            numberOfLines={1}>
            {company.name}
          </Text>
          <Text
            maxFontSizeMultiplier={1.25}
            style={styles.companySummary}
            numberOfLines={2}>
            {company.summary}
          </Text>
        </View>
      </HapticPressable>
    </Animated.View>
  );
});

const CompanyGridCard = memo<{
  company: AdBooksCompany;
  index: number;
  reduceMotion: boolean;
  onPress: (c: AdBooksCompany) => void;
}>(({ company, index, reduceMotion, onPress }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <Animated.View
      entering={
        reduceMotion
          ? undefined
          : FadeInDown.delay(Math.min(index * 45, 220)).duration(260)
      }
      style={styles.guruCardSlot}>
      <View style={styles.guruCard}>
        <HapticPressable
          haptic="light"
          scaleTo={0.97}
          borderRadius={16}
          onPress={() => onPress(company)}
          accessibilityRole="button"
          accessibilityLabel={`View ${company.name}`}
          style={styles.guruCardInner}>
          <View style={styles.guruTopRow}>
            <CompanyLogoTile company={company} size={50} />
            <View style={styles.guruTitleCol}>
              <Text
                maxFontSizeMultiplier={1.2}
                style={styles.guruName}
                numberOfLines={2}>
                {company.name}
              </Text>
              <Text
                maxFontSizeMultiplier={1.2}
                style={styles.guruRole}
                numberOfLines={1}>
                {company.profileType || company.city}
              </Text>
            </View>
          </View>
          <Text
            maxFontSizeMultiplier={1.25}
            style={styles.guruBlurb}
            numberOfLines={3}>
            {company.summary}
          </Text>
        </HapticPressable>
      </View>
    </Animated.View>
  );
});

type SortOption = 'newest' | 'alphabetical' | 'monthly_active';

const SORT_OPTIONS: { id: SortOption; label: string; shortLabel: string; icon: IconName }[] = [
  { id: 'newest', label: 'Newest', shortLabel: 'Newest', icon: 'time-outline' },
  { id: 'alphabetical', label: 'Alphabetical (A–Z)', shortLabel: 'A–Z', icon: 'text-outline' },
  { id: 'monthly_active', label: 'Monthly Active Member', shortLabel: 'Active', icon: 'flame-outline' },
];

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const FILTER_ICONS: Record<string, IconName> = {
  All: 'apps-outline',
  // Company / AdBooks profile types
  Agency: 'business-outline',
  Agencies: 'business-outline',
  'Event Agency': 'calendar-outline',
  Brand: 'pricetag-outline',
  Company: 'briefcase-outline',
  'Media Owner': 'tv-outline',
  'Production House': 'videocam-outline',
  Production: 'videocam-outline',
  Supplier: 'cube-outline',
  Vendor: 'storefront-outline',
  'Guru / Consultant': 'bulb-outline',
  Digital: 'globe-outline',
  // Professional / Individual roles
  Individual: 'person-outline',
  Professional: 'person-outline',
  Freelancer: 'laptop-outline',
  Consultant: 'chatbubbles-outline',
  Speaker: 'megaphone-outline',
  'Media Host': 'radio-outline',
  Podcaster: 'mic-outline',
  Journalist: 'newspaper-outline',
  Author: 'book-outline',
  'Guest Contributor': 'create-outline',
  Instructor: 'school-outline',
  'Course Creator': 'book-outline',
  Mentor: 'people-outline',
  Student: 'reader-outline',
  // Legacy / locations
  Karachi: 'location-outline',
  Lahore: 'location-outline',
  AdBazaar: 'storefront-outline',
  AdBooks: 'book-outline',
  AdLeaks: 'newspaper-outline',
  AdMeet: 'calendar-outline',
};

const GuruRowCard = memo<{
  guru: AdBooksGuru;
  index: number;
  reduceMotion: boolean;
  onPress: (g: AdBooksGuru) => void;
}>(({ guru, index, reduceMotion, onPress }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <Animated.View
      entering={
        reduceMotion
          ? undefined
          : FadeInDown.delay(Math.min(index * 45, 220)).duration(260)
      }>
      <HapticPressable
        haptic="light"
        scaleTo={0.985}
        borderRadius={16}
        onPress={() => onPress(guru)}
        accessibilityRole="button"
        accessibilityLabel={`View ${guru.name}`}
        style={styles.companyCard}>
        <GuruAvatarTile guru={guru} size={62} />
        <View style={styles.companyCardBody}>
          <Text
            maxFontSizeMultiplier={1.2}
            style={styles.companyName}
            numberOfLines={1}>
            {guru.name}
          </Text>
          <Text
            maxFontSizeMultiplier={1.2}
            style={styles.guruListRole}
            numberOfLines={1}>
            {guru.shortRole}
          </Text>
          <Text
            maxFontSizeMultiplier={1.25}
            style={styles.companySummary}
            numberOfLines={1}>
            {guru.directoryBlurb}
          </Text>
        </View>
      </HapticPressable>
    </Animated.View>
  );
});

const GuruDirectoryCard = memo<{
  guru: AdBooksGuru;
  index: number;
  reduceMotion: boolean;
  onPress: (g: AdBooksGuru) => void;
}>(({ guru, index, reduceMotion, onPress }) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const isDark = theme.scheme === 'dark';

  const cardInner = (
    <HapticPressable
      haptic="light"
      scaleTo={0.985}
      borderRadius={16}
      onPress={() => onPress(guru)}
      accessibilityRole="button"
      accessibilityLabel={`View ${guru.name} profile`}
      style={styles.guruCardInner}>
      <View style={styles.guruTopRow}>
        <GuruAvatarTile guru={guru} size={42} />
        <View style={styles.guruTitleCol}>
          <Text
            maxFontSizeMultiplier={1.2}
            style={styles.guruName}
            numberOfLines={2}>
            {guru.name}
          </Text>
          <Text
            maxFontSizeMultiplier={1.2}
            style={styles.guruRole}
            numberOfLines={2}>
            {guru.shortRole}
          </Text>
        </View>
      </View>

      <Text
        maxFontSizeMultiplier={1.25}
        style={styles.guruBlurb}
        numberOfLines={3}>
        {guru.directoryBlurb}
      </Text>
    </HapticPressable>
  );

  return (
    <Animated.View
      entering={
        reduceMotion
          ? undefined
          : FadeInDown.delay(Math.min(index * 45, 220)).duration(260)
      }
      style={styles.guruCardSlot}>
      {guru.isFeatured && !isDark ? (
        <LinearGradient
          colors={SignaturePastelGradient.colors}
          locations={SignaturePastelGradient.locations}
          start={SignaturePastelGradient.start}
          end={SignaturePastelGradient.end}
          style={styles.guruCard}>
          {cardInner}
        </LinearGradient>
      ) : (
        <View style={styles.guruCard}>{cardInner}</View>
      )}
    </Animated.View>
  );
});

interface AdBooksHubViewProps {
  activeTab: AdBooksHubTab;
  onChangeTab: (tab: AdBooksHubTab) => void;
  onSelectCompany: (company: AdBooksCompany) => void;
  onSelectGuru: (guru: AdBooksGuru) => void;
  onOpenAddCompany: () => void;
  onOpenMenu: () => void;
  onPressBrand: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
  onOpenAdLeaks?: () => void;
  onBack?: () => void;
}

/** Figma 211:3413 (AdBooks Hub) & 223:917 (Guru Directory). */
export const AdBooksHubView: React.FC<AdBooksHubViewProps> = ({
  activeTab,
  onChangeTab,
  onSelectCompany,
  onSelectGuru,
  onOpenAddCompany,
  onOpenMenu,
  onPressBrand,
  onOpenSearch,
  onOpenNotifications,
  onOpenAdLeaks,
  onBack,
}) => {
  const styles = useThemedStyles(createStyles);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const sticky = useStickyBar(200);
  const reduceMotion = useReducedMotion() ?? false;
  const { companies, gurus } = useAdBooksStore();
  const prevScrollY = useSharedValue(0);

  // Start expanded on entry, and always restore when leaving AdBooks.
  useEffect(() => {
    setTabBarCollapsed(false);
    return () => setTabBarCollapsed(false);
  }, []);

  useAnimatedReaction(
    () => sticky.scrollY.value,
    (y) => {
      const delta = y - prevScrollY.value;
      prevScrollY.value = y;
      if (y > 40 && delta > 4) {
        scheduleOnRN(setTabBarCollapsed, true);
      } else if (y <= 10) {
        scheduleOnRN(setTabBarCollapsed, false);
      }
    },
  );

  const [query, setQuery] = useState('');
  const [companyFilter, setCompanyFilter] = useState<CompanyDirectoryFilter>('All');
  const [companyLocation, setCompanyLocation] = useState<CompanyLocation>('All');
  const [guruFilter, setGuruFilter] = useState<GuruDirectoryFilter>('All');
  const [guruLocation, setGuruLocation] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const searchFocus = useSharedValue(0);
  const searchBorderStyle = useAnimatedStyle(() => ({
    borderColor:
      searchFocus.value > 0.5
        ? 'rgba(236, 32, 41, 0.45)'
        : theme.scheme === 'dark'
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(255, 255, 255, 0.92)',
  }));

  // Search starts as a round icon button and grows to the full bar when tapped on Gurus (matching AdBazaar).
  const [searchOpen, setSearchOpen] = useState(false);
  const searchExpand = useSharedValue(0);
  const searchFullW = useSharedValue(0);
  const searchBoxAnim = useAnimatedStyle(() => ({
    width: searchFullW.value > 0 ? interpolate(searchExpand.value, [0, 1], [46, searchFullW.value]) : 46,
  }));
  const searchInputAnim = useAnimatedStyle(() => ({
    opacity: interpolate(searchExpand.value, [0.35, 1], [0, 1], Extrapolation.CLAMP),
  }));
  const sectionAnim = useAnimatedStyle(() => ({
    height: interpolate(searchExpand.value, [0, 1], [48, 108]),
  }));
  const chipsAnim = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(searchExpand.value, [0, 1], [62, 0]) },
      { translateY: interpolate(searchExpand.value, [0, 1], [0, 60]) },
    ],
  }));
  const chipsSpacerAnim = useAnimatedStyle(() => ({
    width: interpolate(searchExpand.value, [0, 1], [0, 8]),
  }));
  const openSearch = () => {
    setSearchOpen(true);
    searchExpand.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) });
    setTimeout(() => searchInputRef.current?.focus(), 140);
  };
  const closeSearchIfEmpty = () => {
    if (query.length > 0) return;
    searchExpand.value = withTiming(0, { duration: 280, easing: Easing.out(Easing.quad) });
    setSearchOpen(false);
  };

  const companyCategories = useMemo(() => {
    const seen = new Set<string>();
    for (const c of companies) {
      const cat = (c.profileType || '').trim();
      if (cat) seen.add(cat);
    }
    return ['All', ...Array.from(seen).sort((a, b) => a.localeCompare(b))];
  }, [companies]);

  const companyLocations = useMemo(() => {
    const byLower = new Map<string, string>();
    for (const c of companies) {
      const city = (c.city || '').trim();
      if (!city) continue;
      const key = city.toLowerCase();
      if (!byLower.has(key)) byLower.set(key, city);
    }
    return ['All', ...Array.from(byLower.values()).sort((a, b) => a.localeCompare(b))];
  }, [companies]);

  const guruCategories = useMemo(() => {
    const seen = new Set<string>();
    for (const g of gurus) {
      const role = (g.shortRole || '').trim();
      if (role) seen.add(role);
    }
    return ['All', ...Array.from(seen).sort((a, b) => a.localeCompare(b))];
  }, [gurus]);

  const guruLocations = useMemo(() => {
    const byLower = new Map<string, string>();
    for (const g of gurus) {
      const place = (g.city || g.country || '').trim();
      if (!place) continue;
      const key = place.toLowerCase();
      if (!byLower.has(key)) byLower.set(key, place);
    }
    return ['All', ...Array.from(byLower.values()).sort((a, b) => a.localeCompare(b))];
  }, [gurus]);

  const visibleCompanies = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = companies.filter((c) => {
      if (companyLocation !== 'All' && c.city.toLowerCase() !== companyLocation.toLowerCase()) {
        return false;
      }
      if (companyFilter !== 'All') {
        const cat = (c.profileType || '').trim().toLowerCase();
        const selected = companyFilter.trim().toLowerCase();
        if (cat !== selected) {
          return false;
        }
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (c.profileType || '').toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      if (sortOption === 'alphabetical') {
        return a.name.localeCompare(b.name);
      }
      if (sortOption === 'monthly_active') {
        const activeDiff = Number(Boolean(b.isVerified)) - Number(Boolean(a.isVerified));
        if (activeDiff !== 0) return activeDiff;
      }
      const timeA = a.createdAt ? Date.parse(a.createdAt) : 0;
      const timeB = b.createdAt ? Date.parse(b.createdAt) : 0;
      return timeB - timeA;
    });
  }, [companies, companyFilter, companyLocation, query, sortOption]);

  const visibleGurus = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = gurus.filter((g) => {
      if (guruLocation !== 'All') {
        const place = (g.city || g.country || '').trim().toLowerCase();
        if (place !== guruLocation.trim().toLowerCase()) {
          return false;
        }
      }
      if (guruFilter !== 'All') {
        const role = (g.shortRole || '').trim().toLowerCase();
        if (role !== guruFilter.trim().toLowerCase()) {
          return false;
        }
      }
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.shortRole.toLowerCase().includes(q) ||
        (g.city || '').toLowerCase().includes(q) ||
        (g.country || '').toLowerCase().includes(q) ||
        g.directoryBlurb.toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      if (sortOption === 'alphabetical') {
        return a.name.localeCompare(b.name);
      }
      if (sortOption === 'monthly_active') {
        const activeDiff = Number(Boolean(b.isVerified)) - Number(Boolean(a.isVerified));
        if (activeDiff !== 0) return activeDiff;
      }
      const timeA = a.createdAt ? Date.parse(a.createdAt) : 0;
      const timeB = b.createdAt ? Date.parse(b.createdAt) : 0;
      return timeB - timeA;
    });
  }, [gurus, guruFilter, guruLocation, query, sortOption]);

  const currentSortMeta = SORT_OPTIONS.find((s) => s.id === sortOption) ?? SORT_OPTIONS[0]!;

  const renderSharedHeader = () => (
    <View>
      <ModuleBannerHeader
        art={require('@/assets/images/categories/adbooks-banner.png')}
        bg="#F6B213"
        artTop="100%"
        accessibilityLabel="AdBooks"
        onBack={onBack}
        onOpenNotifications={onOpenNotifications}
      />

      {/* Search + Categories / Tab Controls matching AdBazaar */}
      <Animated.View
        style={[styles.searchSection, sectionAnim]}
        onLayout={(e) => {
          searchFullW.value = e.nativeEvent.layout.width - 32;
        }}>
        <Animated.View style={[styles.chipsLayer, chipsAnim]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.quickCategoriesContentInline}>
            <Animated.View style={chipsSpacerAnim} />
            {activeTab === 'companies'
              ? companyCategories.map((f) => {
                const active = companyFilter === f;
                return (
                  <HapticPressable
                    key={f}
                    haptic="selection"
                    scaleTo={0.95}
                    borderRadius={14}
                    onPress={() => setCompanyFilter(f as CompanyDirectoryFilter)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.filterPill, active && styles.filterPillActive]}>
                    <Ionicons
                      name={FILTER_ICONS[f] ?? 'briefcase-outline'}
                      size={18}
                      color={ADBOOKS_PALETTE.accentRed}
                    />
                    <Text
                      maxFontSizeMultiplier={1.3}
                      style={[styles.filterText, active && styles.filterTextActive]}>
                      {f}
                    </Text>
                  </HapticPressable>
                );
              })
              : guruCategories.map((f) => {
                const active = guruFilter === f;
                return (
                  <HapticPressable
                    key={f}
                    haptic="selection"
                    scaleTo={0.95}
                    borderRadius={14}
                    onPress={() => setGuruFilter(f as GuruDirectoryFilter)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.filterPill, active && styles.filterPillActive]}>
                    <Ionicons
                      name={FILTER_ICONS[f] ?? 'person-outline'}
                      size={18}
                      color={ADBOOKS_PALETTE.accentRed}
                    />
                    <Text
                      maxFontSizeMultiplier={1.3}
                      style={[styles.filterText, active && styles.filterTextActive]}>
                      {f}
                    </Text>
                  </HapticPressable>
                );
              })}
          </ScrollView>
        </Animated.View>

        <Animated.View
          style={[styles.searchBox, styles.searchBoxFixed, searchBorderStyle, searchBoxAnim]}>
          <Ionicons name="search-outline" size={17} color={BrandColors.primary} />
          <Animated.View
            style={[{ flex: 1, marginStart: 12 }, searchInputAnim]}
            pointerEvents={searchOpen ? 'auto' : 'none'}>
            <TextInput
              ref={searchInputRef}
              value={query}
              onChangeText={setQuery}
              onFocus={() => {
                searchFocus.value = withTiming(1, { duration: 180 });
              }}
              onBlur={() => {
                searchFocus.value = withTiming(0, { duration: 180 });
                closeSearchIfEmpty();
              }}
              placeholder={activeTab === 'companies' ? 'Search companies' : 'Search professionals'}
              placeholderTextColor={theme.textMuted}
              returnKeyType="search"
              autoComplete="off"
              autoCorrect={false}
              underlineColorAndroid="transparent"
              style={styles.searchInput}
              accessibilityLabel={
                activeTab === 'companies' ? 'Search companies' : 'Search professionals'
              }
            />
          </Animated.View>
          {query.length > 0 ? (
            <HapticPressable
              onPress={() => setQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={17} color={theme.textMuted} />
            </HapticPressable>
          ) : null}
          {searchOpen ? null : (
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={openSearch}
              accessibilityRole="button"
              accessibilityLabel={
                activeTab === 'companies' ? 'Search companies' : 'Search professionals'
              }
            />
          )}
        </Animated.View>
      </Animated.View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.locChipsRow}
        style={styles.locChipsScroll}>
        {(activeTab === 'companies' ? companyLocations : guruLocations).map((loc) => {
          const active =
            activeTab === 'companies' ? loc === companyLocation : loc === guruLocation;
          return (
            <HapticPressable
              key={loc}
              haptic="selection"
              scaleTo={0.96}
              borderRadius={999}
              onPress={() => {
                if (activeTab === 'companies') {
                  setCompanyLocation(loc as CompanyLocation);
                } else {
                  setGuruLocation(loc);
                }
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.locChip, active && styles.locChipActive]}>
              <Ionicons
                name={loc === 'All' ? 'apps-outline' : 'location-outline'}
                size={14}
                color={active ? '#FFFFFF' : BrandColors.primary}
              />
              <Text style={[styles.locChipText, active && styles.locChipTextActive]}>{loc}</Text>
            </HapticPressable>
          );
        })}
      </ScrollView>

      <View style={styles.controlsWrap}>
        <View style={styles.segmentedBar}>
          {(
            [
              { id: 'companies', label: 'Companies' },
              { id: 'gurus', label: 'Professionals' },
            ] as { id: AdBooksHubTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <HapticPressable
                key={tab.id}
                haptic="selection"
                scaleTo={0.97}
                borderRadius={Radii.pill}
                onPress={() => onChangeTab(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.segPill, active && styles.segPillActive]}>
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={[styles.segText, active && styles.segTextActive]}>
                  {tab.label}
                </Text>
              </HapticPressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionHeaderRow}>
        <Text maxFontSizeMultiplier={1.25} style={styles.sectionTitleInline}>
          Filter
        </Text>
        <View style={styles.headerActionsRow}>
          <HapticPressable
            haptic="selection"
            scaleTo={0.95}
            borderRadius={12}
            onPress={() => setSortSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Sort by ${currentSortMeta.label}`}
            style={styles.sortBtn}>
            <Ionicons name="swap-vertical-outline" size={16} color={BrandColors.primary} />
            <Text style={styles.sortBtnText}>{currentSortMeta.shortLabel}</Text>
            <Ionicons name="chevron-down" size={14} color={theme.textSecondary} />
          </HapticPressable>
          <View style={styles.viewToggleWrap}>
            <HapticPressable
              haptic="selection"
              scaleTo={0.94}
              borderRadius={10}
              onPress={() => setViewMode('list')}
              accessibilityRole="button"
              accessibilityLabel="List view"
              accessibilityState={{ selected: viewMode === 'list' }}
              style={[styles.viewToggleBtn, viewMode === 'list' && styles.viewToggleBtnActive]}>
              <Ionicons
                name="list-outline"
                size={18}
                color={viewMode === 'list' ? '#FFFFFF' : theme.textSecondary}
              />
            </HapticPressable>
            <HapticPressable
              haptic="selection"
              scaleTo={0.94}
              borderRadius={10}
              onPress={() => setViewMode('cards')}
              accessibilityRole="button"
              accessibilityLabel="Card view"
              accessibilityState={{ selected: viewMode === 'cards' }}
              style={[styles.viewToggleBtn, viewMode === 'cards' && styles.viewToggleBtnActive]}>
              <Ionicons
                name="grid-outline"
                size={17}
                color={viewMode === 'cards' ? '#FFFFFF' : theme.textSecondary}
              />
            </HapticPressable>
          </View>
        </View>
      </View>
    </View>
  );

  const renderSortSheet = () => (
    <BottomSheet visible={sortSheetOpen} onClose={() => setSortSheetOpen(false)}>
      <Text style={styles.sortSheetTitle}>Sort by</Text>
      <View style={styles.sortOptionsList}>
        {SORT_OPTIONS.map((opt) => {
          const active = opt.id === sortOption;
          return (
            <HapticPressable
              key={opt.id}
              haptic="selection"
              scaleTo={0.98}
              borderRadius={14}
              onPress={() => {
                setSortOption(opt.id);
                setSortSheetOpen(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={[styles.sortOptionRow, active && styles.sortOptionRowActive]}>
              <Ionicons
                name={opt.icon}
                size={18}
                color={active ? ADBOOKS_PALETTE.accentRed : theme.textSecondary}
              />
              <Text style={[styles.sortOptionText, active && styles.sortOptionTextActive]}>
                {opt.label}
              </Text>
              {active ? (
                <Ionicons name="checkmark-circle" size={18} color={ADBOOKS_PALETTE.accentRed} />
              ) : null}
            </HapticPressable>
          );
        })}
      </View>
    </BottomSheet>
  );

  if (activeTab === 'gurus') {
    const isList = viewMode === 'list';
    return (
      <View style={styles.root}>
        <StickyTopBar logo="adbooks" sticky={sticky} title="adbooks" minimal hideBackToTop onBack={onBack} onOpenNotifications={onOpenNotifications} />
        <Animated.FlatList ref={sticky.scrollRef} onScroll={sticky.onScroll} scrollEventThrottle={16} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled"
          key={isList ? 'gurus-list' : 'gurus-grid'}
          data={visibleGurus}
          numColumns={isList ? 1 : 2}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          columnWrapperStyle={isList ? undefined : styles.guruGridRow}
          contentContainerStyle={{
            paddingBottom: insets.bottom + FLOATING_BAR_CLEARANCE,
          }}
          ListHeaderComponent={renderSharedHeader()}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text maxFontSizeMultiplier={1.2} style={styles.emptyTitle}>
                No Professionals in this category yet
              </Text>
              <HapticPressable
                haptic="light"
                scaleTo={0.96}
                borderRadius={12}
                onPress={() => {
                  setGuruFilter('All');
                  setGuruLocation('All');
                }}
                style={styles.resetPillBtn}>
                <Text maxFontSizeMultiplier={1.2} style={styles.resetPillText}>
                  Show all Professionals
                </Text>
              </HapticPressable>
            </View>
          }
          renderItem={({ item, index }) =>
            isList ? (
              <View style={styles.companyRowPad}>
                <GuruRowCard
                  guru={item}
                  index={index}
                  reduceMotion={reduceMotion}
                  onPress={onSelectGuru}
                />
              </View>
            ) : (
              <GuruDirectoryCard
                guru={item}
                index={index}
                reduceMotion={reduceMotion}
                onPress={onSelectGuru}
              />
            )
          }
        />
        {renderSortSheet()}
      </View>
    );
  }

  const isCompanyList = viewMode === 'list';
  return (
    <View style={styles.root}>
      <StickyTopBar logo="adbooks" sticky={sticky} title="adbooks" minimal hideBackToTop onBack={onBack} onOpenNotifications={onOpenNotifications} />
      <Animated.FlatList ref={sticky.scrollRef} onScroll={sticky.onScroll} scrollEventThrottle={16} keyboardDismissMode="on-drag"
        key={isCompanyList ? 'companies-list' : 'companies-grid'}
        data={visibleCompanies}
        numColumns={isCompanyList ? 1 : 2}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        columnWrapperStyle={isCompanyList ? undefined : styles.guruGridRow}
        contentContainerStyle={{
          paddingBottom: insets.bottom + FLOATING_BAR_CLEARANCE,
        }}
        ListHeaderComponent={renderSharedHeader()}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text maxFontSizeMultiplier={1.2} style={styles.emptyTitle}>
              No companies match "{query}"
            </Text>
            <HapticPressable
              haptic="light"
              scaleTo={0.96}
              borderRadius={12}
              onPress={() => setQuery('')}
              style={styles.resetPillBtn}>
              <Text maxFontSizeMultiplier={1.2} style={styles.resetPillText}>
                Reset search
              </Text>
            </HapticPressable>
          </View>
        }
        renderItem={({ item, index }) =>
          isCompanyList ? (
            <View style={styles.companyRowPad}>
              <CompanyRowCard
                company={item}
                index={index}
                reduceMotion={reduceMotion}
                onPress={onSelectCompany}
              />
            </View>
          ) : (
            <CompanyGridCard
              company={item}
              index={index}
              reduceMotion={reduceMotion}
              onPress={onSelectCompany}
            />
          )
        }
        ListFooterComponent={<>
          <View style={styles.footerWrap}>
            <LinearGradient
              colors={
                theme.scheme === 'dark'
                  ? ['#321B1E', '#1A1A1F', '#2B2214']
                  : ['#F7B9BD', '#FBF5F2', '#F7D29F']
              }
              locations={[0, 0.52, 1]}
              start={{ x: 0, y: 0.2 }}
              end={{ x: 1, y: 0.9 }}
              style={styles.listingCtaBanner}>
              <Text maxFontSizeMultiplier={1.2} style={styles.ctaHeading}>
                Stay Ahead with{'\n'}<Text style={styles.ctaHeadingRed}>AdLeaks</Text>
              </Text>
              <Text maxFontSizeMultiplier={1.3} style={styles.ctaSubtitle}>
                Catch breaking industry news, insights, and fresh leaks from across the ad world.
              </Text>
              <HapticPressable
                haptic="medium"
                scaleTo={0.96}
                borderRadius={14}
                onPress={onOpenAdLeaks ?? onOpenAddCompany}
                accessibilityRole="button"
                accessibilityLabel="Explore AdLeaks"
                style={styles.ctaWhiteBtn}>
                <Text maxFontSizeMultiplier={1.2} style={styles.ctaWhiteText}>
                  Explore AdLeaks
                </Text>
              </HapticPressable>
            </LinearGradient>
          </View>
        </>}
      />
      {renderSortSheet()}
    </View>
  );
};

const createStyles = (t: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: t.scheme === 'dark' ? t.canvas : ADBOOKS_PALETTE.lightCanvas,
    },
    heroHeadline: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 23,
      lineHeight: 30,
      letterSpacing: -0.6,
      color: t.text,
      marginTop: 14,
    },
    searchSection: {
      paddingHorizontal: 16,
      marginTop: 14,
    },
    locChipsScroll: { marginTop: 10, flexGrow: 0 },
    locChipsRow: { paddingHorizontal: 16, gap: 8 },
    locChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      minHeight: 36,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
    },
    locChipActive: { backgroundColor: BrandColors.primary, borderColor: BrandColors.primary },
    locChipText: { fontSize: 13, fontFamily: SwitzerFonts.medium, color: t.text },
    locChipTextActive: { color: '#FFFFFF' },
    controlsWrap: {
      paddingHorizontal: 16,
      gap: 12,
      marginTop: 14,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 46,
      borderRadius: 23,
      paddingHorizontal: 16,
      gap: 12,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255,255,255,0.78)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255,255,255,0.92)',
      ...iosShadow(Shadows.card),
    },
    searchBoxFixed: {
      position: 'absolute',
      top: 1,
      left: 16,
      paddingHorizontal: 14.5,
      overflow: 'hidden',
    },
    chipsLayer: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
    },
    quickCategoriesContentInline: {
      paddingEnd: 16 + 62,
      paddingVertical: 4,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: t.text,
      paddingVertical: 0,
    },
    segmentedBar: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      padding: 4,
      borderRadius: Radii.pill,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255,255,255,0.78)',
      borderWidth: 1,
      borderColor: t.border,
      ...iosShadow(Shadows.card),
    },
    segPill: {
      flex: 1,
      minHeight: 36,
      borderRadius: Radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segPillActive: {
      backgroundColor: ADBOOKS_PALETTE.accentRed,
    },
    segText: {
      fontSize: 15,
      fontFamily: SwitzerFonts.medium,
      color: t.text,
    },
    segTextActive: {
      color: '#FFFFFF',
      fontFamily: SwitzerFonts.bold,
    },
    sectionTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 22,
      letterSpacing: -0.5,
      color: t.text,
      paddingHorizontal: 16,
      marginTop: 18,
      marginBottom: 12,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      marginTop: 18,
      marginBottom: 12,
    },
    sectionTitleInline: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 22,
      letterSpacing: -0.5,
      color: t.text,
    },
    viewToggleWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      padding: 3,
      borderRadius: 12,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255,255,255,0.8)',
      borderWidth: 1,
      borderColor: t.border,
    },
    viewToggleBtn: {
      width: 32,
      height: 32,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewToggleBtnActive: {
      backgroundColor: ADBOOKS_PALETTE.accentRed,
    },
    guruListRole: {
      fontFamily: SwitzerFonts.medium,
      fontSize: 12,
      color: BrandColors.primary,
    },
    headerActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    sortBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      height: 38,
      paddingHorizontal: 11,
      borderRadius: 12,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255,255,255,0.8)',
      borderWidth: 1,
      borderColor: t.border,
    },
    sortBtnText: {
      fontFamily: SwitzerFonts.medium,
      fontSize: 13,
      color: t.text,
    },
    sortSheetTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 18,
      color: t.text,
      marginBottom: 12,
    },
    sortOptionsList: {
      gap: 8,
      paddingBottom: 10,
    },
    sortOptionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderRadius: 14,
      backgroundColor: t.scheme === 'dark' ? t.surface : '#F8FAFC',
      borderWidth: 1,
      borderColor: t.border,
    },
    sortOptionRowActive: {
      borderColor: ADBOOKS_PALETTE.accentRed,
      backgroundColor:
        t.scheme === 'dark' ? 'rgba(236, 32, 41, 0.14)' : 'rgba(236, 32, 41, 0.06)',
    },
    sortOptionText: {
      flex: 1,
      fontFamily: SwitzerFonts.medium,
      fontSize: 15,
      color: t.text,
    },
    sortOptionTextActive: {
      color: ADBOOKS_PALETTE.accentRed,
      fontFamily: SwitzerFonts.bold,
    },
    companyRowPad: {
      paddingHorizontal: 16,
      marginBottom: 12,
    },
    companyCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 6,
      paddingEnd: 12,
      borderRadius: 16,
      gap: 12,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255,255,255,0.75)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255,255,255,0.92)',
      ...iosShadow(Shadows.card),
    },
    companyCardBody: {
      flex: 1,
      gap: 4,
      paddingVertical: 4,
    },
    companyName: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 16,
      color: t.text,
    },
    companySummary: {
      fontSize: 13,
      lineHeight: 20,
      color: t.textSecondary,
    },
    footerWrap: {
      paddingHorizontal: 16,
      marginTop: 10,
    },
    listingCtaBanner: {
      borderRadius: 20,
      paddingHorizontal: 22,
      paddingVertical: 24,
      alignItems: 'center',
      gap: 10,
      borderWidth: 1,
      borderColor: t.border,
      ...iosShadow(Shadows.card),
    },
    ctaHeading: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 22,
      lineHeight: 28,
      color: t.text,
      textAlign: 'center',
    },
    ctaHeadingRed: {
      color: BrandColors.primary,
    },
    ctaSubtitle: {
      fontSize: 14,
      lineHeight: 20,
      color: t.textSecondary,
      textAlign: 'center',
      maxWidth: 260,
    },
    ctaWhiteBtn: {
      marginTop: 4,
      paddingHorizontal: 22,
      paddingVertical: 11,
      borderRadius: 14,
      backgroundColor: '#FFFFFF',
      ...iosShadow(Shadows.card),
    },
    ctaWhiteText: {
      fontSize: 14,
      fontFamily: SwitzerFonts.semibold,
      color: '#1A1A1F',
    },
    gurusSpacer: {
      height: 14,
    },
    filterPill: {
      flexDirection: 'row',
      gap: 7,
      minHeight: 40,
      paddingHorizontal: 11,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255,255,255,0.78)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255,255,255,0.92)',
      ...iosShadow(Shadows.card),
    },
    filterPillActive: {
      backgroundColor: t.scheme === 'dark' ? t.primaryTint : '#FFF2F2',
      borderColor: ADBOOKS_PALETTE.accentRed,
    },
    filterText: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 16,
      lineHeight: 22,
      letterSpacing: -0.4,
      includeFontPadding: false,
      color: t.text,
    },
    filterTextActive: {
      color: ADBOOKS_PALETTE.accentRed,
    },
    guruGridRow: {
      paddingHorizontal: 16,
      gap: 12,
      marginBottom: 12,
    },
    guruCardSlot: {
      flex: 1,
    },
    guruCard: {
      flex: 1,
      borderRadius: 18,
      backgroundColor: t.scheme === 'dark' ? t.surface : 'rgba(255,255,255,0.82)',
      borderWidth: 1,
      borderColor: t.scheme === 'dark' ? t.border : 'rgba(255,255,255,0.92)',
      overflow: 'hidden',
      ...iosShadow(Shadows.card),
    },
    guruCardInner: {
      padding: 12,
      gap: 10,
    },
    guruTopRow: {
      gap: 8,
    },
    guruTitleCol: {
      gap: 1,
    },
    guruName: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 15,
      color: t.text,
    },
    guruRole: {
      fontSize: 13,
      color: t.textSecondary,
    },
    guruBlurb: {
      fontSize: 13,
      lineHeight: 20,
      color: t.text,
      minHeight: 0,
    },
    viewProfileBtn: {
      minHeight: 34,
      borderRadius: 10,
      backgroundColor: ADBOOKS_PALETTE.accentRed,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewProfileText: {
      fontSize: 14,
      fontFamily: SwitzerFonts.bold,
      color: '#FFFFFF',
    },
    emptyBox: {
      marginHorizontal: 16,
      padding: 24,
      borderRadius: 18,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      alignItems: 'center',
      gap: 10,
    },
    emptyTitle: {
      fontFamily: SuisseFonts.worksMedium,
      fontSize: 16,
      color: t.text,
      textAlign: 'center',
    },
    resetPillBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: BrandColors.primary,
    },
    resetPillText: {
      fontSize: 14,
      fontFamily: SwitzerFonts.bold,
      color: '#FFFFFF',
    },
  });

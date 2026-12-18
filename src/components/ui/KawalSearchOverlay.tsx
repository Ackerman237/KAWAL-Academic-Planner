import { useTranslation } from 'react-i18next';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Animated, Keyboard, TouchableWithoutFeedback, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { useMotion } from '../../features/device/useMotion.ts';
import { Input } from './Input.tsx';
import { Badge } from './Badge.tsx';
import { searchAcademicEntities, type SearchResultItem } from '../../data/repositories/searchRepo.ts';

export interface KawalSearchOverlayProps {
  visible: boolean;
  onClose: () => void;
  semesterId?: string;
  placeholder?: string;
}

/**
 * Overlay Pencarian Akademik Global Universal KAWAL.
 * Desain Neo-Brutalist mengambang konsisten di seluruh layar (Beranda, Agenda, Tugas, Mata Kuliah).
 */
export const KawalSearchOverlay: React.FC<KawalSearchOverlayProps> = ({
  visible,
  onClose,
  semesterId = 'sem-5',
  placeholder,
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const [mounted, setMounted] = useState(visible);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const motion = useMotion();
  const searchAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      searchAnim.setValue(0);
      motion.spring(searchAnim, 1, { friction: 8, tension: 70 }).start();
    } else if (mounted) {
      Keyboard.dismiss();
      Animated.timing(searchAnim, {
        toValue: 0,
        duration: motion.ms(160),
        useNativeDriver: true,
      }).start(() => {
        setMounted(false);
        setSearchQuery('');
        setDebouncedQuery('');
      });
    }
  }, [visible, mounted, searchAnim, motion]);

  // Debounce input pencarian (250ms)
  useEffect(() => {
    const next = searchQuery.trim();
    if (!next) {
      setDebouncedQuery('');
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(next), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const searchResults: SearchResultItem[] = React.useMemo(() => {
    if (!debouncedQuery) return [];
    return searchAcademicEntities(debouncedQuery, semesterId);
  }, [debouncedQuery, semesterId]);

  const handleDismiss = () => {
    Keyboard.dismiss();
    Animated.timing(searchAnim, {
      toValue: 0,
      duration: motion.ms(160),
      useNativeDriver: true,
    }).start(() => {
      setMounted(false);
      setSearchQuery('');
      setDebouncedQuery('');
      onClose();
    });
  };

  const handleSelectResult = (item: SearchResultItem) => {
    handleDismiss();
    if (item.type === 'task') {
      router.push('/(tabs)/tasks');
    } else if (item.type === 'course') {
      router.push({
        pathname: '/course/[id]',
        params: { id: item.id },
      });
    } else if (item.type === 'event') {
      router.push('/(tabs)/calendar');
    }
  };

  if (!mounted) return null;

  return (
    <>
      {/* Dim Backdrop: Menutup seluruh layar di bawah header saat pencarian aktif */}
      <TouchableWithoutFeedback onPress={handleDismiss}>
        <Animated.View
          style={[
            styles.searchBackdrop,
            {
              opacity: searchAnim,
            },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Floating Animated Search Bar & Results Dropdown */}
      <Animated.View
        style={[
          styles.searchWrapper,
          {
            opacity: searchAnim,
            transform: [
              {
                translateY: searchAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-12, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Input
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={placeholder ?? t('pickers.searchPh')}
          leftIcon={<Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
          onClear={() => setSearchQuery('')}
          autoFocus
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
          accessibilityLabel={t('pickers.searchA11y')}
        />

        {debouncedQuery.length > 0 && (
          <View style={styles.searchResultsCard}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator
              style={styles.resultsScroll}
            >
              {searchResults.length === 0 ? (
                <Text style={styles.emptySearchText}>
                  {t('pickers.noResults', { query: debouncedQuery })}
                </Text>
              ) : (
                searchResults.map((item) => (
                  <Pressable
                    key={`${item.type}-${item.id}`}
                    style={styles.searchResultItem}
                    onPress={() => handleSelectResult(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.type}: ${item.title}`}
                  >
                    <View style={styles.searchResultLeft}>
                      <Text style={styles.searchResultTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      {item.subtitle && (
                        <Text style={styles.searchResultSubtitle} numberOfLines={1}>
                          {item.subtitle}
                        </Text>
                      )}
                    </View>
                    <Badge
                      label={
                        item.type === 'task'
                          ? t('pickers.typeTask')
                          : item.type === 'course'
                            ? t('pickers.typeCourse')
                            : t('pickers.typeSchedule')
                      }
                      variant={
                        item.type === 'task'
                          ? 'mint'
                          : item.type === 'course'
                            ? 'periwinkle'
                            : 'peach'
                      }
                      size="sm"
                    />
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        )}
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  searchBackdrop: {
    position: 'absolute',
    top: 64,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: THEME.overlay.ink(0.35),
    zIndex: 90,
  },
  searchWrapper: {
    position: 'absolute',
    top: 64,
    left: 0,
    right: 0,
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: 8,
    zIndex: 100,
  },
  searchResultsCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: 8,
    marginTop: 8,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.card.boxShadow,
  },
  resultsScroll: {
    maxHeight: 280,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.overlay.tint(0.08),
  },
  searchResultLeft: {
    flex: 1,
    marginRight: 10,
  },
  searchResultTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  searchResultSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.overlay.tint(0.65),
    marginTop: 2,
  },
  emptySearchText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    color: THEME.overlay.tint(0.65),
    textAlign: 'center',
    paddingVertical: 14,
  },
});

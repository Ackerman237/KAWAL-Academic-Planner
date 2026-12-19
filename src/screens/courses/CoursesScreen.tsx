import { isTactileEnabled } from '../../features/device/motion.ts';
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, BackHandler, Platform, Animated, Easing, DeviceEventEmitter } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Settings,
  ChevronDown,
  Layers,
  Plus,
  User,
  Clock,
  MapPin,
  X,
  Trash2,
  AlertTriangle,
  List,
  LayoutGrid,
} from 'lucide-react-native';
import { appStorage } from '../../data/storage/appStorage.ts';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useMotion } from '../../features/device/useMotion.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
import { KawalSearchOverlay } from '../../components/ui/KawalSearchOverlay.tsx';
import {
  buildCoursesViewData,
  getCoursesFromDb,
  deleteCourseInDb,
  type EnrichedCourseItem,
} from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { isoWeekday, localDateStr } from '../../domain/time.ts';
import { AddCourseSheet } from './components/AddCourseSheet.tsx';
import { KawalSemesterModal } from './components/KawalSemesterModal.tsx';
import { createStyles } from './courses.styles.ts';

const COURSE_COLORS = [
  'periwinkle',
  'lilac',
  'pink',
  'sky',
  'peach',
  'stone',
] as const;

export default function CoursesScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>(() =>
    appStorage.getString('courses.viewMode') === 'grid' ? 'grid' : 'list'
  );

  const handleChangeViewMode = (mode: 'list' | 'grid') => {
    if (mode === viewMode) return;
    layoutAnimateNext();
    setViewMode(mode);
    appStorage.setString('courses.viewMode', mode);
  };

  // Focus effect untuk sinkronisasi SQLite
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  // Semester terpilih & daftar semester dari SQLite
  const allSemesters = useMemo(() => getSemestersFromDb(), [refreshKey]);
  const activeSemester = useMemo(
    () => allSemesters.find((s) => s.isActive) ?? allSemesters[0],
    [allSemesters]
  );
  const [selectedSemesterId, setSelectedSemesterId] = useState<string | undefined>(undefined);
  const [isSemesterModalOpen, setIsSemesterModalOpen] = useState(false);

  const currentSemester = useMemo(() => {
    if (selectedSemesterId) {
      return allSemesters.find((s) => s.id === selectedSemesterId) ?? activeSemester;
    }
    return activeSemester;
  }, [allSemesters, selectedSemesterId, activeSemester]);

  const currentSemesterId = currentSemester?.id ?? 'sem-5';

  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Hitung view data secara reaktif
  const viewData = useMemo(() => {
    return buildCoursesViewData({
      allCourses: getCoursesFromDb(currentSemesterId),
      allEvents: getEventsFromDb(),
      allTasks: getTasksFromDb(),
      semesterId: currentSemesterId,
    });
  }, [refreshKey, currentSemesterId]);

  const displayedCourses = viewData.courses;

  // Ref scroll-to-top on tab re-tap
  const coursesScrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_courses', () => {
      coursesScrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  // Modal Tambah MK State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Modal Peringatan & Konfirmasi Neo-Brutalist
  const [isNoCourseModalOpen, setIsNoCourseModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  // Mode Seleksi Hapus Batch
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const selectionAnim = useRef(new Animated.Value(0)).current;
  const motion = useMotion();

  const enterSelectionMode = (initialId?: string) => {
    setIsSelectionMode(true);
    setSelectedCourseIds(initialId ? [initialId] : []);
    Animated.timing(selectionAnim, {
      toValue: 1,
      duration: motion.ms(220),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const exitSelectionMode = () => {
    Animated.timing(selectionAnim, {
      toValue: 0,
      duration: motion.ms(180),
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setIsSelectionMode(false);
      setSelectedCourseIds([]);
    });
  };

  const toggleSelectCourse = (id: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDeleteSelectedCourses = () => {
    if (selectedCourseIds.length === 0) return;
    setIsDeleteConfirmOpen(true);
  };

  const executeDeleteCourses = () => {
    try {
      selectedCourseIds.forEach((id) => deleteCourseInDb(id));
      exitSelectionMode();
      setIsDeleteConfirmOpen(false);
      setRefreshKey((k) => k + 1);
    } catch {
      setIsDeleteConfirmOpen(false);
    }
  };

  // Back button handling untuk selection mode Android
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        if (isSelectionMode) {
          exitSelectionMode();
          return true;
        }
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isSelectionMode])
  );

  const cardScale = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.92],
  });
  const cardTranslateX = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 22],
  });
  const checkboxOpacity = selectionAnim;
  const checkboxScale = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });
  const checkboxTranslateX = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, 0],
  });

  const renderCourseCard = (item: EnrichedCourseItem) => {
    const courseColor =
      THEME.colors.course[
        (item.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
      ] ?? THEME.colors.periwinkle;
    const isSelected = selectedCourseIds.includes(item.id);

    if (viewMode === 'grid') {
      return (
        <View key={item.id} style={styles.courseGridCardWrap}>
          <Pressable
            onPress={() => {
              if (isSelectionMode) {
                toggleSelectCourse(item.id);
              } else {
                router.push(`/course/${item.id}`);
              }
            }}
            onLongPress={() => {
              if (!isSelectionMode) {
                enterSelectionMode(item.id);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={t('courses.cardA11y', { name: item.name, credits: item.credits, cls: item.className ? `, ${item.className}` : '' })}
            accessibilityHint={isSelectionMode ? t('courses.hintSelect') : t('courses.hintOpen')}
            style={({ pressed }) => [
              styles.courseGridCard,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
          >
            <View style={[styles.gridColorStrip, { backgroundColor: courseColor }]} />
            <View style={styles.gridCardContent}>
              <View>
                <View style={styles.gridTopRow}>
                  <View style={[styles.codeBadge, { backgroundColor: courseColor }]}>
                    <Text style={styles.codeBadgeText}>{item.code ?? 'MK'}</Text>
                  </View>
                  {isSelectionMode ? (
                    <Checkbox
                      checked={isSelected}
                      onToggle={() => toggleSelectCourse(item.id)}
                      accessibilityLabel={t('courses.pickA11y', { name: item.name })}
                    />
                  ) : item.isConflicted ? (
                    <View style={styles.conflictMiniBadge}>
                      <Text style={styles.conflictMiniBadgeText}>{t('courses.conflictBadge')}</Text>
                    </View>
                  ) : item.activeTaskCount > 0 ? (
                    <View style={styles.taskPill}>
                      <View style={styles.taskDot} />
                      <Text style={styles.taskPillText}>{item.activeTaskCount}</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={[styles.gridTitle, { marginTop: 8 }]} numberOfLines={2}>
                  {item.name}
                </Text>
              </View>

              <View style={styles.gridFooter}>
                <Text style={styles.gridMetaText} numberOfLines={1}>
                  {item.scheduleSummary}
                </Text>
                <Text style={styles.gridSksText}>{t('courses.sks', { count: item.credits })}</Text>
              </View>
            </View>
          </Pressable>
        </View>
      );
    }

    return (
      <View key={item.id} style={styles.courseItemRow}>
        {isSelectionMode && (
          <Animated.View
            style={[
              styles.courseCheckboxCol,
              {
                opacity: checkboxOpacity,
                transform: [
                  { scale: checkboxScale },
                  { translateX: checkboxTranslateX },
                ],
              },
            ]}
          >
            <Checkbox
              checked={isSelected}
              onToggle={() => toggleSelectCourse(item.id)}
              accessibilityLabel={t('courses.pickA11y', { name: item.name })}
            />
          </Animated.View>
        )}

        <Animated.View
          style={[
            { flex: 1 },
            {
              transform: [
                { scale: cardScale },
                { translateX: cardTranslateX },
              ],
            },
          ]}
        >
          <Pressable
            onPress={() => {
              if (isSelectionMode) {
                toggleSelectCourse(item.id);
              } else {
                router.push(`/course/${item.id}`);
              }
            }}
            onLongPress={() => {
              if (!isSelectionMode) {
                enterSelectionMode(item.id);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={t('courses.cardA11y', { name: item.name, credits: item.credits, cls: item.className ? `, ${item.className}` : '' })}
            accessibilityHint={
              isSelectionMode
                ? t('courses.hintSelect')
                : t('courses.hintOpen')
            }
            style={({ pressed }) => [
              styles.courseCard,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
          >
            {/* Pita Warna Vertikal Kiri */}
            <View style={[styles.colorStrip, { backgroundColor: courseColor }]} />

            {/* Konten Kartu */}
            <View style={styles.cardContent}>
              {/* Baris Atas: Kode MK, Kelas & SKS, Tugas Aktif Pill */}
              <View style={styles.cardTopRow}>
                <View style={styles.badgeGroup}>
                  <View style={[styles.codeBadge, { backgroundColor: courseColor }]}>
                    <Text style={styles.codeBadgeText}>{item.code ?? 'MK'}</Text>
                  </View>
                  {item.isConflicted && (
                    <View style={styles.conflictMiniBadge}>
                      <Text style={styles.conflictMiniBadgeText}>{t('courses.conflictBadge')}</Text>
                    </View>
                  )}
                  <Text style={styles.classSksText}>
                    {item.className ? `${item.className} · ` : ''}{t('courses.sks', { count: item.credits })}
                  </Text>
                </View>

                {item.activeTaskCount > 0 && (
                  <View style={styles.taskPill}>
                    <View style={styles.taskDot} />
                    <Text style={styles.taskPillText}>
                      {t('courses.activeTasks', { count: item.activeTaskCount })}
                    </Text>
                  </View>
                )}
              </View>

              {/* Judul Mata Kuliah */}
              <Text style={styles.courseTitle}>{item.name}</Text>

              {/* Divider Line */}
              <View style={styles.dividerLine} />

              {/* Dosen & Jadwal Detail */}
              <View style={styles.detailsCol}>
                {item.lecturer && (
                  <View style={styles.lecturerRow}>
                    <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                    <Text numberOfLines={1} style={styles.lecturerText}>
                      {item.lecturer}
                    </Text>
                  </View>
                )}

                <View style={styles.scheduleAndRoomRow}>
                  <View style={styles.metaItem}>
                    <Clock size={14} color={THEME.colors.ink} strokeWidth={2} />
                    <Text style={styles.metaText}>{item.scheduleSummary}</Text>
                  </View>

                  {item.room && (
                    <View style={styles.metaItem}>
                      <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                      <Text style={styles.metaText}>{item.room}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. Header (Fixed Height 64px, Posisi Terkunci) */}
      {isSelectionMode ? (
        <View style={styles.headerSelectionRow}>
          <Pressable
            onPress={exitSelectionMode}
            style={styles.cancelSelectionBtn}
            accessibilityRole="button"
            accessibilityLabel={t('courses.selectCancelA11y')}
          >
            <X size={14} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.cancelSelectionText}>{t('actions.cancel')}</Text>
          </Pressable>
          <Text style={styles.selectionCountText}>
            {t('courses.selectedCount', { count: selectedCourseIds.length })}
          </Text>
          <Pressable
            onPress={handleDeleteSelectedCourses}
            disabled={selectedCourseIds.length === 0}
            style={[
              styles.deleteSelectedBtn,
              selectedCourseIds.length === 0 && styles.deleteSelectedBtnDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('courses.deleteA11y', { count: selectedCourseIds.length })}
          >
            <Trash2 size={14} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.deleteSelectedText}>
              {t('courses.deleteCount', { count: selectedCourseIds.length })}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>{t('courses.title')}</Text>
          <View style={styles.headerActions}>
            <Pressable
              style={({ pressed }) => [
                styles.iconButton,
                viewData.courses.length === 0 && styles.iconButtonDisabled,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              hitSlop={8}
              onPress={() => {
                if (viewData.courses.length === 0) {
                  setIsNoCourseModalOpen(true);
                  return;
                }
                enterSelectionMode();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('courses.manageA11y')}
            >
              <Trash2
                size={18}
                color={viewData.courses.length === 0 ? THEME.colors.muted : THEME.colors.ink}
                strokeWidth={2.2}
              />
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.iconButton,
                isSearchOpen && { backgroundColor: THEME.colors.primary },
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('courses.searchA11y')}
              onPress={() => setIsSearchOpen((prev) => !prev)}
            >
              <Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.iconButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              hitSlop={8}
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel={t('home.settingsLabel')}
            >
              <Settings size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>
      )}

      {/* Overlay Pencarian Akademik Global Universal */}
      <KawalSearchOverlay
        visible={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        semesterId={currentSemesterId}
      />

      <ScrollView
        ref={coursesScrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Controls: Semester Selector & Summary Bar */}
        <View style={styles.topSection}>
          {/* Semester Selector + View Mode Toggle (List / Grid) */}
          <View style={styles.semesterButtonRow}>
            <Pressable
              style={({ pressed }) => [
                styles.semesterButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => setIsSemesterModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('courses.pickSemesterA11y')}
            >
              <Text style={styles.semesterButtonText}>
                {currentSemester?.name ?? t('courses.semester')}
              </Text>
              <ChevronDown size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>

            {viewData.totalCourses > 0 && (
              <View style={styles.viewToggleGroup} accessibilityRole="radiogroup">
                <Pressable
                  style={[
                    styles.viewToggleBtn,
                    viewMode === 'list' && styles.viewToggleBtnActive,
                  ]}
                  onPress={() => handleChangeViewMode('list')}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: viewMode === 'list' }}
                  accessibilityLabel={t('courses.viewListA11y')}
                >
                  <List
                    size={16}
                    color={viewMode === 'list' ? THEME.colors.onPrimary : THEME.colors.ink}
                    strokeWidth={2.5}
                  />
                </Pressable>
                <View style={styles.viewToggleDivider} />
                <Pressable
                  style={[
                    styles.viewToggleBtn,
                    viewMode === 'grid' && styles.viewToggleBtnActive,
                  ]}
                  onPress={() => handleChangeViewMode('grid')}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: viewMode === 'grid' }}
                  accessibilityLabel={t('courses.viewGridA11y')}
                >
                  <LayoutGrid
                    size={16}
                    color={viewMode === 'grid' ? THEME.colors.onPrimary : THEME.colors.ink}
                    strokeWidth={2.5}
                  />
                </Pressable>
              </View>
            )}
          </View>

          {/* Summary Stat Bar */}
          <View style={styles.summaryBar}>
            <View style={styles.summaryLeft}>
              <Layers size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.summaryText}>
                {t('courses.total', { count: viewData.totalCourses })}{' '}
                <Text style={styles.summaryDot}>•</Text> {t('courses.totalCredits', { count: viewData.totalCredits })}
              </Text>
            </View>
            {viewData.totalCourses > 0 && (
              <Pressable
                style={({ pressed }) => [
                  styles.addCourseButton,
                  pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => {
                  if (!activeSemester) {
                    showAlert({ title: t('courses.attention'), message: t('courses.noActiveSemester') });
                    return;
                  }
                  setIsAddModalOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={t('courses.addNewA11y')}
                accessibilityHint={t('courses.addNewHint')}
              >
                <Plus size={14} color={THEME.colors.onPrimary} strokeWidth={3} />
                <Text style={styles.addCourseButtonText}>{t('courses.addShort')}</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Kartu Peringatan Bentrok Mata Kuliah */}
        {viewData.conflictCount > 0 && (
          <Pressable
            style={({ pressed }) => [
              styles.alertContainer,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={() => {
              const targetWd = viewData.firstConflictWeekday;
              if (targetWd) {
                const today = localDateStr(Date.now());
                const diff = (targetWd - isoWeekday(today) + 7) % 7;
                const targetDate = localDateStr(Date.now() + diff * 86_400_000);
                router.push({ pathname: '/(tabs)/calendar', params: { date: targetDate } });
              } else {
                router.push('/(tabs)/calendar');
              }
            }}
            accessibilityRole="button"
          >
            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={styles.alertIconBox}>
                  <AlertTriangle size={18} color={THEME.colors.coralInk} strokeWidth={2.5} />
                </View>
                <View style={styles.alertTextGroup}>
                  <Text style={styles.alertTitle}>
                    {t('courses.conflictTitle', { count: viewData.conflictCount })}
                  </Text>
                  {!!viewData.conflictSummary && (
                    <Text style={styles.alertSubtitle} numberOfLines={1}>
                      {viewData.conflictSummary}
                    </Text>
                  )}
                </View>
              </View>
              <View style={styles.alertBadge}>
                <Text style={styles.alertBadgeText}>{t('courses.conflictBadge')}</Text>
              </View>
            </View>
          </Pressable>
        )}

        {/* Course Cards Vertical Feed or Grid */}
        <View style={displayedCourses.length > 0 && viewMode === 'grid' ? styles.courseGrid : styles.courseList}>
          {displayedCourses.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Layers size={24} color={THEME.colors.ink} strokeWidth={2.5} />
              </View>
              <Text style={styles.emptyTitle}>
                {t('courses.emptyTitle')}
              </Text>
              <Text style={styles.emptySubtitle}>
                {t('courses.emptySub')}
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.emptyAddButton,
                  pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => {
                  if (!activeSemester) {
                    showAlert({ title: t('courses.attention'), message: t('courses.noActiveSemester') });
                    return;
                  }
                  setIsAddModalOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={t('courses.addCourse')}
              >
                <Plus size={16} color={THEME.colors.onPrimary} strokeWidth={3} />
                <Text style={styles.emptyAddButtonText}>{t('courses.addCourse')}</Text>
              </Pressable>
            </View>
          ) : (
            displayedCourses.map((c) => renderCourseCard(c))
          )}
        </View>
      </ScrollView>

      {/* Sheet Modal Tambah Mata Kuliah Baru */}
      {isAddModalOpen && activeSemester && (
        <AddCourseSheet
          semester={activeSemester}
          sortOrder={(viewData.courses.length + 1) * 10}
          existingColorKeys={viewData.courses.map((c) => c.colorKey)}
          onClose={() => setIsAddModalOpen(false)}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}

      {/* Modal Pengaturan Alarm & Notifikasi */}

      {/* Modal Pemilih Semester */}
      <KawalSemesterModal
        visible={isSemesterModalOpen}
        selectedSemesterId={currentSemesterId}
        onSelectSemester={(newSemId) => {
          setSelectedSemesterId(newSemId);
          setRefreshKey((k) => k + 1);
        }}
        onClose={() => setIsSemesterModalOpen(false)}
      />

      {/* Modal Peringatan: Tidak Ada Mata Kuliah untuk Dihapus */}
      <KawalConfirmModal
        visible={isNoCourseModalOpen}
        title={t('courses.noDeleteTitle')}
        message={t('courses.noDeleteMsg')}
        variant="warning"
        confirmLabel={t('courses.plusAddCourse')}
        cancelLabel={t('courses.close')}
        onConfirm={() => {
          setIsNoCourseModalOpen(false);
          setIsAddModalOpen(true);
        }}
        onCancel={() => setIsNoCourseModalOpen(false)}
      />

      {/* Modal Konfirmasi Hapus Mata Kuliah */}
      <KawalConfirmModal
        visible={isDeleteConfirmOpen}
        title={t('courses.deleteTitle')}
        message={t('courses.deleteMsg', { count: selectedCourseIds.length })}
        variant="danger"
        confirmLabel={t('actions.delete')}
        cancelLabel={t('actions.cancel')}
        onConfirm={executeDeleteCourses}
        onCancel={() => setIsDeleteConfirmOpen(false)}
      />
      {alertElement}
    </SafeAreaView>
  );
}

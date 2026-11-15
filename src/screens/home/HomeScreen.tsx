import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  BackHandler,
  ToastAndroid,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Search,
  Settings,
  AlertTriangle,
  ChevronDown,
  MapPin,
  Calendar as CalendarIcon,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Card, PressableCard } from '../../components/ui/Card.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { searchAcademicEntities, SearchResultItem } from '../../data/repositories/searchRepo.ts';
import { styles } from './home.styles.ts';

export default function HomeScreen() {
  const router = useRouter();
  const lastBackPressRef = useRef<number>(0);

  // Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchAcademicEntities(searchQuery);
  }, [searchQuery]);

  // Penanganan double-tap back untuk keluar aplikasi di layar beranda Android
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPressRef.current = now;
        ToastAndroid.show('Tekan sekali lagi untuk keluar', ToastAndroid.SHORT);
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [])
  );

  const [tasksChecked, setTasksChecked] = useState<Record<string, boolean>>({
    'task-1': false,
    'task-2': false,
    'task-3': false,
  });

  const toggleTask = (id: string) => {
    setTasksChecked((prev) => {
      const nextChecked = !prev[id];
      toggleTaskDoneInDb(id, nextChecked);
      return { ...prev, [id]: nextChecked };
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Beranda */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerDate}>Senin, 16 November</Text>
            <View style={styles.headerSubRow}>
              <Badge label="Semester 5" variant="white" size="sm" />
              <Text style={styles.headerSubtitle}>Teknik Informatika · Semester 5</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              style={[
                styles.iconButton,
                isSearchOpen && { backgroundColor: THEME.colors.primary },
              ]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cari jadwal atau tugas"
              onPress={() => setIsSearchOpen((prev) => !prev)}
            >
              <Search size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <Pressable
              style={styles.iconButton}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Buka Pengaturan"
              onPress={() => router.push('/settings')}
            >
              <Settings size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        {/* Search Bar Section */}
        {isSearchOpen && (
          <View style={styles.searchContainer}>
            <Input
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari tugas, dosen, mata kuliah, atau ruangan..."
              leftIcon={<Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
              onClear={() => setSearchQuery('')}
              autoFocus
              accessibilityLabel="Kotak pencarian akademik"
            />

            {searchQuery.trim().length > 0 && (
              <View style={styles.searchResultsCard}>
                {searchResults.length === 0 ? (
                  <Text style={styles.emptySearchText}>
                    Tidak ditemukan hasil untuk "{searchQuery}"
                  </Text>
                ) : (
                  searchResults.map((item) => (
                    <Pressable
                      key={`${item.type}-${item.id}`}
                      style={styles.searchResultItem}
                      onPress={() => {
                        if (item.type === 'task') {
                          router.push('/(tabs)/tasks');
                        } else if (item.type === 'course') {
                          router.push({
                            pathname: '/course-detail',
                            params: { courseId: item.id },
                          });
                        } else if (item.type === 'event') {
                          router.push('/(tabs)/calendar');
                        }
                      }}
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
                            ? 'TUGAS'
                            : item.type === 'course'
                            ? 'MATKUL'
                            : 'JADWAL'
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
              </View>
            )}
          </View>
        )}

        {/* 2. Overdue Banner (Tugas Terlambat) */}
        <Card
          backgroundColor={THEME.colors.coral}
          style={styles.overdueCard}
        >
          <Pressable
            style={styles.overdueContent}
            accessibilityRole="button"
            accessibilityLabel="2 tugas terlambat, tekan untuk melihat rincian"
            onPress={() => router.push('/(tabs)/tasks')}
          >
            <View style={styles.overdueLeft}>
              <AlertTriangle size={20} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.overdueText}>2 tugas terlambat</Text>
            </View>
            <ChevronDown size={20} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </Card>

        {/* 3. Section: Hari ini */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Hari ini</Text>
            <Badge label="3 Kelas" variant="white" size="sm" />
          </View>

          <View style={styles.timelineList}>
            {/* Item 1: Sedang Berlangsung */}
            <View style={styles.timelineRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.timeStart}>07:30</Text>
                <Text style={styles.timeEnd}>09:10</Text>
              </View>
              <View style={styles.cardColumn}>
                <PressableCard style={styles.classCard}>
                  <View style={styles.chipsRow}>
                    <Badge label="Struktur Data" variant="periwinkle" size="sm" />
                    <Badge label="Sedang berlangsung" variant="yellow" size="sm" />
                  </View>
                  <Text style={styles.classTitle}>Struktur Data & Algoritma</Text>
                  <View style={styles.locationRow}>
                    <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                    <Text style={styles.locationText}>Gedung C 2.04</Text>
                  </View>
                </PressableCard>
              </View>
            </View>

            {/* Item 2: Akan Datang */}
            <View style={styles.timelineRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.timeStart}>10:00</Text>
                <Text style={styles.timeEnd}>11:40</Text>
              </View>
              <View style={styles.cardColumn}>
                <PressableCard style={styles.classCard}>
                  <View style={styles.chipsRow}>
                    <Badge label="Pemrograman Web" variant="lilac" size="sm" />
                  </View>
                  <Text style={styles.classTitle}>Pemrograman Berorientasi Objek</Text>
                  <View style={styles.locationRow}>
                    <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                    <Text style={styles.locationText}>Gedung C 2.01</Text>
                  </View>
                </PressableCard>
              </View>
            </View>

            {/* Item 3: Praktikum Lab */}
            <View style={styles.timelineRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.timeStart}>13:00</Text>
                <Text style={styles.timeEnd}>15:30</Text>
              </View>
              <View style={styles.cardColumn}>
                <PressableCard style={styles.classCard}>
                  <View style={styles.chipsRow}>
                    <Badge label="Jaringan Komputer" variant="sky" size="sm" />
                    <Badge label="Praktikum" variant="mint" size="sm" />
                  </View>
                  <Text style={styles.classTitle}>Praktikum Jaringan Komputer</Text>
                  <View style={styles.locationRow}>
                    <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                    <Text style={styles.locationText}>Lab Jaringan Lt. 2</Text>
                  </View>
                </PressableCard>
              </View>
            </View>
          </View>
        </View>

        {/* 4. Section: Tenggat Terdekat */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tenggat terdekat</Text>
            <Text style={styles.sectionSubtitle}>Diurutkan berdasarkan urgensi</Text>
          </View>

          <View style={styles.tasksList}>
            {/* Task 1 */}
            <PressableCard
              style={styles.taskCard}
              onPress={() => toggleTask('task-1')}
            >
              <View style={styles.taskRow}>
                <Checkbox
                  checked={tasksChecked['task-1'] ?? false}
                  onToggle={() => toggleTask('task-1')}
                />
                <View style={styles.taskDetails}>
                  <Text
                    style={[
                      styles.taskTitle,
                      tasksChecked['task-1'] && styles.taskTitleDone,
                    ]}
                  >
                    Tugas 3: Red-Black Tree Implementation
                  </Text>
                  <View style={styles.taskMetaRow}>
                    <Badge label="Struktur Data" variant="periwinkle" size="sm" />
                    <Badge label="Hari ini, 23:59" variant="coral" size="sm" />
                  </View>
                </View>
              </View>
            </PressableCard>

            {/* Task 2 */}
            <PressableCard
              style={styles.taskCard}
              onPress={() => toggleTask('task-2')}
            >
              <View style={styles.taskRow}>
                <Checkbox
                  checked={tasksChecked['task-2'] ?? false}
                  onToggle={() => toggleTask('task-2')}
                />
                <View style={styles.taskDetails}>
                  <Text
                    style={[
                      styles.taskTitle,
                      tasksChecked['task-2'] && styles.taskTitleDone,
                    ]}
                  >
                    Laporan Praktikum: Subnetting & CIDR
                  </Text>
                  <View style={styles.taskMetaRow}>
                    <Badge label="Jaringan Komputer" variant="sky" size="sm" />
                    <Text style={styles.taskDueText}>Besok, 23:59</Text>
                  </View>
                </View>
              </View>
            </PressableCard>

            {/* Task 3 */}
            <PressableCard
              style={styles.taskCard}
              onPress={() => toggleTask('task-3')}
            >
              <View style={styles.taskRow}>
                <Checkbox
                  checked={tasksChecked['task-3'] ?? false}
                  onToggle={() => toggleTask('task-3')}
                />
                <View style={styles.taskDetails}>
                  <Text
                    style={[
                      styles.taskTitle,
                      tasksChecked['task-3'] && styles.taskTitleDone,
                    ]}
                  >
                    Tugas Mandiri: Design Pattern Singleton
                  </Text>
                  <View style={styles.taskMetaRow}>
                    <Badge label="Pemrograman Web" variant="lilac" size="sm" />
                    <Text style={styles.taskDueText}>Kamis, 19 Nov</Text>
                  </View>
                </View>
              </View>
            </PressableCard>
          </View>
        </View>

        {/* 5. Section: Minggu ini (Ringkasan 7 Hari) */}
        <View style={styles.section}>
          <Card style={styles.weekCard}>
            <View style={styles.weekHeader}>
              <View style={styles.weekHeaderLeft}>
                <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.weekTitle}>Minggu ini</Text>
              </View>
              <Text style={styles.weekRange}>16 - 22 Nov 2026</Text>
            </View>

            <View style={styles.daysRow}>
              {[
                { day: 'Sen', num: '16', dots: 3, active: true },
                { day: 'Sel', num: '17', dots: 1, active: false },
                { day: 'Rab', num: '18', dots: 2, active: false },
                { day: 'Kam', num: '19', dots: 2, active: false },
                { day: 'Jum', num: '20', dots: 1, active: false },
                { day: 'Sab', num: '21', dots: 0, active: false },
                { day: 'Min', num: '22', dots: 0, active: false },
              ].map((item, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dayCol,
                    item.active && styles.dayColActive,
                  ]}
                >
                  <Text style={styles.dayLabel}>{item.day}</Text>
                  <Text style={styles.dayNum}>{item.num}</Text>
                  <View style={styles.dotsContainer}>
                    {Array.from({ length: item.dots }).map((_, dIdx) => (
                      <View key={dIdx} style={styles.dot} />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

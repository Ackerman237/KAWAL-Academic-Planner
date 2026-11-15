import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Search,
  Settings,
  AlertTriangle,
  ChevronDown,
  MapPin,
  Calendar as CalendarIcon,
} from 'lucide-react-native';
import { THEME } from '../../src/theme/tokens.ts';
import { Card, PressableCard } from '../../src/components/ui/Card.tsx';
import { Badge } from '../../src/components/ui/Badge.tsx';
import { Checkbox } from '../../src/components/ui/Checkbox.tsx';

export default function HomeScreen() {
  const [tasksChecked, setTasksChecked] = useState<Record<string, boolean>>({
    'task-1': false,
    'task-2': false,
    'task-3': false,
  });

  const toggleTask = (id: string) => {
    setTasksChecked((prev) => ({ ...prev, [id]: !prev[id] }));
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
              style={styles.iconButton}
              accessibilityLabel="Cari jadwal atau tugas"
            >
              <Search size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <Pressable
              style={styles.iconButton}
              accessibilityLabel="Pengaturan"
            >
              <Settings size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        {/* 2. Overdue Banner (Tugas Terlambat) */}
        <Card
          backgroundColor={THEME.colors.coral}
          style={styles.overdueCard}
        >
          <View style={styles.overdueContent}>
            <View style={styles.overdueLeft}>
              <AlertTriangle size={20} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.overdueText}>2 tugas terlambat</Text>
            </View>
            <ChevronDown size={20} color={THEME.colors.ink} strokeWidth={2.5} />
          </View>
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
                    <MapPin size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.locationText}>IF2101 · Gedung C 2.04</Text>
                  </View>
                </PressableCard>
              </View>
            </View>

            {/* Item 2 */}
            <View style={styles.timelineRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.timeStart}>10:00</Text>
                <Text style={styles.timeEnd}>11:40</Text>
              </View>
              <View style={styles.cardColumn}>
                <PressableCard style={styles.classCard}>
                  <View style={styles.chipsRow}>
                    <Badge label="Basis Data" variant="peach" size="sm" />
                  </View>
                  <Text style={styles.classTitle}>Sistem Basis Data</Text>
                  <View style={styles.locationRow}>
                    <MapPin size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.locationText}>IF2102 · Lab Komputer 3</Text>
                  </View>
                </PressableCard>
              </View>
            </View>

            {/* Item 3 */}
            <View style={styles.timelineRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.timeStart}>13:00</Text>
                <Text style={styles.timeEnd}>15:30</Text>
              </View>
              <View style={styles.cardColumn}>
                <PressableCard style={styles.classCard}>
                  <View style={styles.chipsRow}>
                    <Badge label="Praktikum" variant="sky" size="sm" />
                  </View>
                  <Text style={styles.classTitle}>Praktikum Pemrograman Web</Text>
                  <View style={styles.locationRow}>
                    <MapPin size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.locationText}>IF2103 · Lab Rekayasa Perangkat Lunak</Text>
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
            <Text style={styles.sectionSubtitle}>Berdasarkan urgensi</Text>
          </View>

          <View style={styles.tasksList}>
            {/* Task 1 */}
            <PressableCard
              style={styles.taskCard}
              onPress={() => toggleTask('task-1')}
            >
              <View style={styles.taskRow}>
                <Checkbox
                  checked={Boolean(tasksChecked['task-1'])}
                  onToggle={() => toggleTask('task-1')}
                />
                <View style={styles.taskDetails}>
                  <Text
                    style={[
                      styles.taskTitle,
                      tasksChecked['task-1'] && styles.taskTitleDone,
                    ]}
                  >
                    Laporan Praktikum Modul 4
                  </Text>
                  <View style={styles.taskMetaRow}>
                    <Badge label="Praktikum" variant="sky" size="sm" />
                    <Badge label="Besok, 23:59" variant="coral" size="sm" />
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
                  checked={Boolean(tasksChecked['task-2'])}
                  onToggle={() => toggleTask('task-2')}
                />
                <View style={styles.taskDetails}>
                  <Text
                    style={[
                      styles.taskTitle,
                      tasksChecked['task-2'] && styles.taskTitleDone,
                    ]}
                  >
                    Tugas Besar Basis Data: ERD
                  </Text>
                  <View style={styles.taskMetaRow}>
                    <Badge label="Basis Data" variant="peach" size="sm" />
                    <Text style={styles.taskDueText}>3 hari lagi</Text>
                  </View>
                </View>
              </View>
            </PressableCard>
          </View>
        </View>

        {/* 5. Section: Minggu ini (7-Day Calendar Strip) */}
        <View style={styles.section}>
          <Card style={styles.weekCard}>
            <View style={styles.weekHeader}>
              <View style={styles.weekHeaderLeft}>
                <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.weekTitle}>Minggu ini</Text>
              </View>
              <Text style={styles.weekRange}>16 - 22 Nov</Text>
            </View>

            <View style={styles.daysRow}>
              {[
                { day: 'Sen', num: '16', active: true, dots: 3 },
                { day: 'Sel', num: '17', active: false, dots: 1 },
                { day: 'Rab', num: '18', active: false, dots: 2 },
                { day: 'Kam', num: '19', active: false, dots: 2 },
                { day: 'Jum', num: '20', active: false, dots: 1 },
                { day: 'Sab', num: '21', active: false, dots: 0 },
                { day: 'Min', num: '22', active: false, dots: 0 },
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.paper,
  },
  scrollContent: {
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: THEME.spacing.md,
    paddingBottom: THEME.spacing.bottomNavClearance,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: THEME.spacing.lg,
  },
  headerLeft: {
    flex: 1,
  },
  headerDate: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.displayLg.fontSize,
    lineHeight: THEME.typography.sizes.displayLg.lineHeight,
    fontWeight: '700',
    color: THEME.colors.ink,
    letterSpacing: -0.5,
  },
  headerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: THEME.spacing.xs,
    gap: THEME.spacing.sm,
  },
  headerSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodyMd.fontSize,
    color: THEME.colors.ink,
    opacity: 0.8,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: THEME.shapes.radius.card,
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 3,
    marginBottom: 3,
    // Native mechanical offset shadow
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  overdueCard: {
    paddingVertical: THEME.spacing.md,
    paddingHorizontal: THEME.spacing.md,
    marginBottom: THEME.spacing.xl,
  },
  overdueContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overdueLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  overdueText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  section: {
    marginBottom: THEME.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.md,
  },
  sectionTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.headlineMd.fontSize,
    lineHeight: THEME.typography.sizes.headlineMd.lineHeight,
    fontWeight: '700',
    color: THEME.colors.ink,
    letterSpacing: -0.25,
  },
  sectionSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.7,
  },
  timelineList: {
    gap: THEME.spacing.md,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timeColumn: {
    width: 54,
    paddingTop: 4,
  },
  timeStart: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleMd.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  timeEnd: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    fontWeight: '600',
    color: THEME.colors.ink,
    opacity: 0.7,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  cardColumn: {
    flex: 1,
  },
  classCard: {
    padding: THEME.spacing.md,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.xs,
    marginBottom: THEME.spacing.xs,
  },
  classTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleSm.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: THEME.spacing.xs,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.xs,
  },
  locationText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.8,
  },
  tasksList: {
    gap: THEME.spacing.sm,
  },
  taskCard: {
    padding: THEME.spacing.md,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: THEME.spacing.md,
  },
  taskDetails: {
    flex: 1,
  },
  taskTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleSm.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: THEME.spacing.xs,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    opacity: 0.5,
  },
  taskMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  taskDueText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.7,
  },
  weekCard: {
    padding: THEME.spacing.md,
  },
  weekHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.md,
  },
  weekHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  weekTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleSm.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  weekRange: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.7,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCol: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: THEME.shapes.radius.input,
  },
  dayColActive: {
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
  },
  dayLabel: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.ink,
    marginBottom: 2,
  },
  dayNum: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 4,
    height: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: THEME.colors.ink,
  },
});

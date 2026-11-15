import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  BackHandler,
  Platform,
  Animated,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import {
  X,
  CheckSquare,
  Calendar,
  FlaskConical,
  User,
  ChevronRight,
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  Bell,
  AlarmClock,
  Save,
  ChevronDown,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import type { Task, TaskPriority } from '../../domain/types.ts';
import { MOCK_COURSES } from '../../data/mockData.ts';
import { insertTaskToDb } from '../../data/repositories/tasksRepo.ts';
import { isTaskFormDirty } from '../../domain/validation.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { styles } from './add.styles.ts';

type ScreenMode = 'SHEET' | 'FORM_TASK';

export default function AddActionSheetScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [mode, setMode] = useState<ScreenMode>('SHEET');
  const [isSaved, setIsSaved] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [selectedCourseIndex, setSelectedCourseIndex] = useState(0);
  const [allDay, setAllDay] = useState(false);
  const [priority, setPriority] = useState<TaskPriority>(1); // Sedang
  const [notes, setNotes] = useState('');
  const [reminderType, setReminderType] = useState<'notif' | 'alarm'>('notif');
  const [reminderTiming, setReminderTiming] = useState<'1hari' | '3jam' | '30menit'>('3jam');

  const selectedCourse = MOCK_COURSES[selectedCourseIndex] ?? MOCK_COURSES[0]!;

  const { capabilities } = useDeviceTier();

  // Animasi transisi bottom sheet yang beradaptasi dengan device tier
  const slideAnim = useRef(new Animated.Value(320)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (mode === 'SHEET') {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: capabilities.sheetDuration.in,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: capabilities.sheetDuration.in,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [mode, capabilities.sheetDuration.in]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 320,
        duration: capabilities.sheetDuration.out,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: capabilities.sheetDuration.out,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.replace('/(tabs)');
    });
  };

  const isDirty = !isSaved && mode === 'FORM_TASK' && isTaskFormDirty({
    title,
    notes,
    selectedCourseIndex,
    priority,
    allDay,
  });

  // Pencegahan navigasi rute keluar jika form dirty
  usePreventRemove(isDirty, ({ data }) => {
    Alert.alert(
      'Batalkan perubahan tugas ini?',
      'Data yang kamu isi belum disimpan.',
      [
        { text: 'Lanjut mengisi', style: 'cancel' },
        {
          text: 'Batalkan',
          style: 'destructive',
          onPress: () => {
            navigation.dispatch(data.action);
          },
        },
      ]
    );
  });

  // Back button handler untuk in-screen sheet (mode 'SHEET')
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      if (mode !== 'SHEET') return;

      const onBackPress = () => {
        handleClose();
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [mode])
  );

  // Back button handler saat di dalam form tugas (mode 'FORM_TASK')
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      if (mode !== 'FORM_TASK') return;

      const onBackPress = () => {
        if (isDirty) {
          Alert.alert(
            'Batalkan perubahan tugas ini?',
            'Data yang kamu isi belum disimpan.',
            [
              { text: 'Lanjut mengisi', style: 'cancel' },
              {
                text: 'Batalkan',
                style: 'destructive',
                onPress: () => {
                  handleReset();
                  setMode('SHEET');
                },
              },
            ]
          );
        } else {
          setMode('SHEET');
        }
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [mode, isDirty])
  );

  const handleReset = () => {
    setTitle('');
    setAllDay(false);
    setPriority(1);
    setNotes('');
  };

  const handleSaveTask = () => {
    if (!title.trim()) {
      Alert.alert('Perhatian', 'Judul tugas wajib diisi!');
      return;
    }

    const newTask: Task = {
      id: `task-${Date.now()}`,
      semesterId: selectedCourse.semesterId,
      courseId: selectedCourse.id,
      title: title.trim(),
      notes: notes.trim() || undefined,
      type: 'ASSIGNMENT',
      dueAt: Date.now() + 86400000 * 2,
      dueHasTime: !allDay,
      priority,
      status: 'TODO',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    insertTaskToDb(newTask);
    setIsSaved(true);

    Alert.alert(
      'Sukses',
      `Tugas "${title.trim()}" untuk ${selectedCourse.name} berhasil disimpan!`,
      [{ text: 'OK', onPress: () => router.replace('/(tabs)/tasks') }]
    );
  };

  // 1. Tampilan Action Sheet (Pilihan Jenis Agenda)
  if (mode === 'SHEET') {
    return (
      <View style={styles.safeArea}>
        {/* Dim Overlay Backdrop dengan Transisi Opacity */}
        <Animated.View style={[styles.backdropDim, { opacity: fadeAnim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleClose}
            accessibilityLabel="Tutup menu"
          />
        </Animated.View>

        {/* Action Sheet Card dengan Transisi Slide-in 200ms */}
        <Animated.View
          style={[
            styles.sheetContainer,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandleContainer}>
            <View style={styles.dragHandle} />
          </View>

          {/* Sheet Header */}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Tambah baru</Text>
              <Text style={styles.sheetSubtitle}>
                Pilih jenis agenda yang ingin ditambahkan
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={handleClose}
              accessibilityLabel="Tutup"
            >
              <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* 4 Action Rows dengan Efek Taktil translate-2px */}
          <View style={styles.actionList}>
            {/* Row 1: Tugas baru (Primary Yellow Card) */}
            <Pressable
              style={({ pressed }) => [
                styles.actionRow,
                styles.actionRowPrimary,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => setMode('FORM_TASK')}
              accessibilityLabel="Tambah tugas baru"
            >
              <View style={styles.actionLeft}>
                <View style={styles.iconBox}>
                  <CheckSquare size={20} color={THEME.colors.ink} strokeWidth={2} />
                </View>
                <View style={styles.actionTextGroup}>
                  <Text style={styles.actionTitle}>Tugas baru</Text>
                  <Text style={styles.actionSubtitle}>Tugas, laporan, kuis, atau PR</Text>
                </View>
              </View>
              <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>

            {/* Row 2: Jadwal kuliah */}
            <Pressable
              style={({ pressed }) => [
                styles.actionRow,
                styles.actionRowDefault,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => {
                Alert.alert('Info', 'Formulir Jadwal Kuliah berulang dapat diatur melalui menu Kalender.');
              }}
              accessibilityLabel="Tambah jadwal kuliah"
            >
              <View style={styles.actionLeft}>
                <View style={styles.iconBox}>
                  <Calendar size={20} color={THEME.colors.ink} strokeWidth={2} />
                </View>
                <View style={styles.actionTextGroup}>
                  <Text style={styles.actionTitle}>Jadwal kuliah</Text>
                  <Text style={styles.actionSubtitle}>Berulang tiap minggu</Text>
                </View>
              </View>
              <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>

            {/* Row 3: Ujian / Praktikum */}
            <Pressable
              style={({ pressed }) => [
                styles.actionRow,
                styles.actionRowDefault,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => {
                Alert.alert('Info', 'Fitur agenda ujian/praktikum khusus.');
              }}
              accessibilityLabel="Tambah agenda ujian atau praktikum"
            >
              <View style={styles.actionLeft}>
                <View style={styles.iconBox}>
                  <FlaskConical size={20} color={THEME.colors.ink} strokeWidth={2} />
                </View>
                <View style={styles.actionTextGroup}>
                  <Text style={styles.actionTitle}>Ujian / Praktikum</Text>
                  <Text style={styles.actionSubtitle}>Agenda sekali saja atau jadwal khusus</Text>
                </View>
              </View>
              <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>

            {/* Row 4: Aktivitas pribadi */}
            <Pressable
              style={({ pressed }) => [
                styles.actionRow,
                styles.actionRowDefault,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => {
                Alert.alert('Info', 'Fitur agenda belajar mandiri / organisasi.');
              }}
              accessibilityLabel="Tambah aktivitas pribadi"
            >
              <View style={styles.actionLeft}>
                <View style={styles.iconBox}>
                  <User size={20} color={THEME.colors.ink} strokeWidth={2} />
                </View>
                <View style={styles.actionTextGroup}>
                  <Text style={styles.actionTitle}>Aktivitas pribadi</Text>
                  <Text style={styles.actionSubtitle}>Belajar mandiri, rapat, atau organisasi</Text>
                </View>
              </View>
              <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </Animated.View>
      </View>
    );
  }

  // 2. Tampilan Form Tugas Baru
  return (
    <SafeAreaView style={styles.formContainer}>
      {/* Form Sub-Header Bar */}
      <View style={styles.formHeader}>
        <View style={styles.formHeaderLeft}>
          <Pressable
            style={styles.backButton}
            onPress={() => {
              if (isDirty) {
                Alert.alert(
                  'Batalkan perubahan tugas ini?',
                  'Data yang kamu isi belum disimpan.',
                  [
                    { text: 'Lanjut mengisi', style: 'cancel' },
                    {
                      text: 'Batalkan',
                      style: 'destructive',
                      onPress: () => {
                        handleReset();
                        setMode('SHEET');
                      },
                    },
                  ]
                );
              } else {
                setMode('SHEET');
              }
            }}
            accessibilityLabel="Kembali ke pilihan"
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>Tugas baru</Text>
        </View>
        <Pressable
          style={styles.resetButton}
          onPress={handleReset}
          accessibilityLabel="Reset form"
        >
          <Text style={styles.resetButtonText}>Reset</Text>
        </Pressable>
      </View>

      {/* Main Neo-Brutalist Form Scroll */}
      <ScrollView
        contentContainerStyle={styles.formScroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Field 1: Judul Tugas */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Judul Tugas <Text style={styles.requiredStar}>*</Text>
          </Text>
          <TextInput
            style={styles.textInput}
            placeholder="Contoh: Laporan Praktikum Modul 5"
            placeholderTextColor="#888"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Field 2: Mata Kuliah */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Mata Kuliah <Text style={styles.requiredStar}>*</Text>
          </Text>
          <Pressable
            style={styles.courseSelector}
            onPress={() => {
              setSelectedCourseIndex((prev) => (prev + 1) % MOCK_COURSES.length);
            }}
          >
            <View style={styles.courseSelectorLeft}>
              <View
                style={[
                  styles.courseDot,
                  {
                    backgroundColor:
                      THEME.colors.course[
                        (selectedCourse.colorKey as keyof typeof THEME.colors.course) ??
                          'periwinkle'
                      ] ?? THEME.colors.periwinkle,
                  },
                ]}
              />
              <Text numberOfLines={1} style={styles.courseSelectorText}>
                {selectedCourse.name} ({selectedCourse.code})
              </Text>
            </View>
            <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>

        {/* Field 3: Tenggat Waktu */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Tenggat Waktu <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.dateTimeRow}>
            {/* Date Button */}
            <Pressable style={styles.pickerButton}>
              <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2} />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>Tanggal</Text>
                <Text numberOfLines={1} style={styles.pickerValueText}>
                  Kam, 19 Nov 2026
                </Text>
              </View>
            </Pressable>

            {/* Time Button */}
            <Pressable
              style={[
                styles.pickerButton,
                allDay && styles.pickerDisabled,
              ]}
              disabled={allDay}
            >
              <Clock size={18} color={THEME.colors.ink} strokeWidth={2} />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>Jam</Text>
                <Text numberOfLines={1} style={styles.pickerValueText}>
                  {allDay ? 'Sepanjang hari' : '23:59 WIB'}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* All-Day Checkbox */}
          <Pressable
            style={styles.allDayRow}
            onPress={() => setAllDay((prev) => !prev)}
          >
            <Checkbox checked={allDay} onToggle={() => setAllDay((prev) => !prev)} />
            <Text style={styles.allDayText}>Tanpa jam (sepanjang hari)</Text>
          </Pressable>
        </View>

        {/* Field 4: Prioritas */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Prioritas</Text>
          <View style={styles.priorityGrid}>
            <Pressable
              style={[
                styles.priorityBtn,
                priority === 0 && styles.priorityBtnActiveRendah,
              ]}
              onPress={() => setPriority(0)}
            >
              <View
                style={[
                  styles.priorityDot,
                  { backgroundColor: priority === 0 ? THEME.colors.ink : '#CCC' },
                ]}
              />
              <Text
                style={[
                  styles.priorityBtnText,
                  priority === 0 && styles.priorityBtnTextActive,
                ]}
              >
                Rendah
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.priorityBtn,
                priority === 1 && styles.priorityBtnActiveSedang,
              ]}
              onPress={() => setPriority(1)}
            >
              <View
                style={[
                  styles.priorityDot,
                  { backgroundColor: priority === 1 ? THEME.colors.ink : '#CCC' },
                ]}
              />
              <Text
                style={[
                  styles.priorityBtnText,
                  priority === 1 && styles.priorityBtnTextActive,
                ]}
              >
                Sedang
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.priorityBtn,
                priority === 2 && styles.priorityBtnActiveTinggi,
              ]}
              onPress={() => setPriority(2)}
            >
              <View
                style={[
                  styles.priorityDot,
                  { backgroundColor: priority === 2 ? THEME.colors.ink : '#CCC' },
                ]}
              />
              <Text
                style={[
                  styles.priorityBtnText,
                  priority === 2 && styles.priorityBtnTextActive,
                ]}
              >
                Tinggi
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Field 5: Catatan Tambahan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Catatan Tambahan</Text>
          <TextInput
            style={styles.textAreaInput}
            placeholder="Tulis detail tugas, format pengumpulan (PDF/ZIP), tautan GitHub..."
            placeholderTextColor="#888"
            multiline
            numberOfLines={3}
            value={notes}
            onChangeText={setNotes}
          />
        </View>

        {/* Section: Pengingat */}
        <View style={styles.reminderBox}>
          <View style={styles.reminderHeader}>
            <View style={styles.reminderTitleRow}>
              <Bell size={16} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.reminderTitle}>Pengingat</Text>
            </View>

            <View style={styles.typeToggleSegment}>
              <Pressable
                style={[
                  styles.typeToggleBtn,
                  reminderType === 'notif' && styles.typeToggleBtnActive,
                ]}
                onPress={() => setReminderType('notif')}
              >
                <Text style={styles.typeToggleText}>Notif</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.typeToggleBtn,
                  reminderType === 'alarm' && styles.typeToggleBtnActive,
                ]}
                onPress={() => setReminderType('alarm')}
              >
                <Text style={styles.typeToggleText}>Alarm</Text>
              </Pressable>
            </View>
          </View>

          {/* Timing Option Chips */}
          <View style={styles.chipsRow}>
            <Pressable
              style={[
                styles.timingChip,
                reminderTiming === '1hari' && styles.timingChipActive,
              ]}
              onPress={() => setReminderTiming('1hari')}
            >
              <Text
                style={[
                  styles.timingChipText,
                  reminderTiming === '1hari' && styles.timingChipTextActive,
                ]}
              >
                1 hari sebelum
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.timingChip,
                reminderTiming === '3jam' && styles.timingChipActive,
              ]}
              onPress={() => setReminderTiming('3jam')}
            >
              <Text
                style={[
                  styles.timingChipText,
                  reminderTiming === '3jam' && styles.timingChipTextActive,
                ]}
              >
                3 jam sebelum
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.timingChip,
                reminderTiming === '30menit' && styles.timingChipActive,
              ]}
              onPress={() => setReminderTiming('30menit')}
            >
              <Text
                style={[
                  styles.timingChipText,
                  reminderTiming === '30menit' && styles.timingChipTextActive,
                ]}
              >
                30 menit sebelum
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Save Button */}
        <Pressable
          style={styles.saveButton}
          onPress={handleSaveTask}
          accessibilityLabel="Simpan Tugas"
        >
          <Save size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.saveButtonText}>Simpan Tugas</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

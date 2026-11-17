import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  BackHandler,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { ArrowLeft, Save, ChevronDown } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import type { Course, Event, Reminder } from '../../../domain/types.ts';
import {
  insertEventToDb,
  parseTimeToMinutes,
} from '../../../data/repositories/calendarRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { styles } from '../add.styles.ts';

interface ExamFormViewProps {
  availableCourses: Course[];
  onBack: () => void;
  onSaved: () => void;
}

export function ExamFormView({
  availableCourses,
  onBack,
  onSaved,
}: ExamFormViewProps) {
  // Form State
  const [examCourseIndex, setExamCourseIndex] = useState(0);
  const [examTitle, setExamTitle] = useState('Ujian Tengah Semester');
  const [examDate, setExamDate] = useState('2026-11-25');
  const [examStartTime, setExamStartTime] = useState('08:00');
  const [examEndTime, setExamEndTime] = useState('10:00');
  const [examRoom, setExamRoom] = useState('Gedung B 1.01');

  const activeCourse = availableCourses[examCourseIndex] ?? availableCourses[0];

  // Back button handler untuk Android
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const onBackPress = () => {
        onBack();
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [onBack])
  );

  const handleReset = () => {
    setExamTitle('Ujian Tengah Semester');
    setExamDate('2026-11-25');
    setExamStartTime('08:00');
    setExamEndTime('10:00');
    setExamRoom('Gedung B 1.01');
  };

  const handleSaveExam = () => {
    const sMin = parseTimeToMinutes(examStartTime);
    const eMin = parseTimeToMinutes(examEndTime);

    if (!examTitle.trim()) {
      Alert.alert('Perhatian', 'Nama agenda ujian wajib diisi!');
      return;
    }
    if (eMin <= sMin) {
      Alert.alert('Perhatian', 'Jam selesai harus lebih akhir dari jam mulai!');
      return;
    }

    const newEvent: Event = {
      id: `ev-exam-${Date.now()}`,
      semesterId: activeCourse?.semesterId ?? 'sem-5',
      courseId: activeCourse?.id,
      kind: 'EXAM',
      title: examTitle.trim(),
      room: examRoom.trim() || undefined,
      repeat: 'NONE',
      intervalWeeks: 1,
      date: examDate.trim(),
      startMin: sMin,
      endMin: eMin,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      insertEventToDb(newEvent);
    } catch (err: any) {
      Alert.alert('Gagal Menyimpan', err?.message || 'Tidak dapat menyimpan agenda ujian.');
      return;
    }

    // Pengingat ujian (ALARM channel, 1 jam sebelum ujian)
    const examReminder: Reminder = {
      id: `rem-${newEvent.id}`,
      targetType: 'EVENT',
      eventId: newEvent.id,
      title: newEvent.title,
      channel: 'ALARM',
      offsetMin: 60,
      isEnabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    insertReminderToDb(examReminder);
    reconcileAlarmQueue();

    Alert.alert(
      'Sukses',
      `Agenda ujian "${newEvent.title}" berhasil disimpan!`,
      [{ text: 'OK', onPress: onSaved }]
    );
  };

  return (
    <SafeAreaView style={styles.formContainer}>
      {/* Form Sub-Header Bar */}
      <View style={styles.formHeader}>
        <View style={styles.formHeaderLeft}>
          <Pressable
            style={styles.backButton}
            onPress={onBack}
            accessibilityLabel="Kembali ke pilihan"
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>Ujian / Praktikum</Text>
        </View>
        <Pressable
          style={styles.resetButton}
          onPress={handleReset}
          accessibilityLabel="Reset form"
        >
          <Text style={styles.resetButtonText}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.formScroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Field 1: Mata Kuliah */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Mata Kuliah <Text style={styles.requiredStar}>*</Text>
          </Text>
          <Pressable
            style={styles.courseSelector}
            onPress={() => {
              if (availableCourses.length === 0) return;
              setExamCourseIndex((prev) => (prev + 1) % availableCourses.length);
            }}
          >
            <View style={styles.courseSelectorLeft}>
              <View
                style={[
                  styles.courseDot,
                  {
                    backgroundColor:
                      THEME.colors.course[
                        (activeCourse?.colorKey as keyof typeof THEME.colors.course) ??
                          'periwinkle'
                      ] ?? THEME.colors.primary,
                  },
                ]}
              />
              <Text style={styles.courseSelectorText} numberOfLines={1}>
                {activeCourse?.code} - {activeCourse?.name}
              </Text>
            </View>
            <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>

        {/* Field 2: Nama Agenda Ujian */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Nama Agenda Ujian / Praktikum <Text style={styles.requiredStar}>*</Text>
          </Text>
          <TextInput
            style={styles.textInput}
            placeholder="Contoh: UTS Rekayasa Perangkat Lunak"
            placeholderTextColor={THEME.colors.mutedFaint}
            value={examTitle}
            onChangeText={setExamTitle}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Field 3: Tanggal Ujian */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Tanggal Ujian (YYYY-MM-DD) <Text style={styles.requiredStar}>*</Text>
          </Text>
          <TextInput
            style={styles.textInput}
            placeholder="2026-11-25"
            placeholderTextColor={THEME.colors.mutedFaint}
            value={examDate}
            onChangeText={setExamDate}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Field 4: Waktu Mulai & Waktu Selesai */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Waktu Pelaksanaan <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.timeInputsRow}>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>Mulai (HH:mm)</Text>
              <TextInput
                style={styles.timeInput}
                value={examStartTime}
                onChangeText={setExamStartTime}
                placeholder="08:00"
                placeholderTextColor={THEME.colors.mutedFaint}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
              />
            </View>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>Selesai (HH:mm)</Text>
              <TextInput
                style={styles.timeInput}
                value={examEndTime}
                onChangeText={setExamEndTime}
                placeholder="10:00"
                placeholderTextColor={THEME.colors.mutedFaint}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
              />
            </View>
          </View>
        </View>

        {/* Field 5: Ruangan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Ruang / Lokasi Ujian</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Contoh: Ruang Ujian 2.04"
            placeholderTextColor={THEME.colors.mutedFaint}
            value={examRoom}
            onChangeText={setExamRoom}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Save Button */}
        <Pressable
          style={styles.saveButton}
          onPress={handleSaveExam}
          accessibilityLabel="Simpan Agenda Ujian"
        >
          <Save size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.saveButtonText}>Simpan Agenda Ujian</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

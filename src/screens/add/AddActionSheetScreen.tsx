import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  Platform,
  Animated,
  BackHandler,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { AddActionMenu } from './components/AddActionMenu.tsx';
import { TaskFormView } from './components/TaskFormView.tsx';
import { ScheduleFormView } from './components/ScheduleFormView.tsx';
import { ExamFormView } from './components/ExamFormView.tsx';

type ScreenMode = 'SHEET' | 'FORM_TASK' | 'FORM_SCHEDULE' | 'FORM_EXAM';

export default function AddActionSheetScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<ScreenMode>('SHEET');

  const availableCourses = useMemo(() => getCoursesFromDb(), []);
  const { capabilities } = useDeviceTier();

  // Animasi transisi Action Sheet menu awal
  const slideAnim = useRef(new Animated.Value(400)).current;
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
        toValue: 400,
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

  // Back button handler saat di mode 'SHEET'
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

  // 1. Tampilan Form Tugas Baru
  if (mode === 'FORM_TASK') {
    return (
      <TaskFormView
        availableCourses={availableCourses}
        onBack={() => setMode('SHEET')}
        onSaved={() => router.replace('/(tabs)/tasks')}
      />
    );
  }

  // 2. Tampilan Form Jadwal Kuliah
  if (mode === 'FORM_SCHEDULE') {
    return (
      <ScheduleFormView
        availableCourses={availableCourses}
        onBack={() => setMode('SHEET')}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  // 3. Tampilan Form Ujian / Praktikum
  if (mode === 'FORM_EXAM') {
    return (
      <ExamFormView
        availableCourses={availableCourses}
        onBack={() => setMode('SHEET')}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  // 4. Tampilan Action Sheet Menu Utama
  return (
    <AddActionMenu
      slideAnim={slideAnim}
      fadeAnim={fadeAnim}
      onSelectTask={() => setMode('FORM_TASK')}
      onSelectSchedule={() => setMode('FORM_SCHEDULE')}
      onSelectExam={() => setMode('FORM_EXAM')}
      onClose={handleClose}
    />
  );
}

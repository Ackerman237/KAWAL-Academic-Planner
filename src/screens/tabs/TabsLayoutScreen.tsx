import React, { useState, useRef, useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import {
  View,
  Text,
  Pressable,
  Animated,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  Home,
  Calendar as CalendarIcon,
  CheckSquare,
  BookOpen,
  Plus,
  FlaskConical,
  ChevronRight,
  X,
  User,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { styles } from './tabs.styles.ts';

/**
 * Tombol Tengah FAB Bulat (+) dengan Animasi Spring Rotate 0 -> 45 Derajat (+ menjadi x)
 */
function FabCenterButton({
  isOpen,
  onPress,
}: {
  isOpen: boolean;
  onPress: () => void;
}) {
  const [isPressed, setIsPressed] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(rotateAnim, {
      toValue: isOpen ? 1 : 0,
      friction: 7,
      tension: 65,
      useNativeDriver: true,
    }).start();
  }, [isOpen, rotateAnim]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  return (
    <View style={styles.fabContainer}>
      <View
        style={[
          styles.fabShadow,
          isPressed && { transform: [{ scale: 0.9 }] },
        ]}
      />
      <Pressable
        onPress={onPress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        style={[
          styles.fabButton,
          isPressed && { transform: [{ scale: 0.9 }] },
          isOpen && { backgroundColor: THEME.colors.coral },
        ]}
        accessibilityRole="button"
        accessibilityLabel={isOpen ? 'Tutup menu aksi' : 'Buka menu tambah baru'}
      >
        <Animated.View style={{ transform: [{ rotate: spin }] }}>
          <Plus size={28} color={THEME.colors.ink} strokeWidth={3} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

export default function TabsLayoutScreen() {
  const router = useRouter();
  const [isPopoverOpen, setIsPopoverOpen] = useState<boolean>(false);

  // Animasi transisi Popover Card (Scale & Fade & Slide)
  const popoverAnim = useRef(new Animated.Value(0)).current;

  const togglePopover = () => {
    if (isPopoverOpen) {
      closePopover();
    } else {
      setIsPopoverOpen(true);
      Animated.spring(popoverAnim, {
        toValue: 1,
        friction: 8,
        tension: 75,
        useNativeDriver: true,
      }).start();
    }
  };

  const closePopover = () => {
    Animated.timing(popoverAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setIsPopoverOpen(false);
    });
  };

  const handleSelectAction = (action: 'task' | 'schedule' | 'exam' | 'personal') => {
    closePopover();
    // Navigasi ke form tambah
    router.push('/(tabs)/add');
  };

  const popoverScale = popoverAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1],
  });

  const popoverTranslateY = popoverAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        backBehavior="firstRoute"
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: true,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: THEME.colors.ink,
          tabBarInactiveTintColor: THEME.colors.ink,
          tabBarLabelStyle: styles.tabLabel,
          tabBarButton: (props: any) => (
            <Pressable
              {...props}
              style={({ pressed }) => [
                props.style,
                pressed && { transform: [{ scale: 0.95 }] },
              ]}
            />
          ),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Beranda',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Home size={20} color={color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: 'Kalender',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <CalendarIcon size={20} color={color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: '',
            tabBarButton: (props: any) => (
              <View style={[props?.style, styles.fabTabWrapper]}>
                <FabCenterButton
                  isOpen={isPopoverOpen}
                  onPress={togglePopover}
                />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="tasks"
          options={{
            title: 'Tugas',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <CheckSquare size={20} color={color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="courses"
          options={{
            title: 'Mata Kuliah',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <BookOpen size={20} color={color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
      </Tabs>

      {/* Popover Action Menu Mengambang di atas Tombol + */}
      {isPopoverOpen && (
        <>
          {/* Dim Backdrop Transparan: Berhenti tepat di atas Tab Bar agar tombol merah tetap bebas disentuh! */}
          <TouchableWithoutFeedback onPress={closePopover}>
            <Animated.View
              style={[
                styles.popoverOverlay,
                { opacity: popoverAnim },
              ]}
            />
          </TouchableWithoutFeedback>

          {/* Floating Popover Card dengan Beak Arrow (-----v-----) */}
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.popoverContainer,
              {
                opacity: popoverAnim,
                transform: [
                  { scale: popoverScale },
                  { translateY: popoverTranslateY },
                ],
              },
            ]}
          >
            <View style={styles.popoverCard}>
              {/* Header Popover */}
              <View style={styles.popoverHeader}>
                <View>
                  <Text style={styles.popoverTitle}>Tambah Baru</Text>
                  <Text style={styles.popoverSubtitle}>Pilih jenis agenda yang ingin ditambahkan</Text>
                </View>
                <Pressable
                  onPress={closePopover}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup menu tambah"
                >
                  <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              {/* Action Rows */}
              <View style={styles.popoverRows}>
                {/* 1. Tugas Baru */}
                <Pressable
                  style={[styles.popoverRowItem, styles.popoverRowItemPrimary]}
                  onPress={() => handleSelectAction('task')}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah tugas baru"
                >
                  <View style={styles.popoverRowLeft}>
                    <View style={styles.popoverIconBox}>
                      <CheckSquare size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                    </View>
                    <View>
                      <Text style={styles.popoverRowTitle}>Tugas baru</Text>
                      <Text style={styles.popoverRowSubtitle}>Tugas, laporan, kuis, atau PR</Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>

                {/* 2. Jadwal Kuliah */}
                <Pressable
                  style={[styles.popoverRowItem, styles.popoverRowItemSurface]}
                  onPress={() => handleSelectAction('schedule')}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah jadwal kuliah"
                >
                  <View style={styles.popoverRowLeft}>
                    <View style={styles.popoverIconBox}>
                      <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2} />
                    </View>
                    <View>
                      <Text style={styles.popoverRowTitle}>Jadwal kuliah</Text>
                      <Text style={styles.popoverRowSubtitle}>Jadwal mingguan berulang</Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>

                {/* 3. Ujian / Praktikum */}
                <Pressable
                  style={[styles.popoverRowItem, styles.popoverRowItemSurface]}
                  onPress={() => handleSelectAction('exam')}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah ujian atau praktikum"
                >
                  <View style={styles.popoverRowLeft}>
                    <View style={styles.popoverIconBox}>
                      <FlaskConical size={18} color={THEME.colors.ink} strokeWidth={2} />
                    </View>
                    <View>
                      <Text style={styles.popoverRowTitle}>Ujian / Praktikum</Text>
                      <Text style={styles.popoverRowSubtitle}>Agenda khusus satu kali</Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>

                {/* 4. Aktivitas Pribadi */}
                <Pressable
                  style={[styles.popoverRowItem, styles.popoverRowItemSurface]}
                  onPress={() => handleSelectAction('personal')}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah aktivitas pribadi"
                >
                  <View style={styles.popoverRowLeft}>
                    <View style={styles.popoverIconBox}>
                      <User size={18} color={THEME.colors.ink} strokeWidth={2} />
                    </View>
                    <View>
                      <Text style={styles.popoverRowTitle}>Aktivitas pribadi</Text>
                      <Text style={styles.popoverRowSubtitle}>Belajar mandiri, rapat, atau organisasi</Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              {/* Segitiga Panah ke Bawah (-----v-----) yang Menunjuk Tepat ke Tombol + */}
              <View style={styles.popoverArrow} />
            </View>
          </Animated.View>
        </>
      )}
    </View>
  );
}

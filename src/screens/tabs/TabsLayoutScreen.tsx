import React, { useState, useRef, useCallback } from 'react';
import { Tabs, useRouter } from 'expo-router';
import {
  View,
  Text,
  Pressable,
  Animated,
  TouchableWithoutFeedback,
  Easing,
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
 * Tombol Tengah FAB Bulat (+) yang Berputar Bersamaan dengan Animasi Popover Card
 */
function FabCenterButton({
  menuAnim,
  onPress,
}: {
  menuAnim: Animated.Value;
  onPress: () => void;
}) {
  const [isPressed, setIsPressed] = useState(false);

  // Rotasi 0deg -> 45deg disinkronkan langsung dengan animasi buka/tutup card
  const spin = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  // Transisi warna latar belakang tombol: Kuning Primary -> Merah Coral
  const fabBgColor = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [THEME.colors.primary, THEME.colors.coral],
  });

  return (
    <View style={styles.fabContainer}>
      <View
        style={[
          styles.fabShadow,
          isPressed && { transform: [{ scale: 0.9 }] },
        ]}
      />
      <Animated.View
        style={[
          styles.fabButton,
          { backgroundColor: fabBgColor },
          isPressed && { transform: [{ scale: 0.9 }] },
        ]}
      >
        <Pressable
          onPress={onPress}
          onPressIn={() => setIsPressed(true)}
          onPressOut={() => setIsPressed(false)}
          style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
          accessibilityRole="button"
          accessibilityLabel="Menu Tambah Baru"
        >
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Plus size={28} color={THEME.colors.ink} strokeWidth={3} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export default function TabsLayoutScreen() {
  const router = useRouter();

  // State apakah popover sedang ter-mount di DOM
  const [isRendered, setIsRendered] = useState<boolean>(false);
  const isMenuOpenRef = useRef<boolean>(false);

  // SATU Animated.Value TUNGGAL yang menggerakkan tombol dan card secara serempak
  const menuAnim = useRef(new Animated.Value(0)).current;

  const openMenu = useCallback(() => {
    isMenuOpenRef.current = true;
    setIsRendered(true);

    Animated.spring(menuAnim, {
      toValue: 1,
      friction: 8,
      tension: 70,
      useNativeDriver: false, // Perlu false agar background color interpolation mulus
    }).start();
  }, [menuAnim]);

  const closeMenu = useCallback(() => {
    isMenuOpenRef.current = false;

    // Card dan tombol berputar kembali BERSAMAAN
    Animated.timing(menuAnim, {
      toValue: 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        setIsRendered(false);
      }
    });
  }, [menuAnim]);

  const toggleMenu = useCallback(() => {
    if (isMenuOpenRef.current) {
      closeMenu();
    } else {
      openMenu();
    }
  }, [openMenu, closeMenu]);

  const handleSelectAction = (action: 'task' | 'schedule' | 'exam' | 'personal') => {
    closeMenu();
    router.push('/(tabs)/add');
  };

  // Interpolasi transformasi Popover Card serempak dengan tombol
  const popoverScale = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1],
  });

  const popoverTranslateY = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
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
                  menuAnim={menuAnim}
                  onPress={toggleMenu}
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
      {isRendered && (
        <>
          {/* Dim Backdrop Transparan: Berhenti di atas tab bar agar tombol FAB tetap bebas disentuh */}
          <TouchableWithoutFeedback onPress={closeMenu}>
            <Animated.View
              style={[
                styles.popoverOverlay,
                { opacity: menuAnim },
              ]}
            />
          </TouchableWithoutFeedback>

          {/* Floating Popover Card dengan Beak Arrow (-----v-----) */}
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.popoverContainer,
              {
                opacity: menuAnim,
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
                  onPress={closeMenu}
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

          {/* Spotlight FAB Mengambang Bebas di Atas Overlay Redup */}
          <View style={styles.spotlightFabWrapper}>
            <FabCenterButton
              menuAnim={menuAnim}
              onPress={toggleMenu}
            />
          </View>
        </>
      )}
    </View>
  );
}

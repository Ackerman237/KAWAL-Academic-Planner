import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Palette,
  Languages,
  Bell,
  Calendar,
  Cloud,
  Info,
  ChevronRight,
  Cpu,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { PressableCard } from '../../components/ui/Card.tsx';
import { BRAND } from '../../config/brand.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import type { DeviceTierPreference } from '../../domain/deviceTier.ts';
import { NotificationSettingsModal } from './NotificationSettingsModal.tsx';
import { ThemeSettingsModal } from './components/ThemeSettingsModal.tsx';
import { LanguageSettingsModal } from './components/LanguageSettingsModal.tsx';
import { getThemePreference, setThemePreference } from '../../data/repositories/themeRepo.ts';
import { getLanguagePreference } from '../../data/repositories/languageRepo.ts';
import { getLastBackupMetadata } from '../../data/repositories/backupRepo.ts';
import { changeAppLanguage } from '../../i18n/index.ts';
import type { ThemePreference } from '../../domain/theme.ts';
import type { SupportedLanguage } from '../../domain/language.ts';
import { styles } from './settings.styles.ts';

interface SettingsMenuItem {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onPress?: () => void;
}

export default function SettingsScreen() {
  const router = useRouter();
  const { preference, setPreference } = useDeviceTier();
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [themePref, setThemePref] = useState<ThemePreference>(() => getThemePreference());
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>(() => getLanguagePreference());
  const lastBackupMeta = getLastBackupMetadata();

  const getThemeLabel = (pref: ThemePreference): string => {
    switch (pref) {
      case 'DARK':
        return 'Gelap (Dark Mode)';
      case 'SYSTEM':
        return 'Ikuti Pengaturan Sistem';
      case 'LIGHT':
      default:
        return 'Terang (Kertas Gading)';
    }
  };

  const getTierLabel = (pref: DeviceTierPreference): string => {
    switch (pref) {
      case 'LOW_END':
        return 'Hemat Daya (HP Spek Ringan)';
      case 'STANDARD':
        return 'Standar (Seimbang)';
      case 'HIGH_END':
        return 'Maksimal (90/120Hz)';
      case 'AUTO':
      default:
        return 'Otomatis (Menyesuaikan HP)';
    }
  };

  const handleSelectTier = () => {
    // Siklus preferensi performa secara berurutan
    const order: DeviceTierPreference[] = ['AUTO', 'LOW_END', 'STANDARD', 'HIGH_END'];
    const currentIdx = order.indexOf(preference);
    const nextPref = order[(currentIdx + 1) % order.length] ?? 'AUTO';
    setPreference(nextPref);
  };

  const menuItems: SettingsMenuItem[] = [
    {
      id: 'performance',
      title: 'Mode Performa HP',
      subtitle: getTierLabel(preference),
      icon: <Cpu size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
      onPress: handleSelectTier,
    },
    {
      id: 'appearance',
      title: 'Tampilan',
      subtitle: getThemeLabel(themePref),
      icon: <Palette size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
      onPress: () => setShowThemeModal(true),
    },
    {
      id: 'language',
      title: 'Bahasa',
      subtitle: currentLang === 'id' ? 'Bahasa Indonesia' : 'English',
      icon: <Languages size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
      onPress: () => setShowLanguageModal(true),
    },
    {
      id: 'notifications',
      title: 'Notifikasi & Alarm',
      subtitle: 'Pengingat kuliah, tugas, diagnosa',
      icon: <Bell size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
      onPress: () => setShowNotifModal(true),
    },
    {
      id: 'semester',
      title: 'Semester',
      subtitle: 'Semester 5, Ganjil 2026/2027',
      icon: <Calendar size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
    },
    {
      id: 'backup',
      title: 'Backup & Penyimpanan',
      subtitle:
        lastBackupMeta.timestamp === 0
          ? 'Belum ada cadangan'
          : `Terakhir: ${new Date(lastBackupMeta.timestamp).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}`,
      icon: <Cloud size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
      onPress: () => router.push('/settings/backup'),
    },
    {
      id: 'about',
      title: 'Tentang',
      subtitle: BRAND.appName,
      icon: <Info size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Pengaturan */}
        <View style={styles.headerRow}>
          <View style={styles.backButtonContainer}>
            <View style={styles.backButtonShadow} />
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityLabel="Kembali"
            >
              <ArrowLeft size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
          <Text style={styles.headerTitle}>PENGATURAN</Text>
        </View>

        {/* Menu Items */}
        <View style={styles.menuList}>
          {menuItems.map((item) => (
            <PressableCard
              key={item.id}
              backgroundColor={THEME.colors.surfacePure}
              style={styles.menuItemCard}
              onPress={item.onPress}
            >
              <View style={styles.menuItemInner}>
                <View style={styles.menuItemLeft}>
                  <View style={styles.menuIconBox}>{item.icon}</View>
                  <View style={styles.menuTextContainer}>
                    <Text style={styles.menuItemTitle}>{item.title}</Text>
                    <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                  </View>
                </View>
                <ChevronRight size={22} color={THEME.colors.ink} strokeWidth={2.5} />
              </View>
            </PressableCard>
          ))}
        </View>

        {/* Versi Aplikasi */}
        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>Versi 0.1.0</Text>
        </View>
      </ScrollView>

      {/* Modal Pengaturan Tema Tampilan */}
      <ThemeSettingsModal
        visible={showThemeModal}
        currentPreference={themePref}
        onSelectPreference={(pref) => {
          setThemePreference(pref);
          setThemePref(pref);
        }}
        onClose={() => setShowThemeModal(false)}
      />

      {/* Modal Pengaturan Bahasa Aplikasi */}
      <LanguageSettingsModal
        visible={showLanguageModal}
        currentLanguage={currentLang}
        onSelectLanguage={(lang) => {
          changeAppLanguage(lang);
          setCurrentLang(lang);
        }}
        onClose={() => setShowLanguageModal(false)}
      />

      {/* Modal Pengaturan & Diagnostik Notifikasi / Alarm */}
      <NotificationSettingsModal
        visible={showNotifModal}
        onClose={() => setShowNotifModal(false)}
      />
    </SafeAreaView>
  );
}

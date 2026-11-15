import React from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
} from 'react-native';
import { Palette, X, Sun, Moon, Smartphone } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import type { ThemePreference } from '../../../domain/theme.ts';
import { styles } from './themeSettings.styles.ts';

interface ThemeSettingsModalProps {
  visible: boolean;
  currentPreference: ThemePreference;
  onSelectPreference: (pref: ThemePreference) => void;
  onClose: () => void;
}

const THEME_OPTIONS: Array<{
  key: ThemePreference;
  title: string;
  subtitle: string;
  icon: (color: string) => React.ReactNode;
}> = [
  {
    key: 'LIGHT',
    title: 'Terang (Light)',
    subtitle: 'Palet akademis klasik bernuansa kertas gading',
    icon: (c) => <Sun size={18} color={c} strokeWidth={2.5} />,
  },
  {
    key: 'DARK',
    title: 'Gelap (Dark)',
    subtitle: 'Latar abu arang dengan aksen garis krem (Master Plan §10.3)',
    icon: (c) => <Moon size={18} color={c} strokeWidth={2.5} />,
  },
  {
    key: 'SYSTEM',
    title: 'Ikuti Sistem',
    subtitle: 'Otomatis menyesuaikan dengan setelan perangkatmu',
    icon: (c) => <Smartphone size={18} color={c} strokeWidth={2.5} />,
  },
];

export function ThemeSettingsModal({
  visible,
  currentPreference,
  onSelectPreference,
  onClose,
}: ThemeSettingsModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlayBackdrop}>
        <View style={styles.modalContent}>
          {/* Drag Handle */}
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Palette size={22} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.headerTitle}>Tema Tampilan</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel="Tutup">
              <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Theme Option Cards */}
          <View style={styles.optionsList}>
            {THEME_OPTIONS.map((opt) => {
              const isActive = currentPreference === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={[styles.optionCard, isActive && styles.optionCardActive]}
                  onPress={() => {
                    onSelectPreference(opt.key);
                    onClose();
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={opt.title}
                >
                  <View style={styles.optionLeft}>
                    <View style={styles.iconBox}>{opt.icon(THEME.colors.ink)}</View>
                    <View style={styles.optionTextGroup}>
                      <Text style={styles.optionTitle}>{opt.title}</Text>
                      <Text style={styles.optionSubtitle}>{opt.subtitle}</Text>
                    </View>
                  </View>

                  <View style={styles.radioOuter}>
                    {isActive && <View style={styles.radioInner} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

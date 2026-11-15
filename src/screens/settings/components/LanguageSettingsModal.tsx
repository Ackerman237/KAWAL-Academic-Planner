import React from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
} from 'react-native';
import { Languages, X } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import {
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '../../../domain/language.ts';
import { styles } from './languageSettings.styles.ts';

interface LanguageSettingsModalProps {
  visible: boolean;
  currentLanguage: SupportedLanguage;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onClose: () => void;
}

export function LanguageSettingsModal({
  visible,
  currentLanguage,
  onSelectLanguage,
  onClose,
}: LanguageSettingsModalProps) {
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
              <Languages size={22} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.headerTitle}>Pilih Bahasa</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel="Tutup">
              <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Language Options */}
          <View style={styles.optionsList}>
            {SUPPORTED_LANGUAGES.map((opt) => {
              const isActive = currentLanguage === opt.code;
              return (
                <Pressable
                  key={opt.code}
                  style={[styles.optionCard, isActive && styles.optionCardActive]}
                  onPress={() => {
                    onSelectLanguage(opt.code);
                    onClose();
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={opt.nativeName}
                >
                  <View style={styles.optionLeft}>
                    <View style={styles.iconBox}>
                      <Text
                        style={{
                          fontFamily: THEME.typography.fonts.headline,
                          fontSize: 13,
                          fontWeight: '800',
                          color: THEME.colors.ink,
                        }}
                      >
                        {opt.code.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.optionTextGroup}>
                      <Text style={styles.optionTitle}>{opt.nativeName}</Text>
                      <Text style={styles.optionSubtitle}>{opt.name}</Text>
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

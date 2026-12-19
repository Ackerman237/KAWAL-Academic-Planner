import React, { useEffect, useRef, useState } from 'react';
import { View, Text } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Clock, MapPin } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { KawalSheet } from '../../components/ui/KawalSheet.tsx';
import { ModalActions } from '../../components/ui/ModalActions.tsx';
import { playSound } from '../../features/sound/soundEngine.ts';
import { resolveConflict } from '../add/conflictGate.ts';
import { createStyles } from './conflictWarning.styles.ts';

export interface ConflictModalData {
  courseName?: string;
  existingTime?: string;
  existingRoom?: string;
  incomingName?: string;
  incomingTime?: string;
  incomingRoom?: string;
  overlapMinutes?: string | number;
  mode?: 'confirm' | 'info' | string;
}

export interface ConflictWarningModalProps {
  visible?: boolean;
  data?: ConflictModalData | null;
  onClose?: () => void;
  onDecision?: (saveAnyway: boolean) => void;
}

export default function ConflictWarningModal({
  visible,
  data,
  onClose,
  onDecision,
}: ConflictWarningModalProps = {}) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    courseName?: string;
    existingTime?: string;
    existingRoom?: string;
    incomingName?: string;
    incomingTime?: string;
    incomingRoom?: string;
    overlapMinutes?: string;
    mode?: string;
  }>();

  const isScreenMode = visible === undefined;
  const isConfirmMode = (data?.mode ?? params.mode) === 'confirm';

  // Fallback data
  const courseName = data?.courseName ?? params.courseName ?? 'Struktur Data & Algoritma';
  const existingTime = data?.existingTime ?? params.existingTime ?? '10:00–11:40';
  const existingRoom = data?.existingRoom ?? params.existingRoom ?? 'Gedung C 2.04';
  const incomingName = data?.incomingName ?? params.incomingName ?? 'Kelas Tambahan Logika Komputasi';
  const incomingTime = data?.incomingTime ?? params.incomingTime ?? '11:00–12:30';
  const incomingRoom = data?.incomingRoom ?? params.incomingRoom ?? 'Gedung B 1.12';
  const overlapMinutes = String(data?.overlapMinutes ?? params.overlapMinutes ?? '40');

  // Penutupan: sheet dianimasikan keluar dulu, baru navigasi/callback dijalankan.
  const [closing, setClosing] = useState(false);
  const afterCloseRef = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    if (visible) setClosing(false);
  }, [visible]);

  const sheetVisible = (isScreenMode || !!visible) && !closing;

  // Suara peringatan saat peringatan bentrok jadwal muncul.
  useEffect(() => {
    if (sheetVisible) playSound('warn');
  }, [sheetVisible]);

  const animateDismiss = (afterDismiss?: () => void) => {
    afterCloseRef.current = afterDismiss;
    setClosing(true);
  };

  const handleClosed = () => {
    if (isScreenMode) {
      router.back();
    } else {
      onClose?.();
    }
    const after = afterCloseRef.current;
    afterCloseRef.current = undefined;
    after?.();
  };

  const handleDismiss = () => {
    animateDismiss();
  };

  // Mode confirm: keputusan dikirim balik ke form pemanggil
  const handleDecision = (saveAnyway: boolean) => {
    if (onDecision) {
      animateDismiss(() => onDecision(saveAnyway));
    } else if (isConfirmMode) {
      animateDismiss(() => resolveConflict(saveAnyway));
    } else {
      animateDismiss();
    }
  };

  return (
    <KawalSheet
      visible={sheetVisible}
      onClose={handleDismiss}
      onClosed={handleClosed}
      closeLabel={t('conflictModal.closeA11y')}
      headerLeft={
        <View style={styles.alertBadge}>
          <AlertTriangle size={14} color={THEME.colors.onCoral} strokeWidth={2.2} />
          <Text style={styles.alertBadgeText}>{t('conflictModal.badge')}</Text>
        </View>
      }
      footer={
        <ModalActions>
          <View style={styles.buttonContainer}>
            <View style={styles.buttonShadowSecondary} />
            <Pressable
              style={styles.buttonSecondary}
              onPress={() => handleDecision(false)}
              accessibilityLabel={t('conflictModal.changeTime')}
            >
              <Text style={styles.buttonSecondaryText}>{t('conflictModal.changeTime')}</Text>
            </Pressable>
          </View>

          <View style={styles.buttonContainer}>
            <View style={styles.buttonShadowPrimary} />
            <Pressable
              style={styles.buttonPrimary}
              onPress={() => handleDecision(true)}
              accessibilityLabel={t('conflictModal.saveAnyway')}
            >
              <Text style={styles.buttonPrimaryText}>{t('conflictModal.saveAnyway')}</Text>
            </Pressable>
          </View>
        </ModalActions>
      }
    >
      {/* Title */}
      <Text style={styles.sheetTitle}>
        {t('conflictModal.title', { name: courseName })}
      </Text>

      {/* Conflict Card */}
      <View style={styles.conflictCard}>
        {/* Existing Schedule */}
        <View style={styles.existingSection}>
          <View style={styles.courseHeaderRow}>
            <View style={styles.courseTitleLeft}>
              <View style={styles.courseDot} />
              <Text style={styles.courseTitleText} numberOfLines={1}>
                {courseName}
              </Text>
            </View>
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>{t('conflictModal.existing')}</Text>
            </View>
          </View>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Clock size={14} color={THEME.colors.ink} strokeWidth={2} />
              <Text style={styles.metaText}>{existingTime}</Text>
            </View>
            <Text style={styles.metaSeparator}>•</Text>
            <View style={styles.metaItem}>
              <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
              <Text style={styles.metaText}>{existingRoom}</Text>
            </View>
          </View>
        </View>

        {/* Incoming Schedule */}
        <View style={styles.incomingSection}>
          <Text style={styles.incomingTitle} numberOfLines={1}>
            <Text style={styles.incomingBold}>{t('conflictModal.incoming')}</Text>
            {incomingName}
          </Text>
          <View style={styles.incomingMetaRow}>
            <View style={styles.metaItem}>
              <Clock size={14} color={THEME.colors.ink} strokeWidth={2} />
              <Text style={styles.metaText}>{incomingTime}</Text>
              <Text style={styles.metaSeparator}>•</Text>
              <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
              <Text style={styles.metaText}>{incomingRoom}</Text>
            </View>
            <View style={styles.overlapBadge}>
              <Text style={styles.overlapBadgeText}>
                {t('conflictModal.overlap', { count: Number(overlapMinutes) })}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Explanatory note */}
      <Text style={styles.noteText}>{t('conflictModal.note')}</Text>
    </KawalSheet>
  );
}

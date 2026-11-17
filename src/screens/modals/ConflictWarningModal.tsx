import React, { useRef, useEffect } from 'react';
import { View, Text, Pressable, Animated, StyleSheet, Modal } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, X, Clock, MapPin } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { resolveConflict } from '../add/conflictGate.ts';
import { styles } from './conflictWarning.styles.ts';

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
  const router = useRouter();
  const { capabilities } = useDeviceTier();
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

  // Animasi slide-in & fade-in sesuai capabilities device tier
  const slideAnim = useRef(new Animated.Value(320)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isScreenMode || visible) {
      slideAnim.setValue(320);
      fadeAnim.setValue(0);
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          // Floor durasi: driver native Android bisa menahan transform
          // di nilai awal (sheet tak terlihat) saat duration = 0 (LOW_END).
          duration: Math.max(1, capabilities.sheetDuration.in),
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: Math.max(1, capabilities.sheetDuration.in),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, isScreenMode, capabilities.sheetDuration.in, slideAnim, fadeAnim]);

  const animateDismiss = (afterDismiss?: () => void) => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 320,
        duration: Math.max(1, capabilities.sheetDuration.out),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: Math.max(1, capabilities.sheetDuration.out),
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (isScreenMode) {
        router.back();
      } else {
        onClose?.();
      }
      afterDismiss?.();
    });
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

  const content = (
    <View style={styles.overlay}>
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleDismiss}
          accessibilityLabel="Tutup modal"
        />
      </Animated.View>
      <Animated.View
        style={[
          styles.sheetContainer,
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        {/* Drag handle */}
        <View style={styles.dragHandleContainer}>
          <View style={styles.dragHandle} />
        </View>

        {/* Header */}
        <View style={styles.sheetHeader}>
          <View style={styles.alertBadge}>
            <AlertTriangle size={14} color={THEME.colors.ink} strokeWidth={2.2} />
            <Text style={styles.alertBadgeText}>BENTROK</Text>
          </View>
          <View style={styles.closeButtonContainer}>
            <View style={styles.closeButtonShadow} />
            <Pressable
              style={styles.closeButton}
              onPress={handleDismiss}
              accessibilityLabel="Tutup jendela peringatan"
            >
              <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        {/* Title */}
        <Text style={styles.sheetTitle}>
          Jadwal ini bentrok dengan {courseName}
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
                <Text style={styles.statusBadgeText}>Sudah ada</Text>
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
              <Text style={styles.incomingBold}>Akan ditambah: </Text>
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
                  Tumpang tindih {overlapMinutes} menit
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Explanatory note */}
        <Text style={styles.noteText}>Kamu tetap bisa menyimpannya.</Text>

        {/* Buttons */}
        <View style={styles.actionButtonGroup}>
          <View style={styles.buttonContainer}>
            <View style={styles.buttonShadowSecondary} />
            <Pressable
              style={styles.buttonSecondary}
              onPress={() => handleDecision(false)}
              accessibilityLabel="Ubah jam"
            >
              <Text style={styles.buttonSecondaryText}>Ubah jam</Text>
            </Pressable>
          </View>

          <View style={styles.buttonContainer}>
            <View style={styles.buttonShadowPrimary} />
            <Pressable
              style={styles.buttonPrimary}
              onPress={() => handleDecision(true)}
              accessibilityLabel="Simpan tetap"
            >
              <Text style={styles.buttonPrimaryText}>Simpan tetap</Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </View>
  );

  if (isScreenMode) {
    return content;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleDismiss}
      statusBarTranslucent
    >
      {content}
    </Modal>
  );
}

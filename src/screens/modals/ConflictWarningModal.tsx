import React, { useRef, useEffect } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, X, Clock, MapPin } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { resolveConflict } from '../add/conflictGate.ts';
import { styles } from './conflictWarning.styles.ts';

export default function ConflictWarningModal() {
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

  const isConfirmMode = params.mode === 'confirm';

  // Mode info (dari kalender): tanpa konteks pemanggil — label informatif saja
  const courseName = params.courseName ?? 'Struktur Data & Algoritma';
  const existingTime = params.existingTime ?? '10:00–11:40';
  const existingRoom = params.existingRoom ?? 'Gedung C 2.04';
  const incomingName = params.incomingName ?? 'Kelas Tambahan Logika Komputasi';
  const incomingTime = params.incomingTime ?? '11:00–12:30';
  const incomingRoom = params.incomingRoom ?? 'Gedung B 1.12';
  const overlapMinutes = params.overlapMinutes ?? '40';

  // Animasi slide-in & fade-in sesuai capabilities device tier
  const slideAnim = useRef(new Animated.Value(320)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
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
  }, [capabilities.sheetDuration.in]);

  const animateDismiss = (afterDismiss?: () => void) => {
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
      router.back();
      afterDismiss?.();
    });
  };

  const handleDismiss = () => {
    animateDismiss();
  };

  // Mode confirm: keputusan dikirim balik ke form pemanggil
  const handleDecision = (saveAnyway: boolean) => {
    if (isConfirmMode) {
      animateDismiss(() => resolveConflict(saveAnyway));
    } else {
      animateDismiss();
    }
  };

  return (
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
                <Text style={styles.metaText}>
                  {incomingTime} · {incomingRoom}
                </Text>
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
}

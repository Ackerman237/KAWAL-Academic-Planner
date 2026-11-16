import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  BackHandler,
  Platform,
  Animated,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  ArrowLeft,
  Cloud,
  Mail,
  Clock,
  UploadCloud,
  DownloadCloud,
  Lock,
  AlertTriangle,
  Info,
  CheckCircle2,
  X,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Card } from '../../components/ui/Card.tsx';
import { validatePassword } from '../../domain/validation.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import {
  exportBackupToJson,
  restoreBackupFromJson,
  getLastBackupMetadata,
} from '../../data/repositories/backupRepo.ts';
import {
  getDriveAccountInfo,
  connectGoogleDrive,
  disconnectGoogleDrive,
  uploadBackupToDrive,
  listDriveBackups,
  getDriveBackupContent,
} from '../../services/driveService.ts';
import { styles } from './backup.styles.ts';

type BackupStatus = 'idle' | 'syncing' | 'success';

export default function BackupScreen() {
  const router = useRouter();

  const { capabilities } = useDeviceTier();

  const [driveAccount, setDriveAccount] = useState(() => getDriveAccountInfo());
  const [backupStatus, setBackupStatus] = useState<BackupStatus>('idle');
  const [encryptionEnabled, setEncryptionEnabled] = useState<boolean>(true);
  const [passwordValue, setPasswordValue] = useState<string>('â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢');
  const [lastBackupMeta, setLastBackupMeta] = useState(() => getLastBackupMetadata());

  // Password Modal State
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const passwordValidation = validatePassword(newPassword, confirmPassword);
  const isPasswordDirty = newPassword.length > 0 || confirmPassword.length > 0;

  // Animasi transisi bottom sheet & backdrop fade sesuai capabilities device tier
  const slideAnim = useRef(new Animated.Value(320)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isPasswordModalOpen) {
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
  }, [isPasswordModalOpen, capabilities.sheetDuration.in]);

  const closePasswordModal = (onDone?: () => void) => {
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
      setIsPasswordModalOpen(false);
      onDone?.();
    });
  };

  const handleDismissPasswordModal = () => {
    if (isPasswordDirty) {
      Alert.alert(
        'Batalkan perubahan sandi?',
        'Kata sandi yang kamu masukkan belum disimpan.',
        [
          { text: 'Lanjut mengisi', style: 'cancel' },
          {
            text: 'Batalkan',
            style: 'destructive',
            onPress: () => {
              closePasswordModal(() => {
                setNewPassword('');
                setConfirmPassword('');
              });
            },
          },
        ]
      );
    } else {
      closePasswordModal();
    }
  };

  // Back button handling untuk modal password in-screen
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      if (!isPasswordModalOpen) return;

      const onBackPress = () => {
        handleDismissPasswordModal();
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isPasswordModalOpen, isPasswordDirty])
  );

  const handleSavePassword = () => {
    if (!passwordValidation.isValid) return;

    setPasswordValue('â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢');
    closePasswordModal(() => {
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Sukses', 'Kata sandi enkripsi berhasil diperbarui.');
    });
  };

  const handleToggleAccount = () => {
    if (driveAccount.isConnected) {
      Alert.alert(
        'Putuskan Google Drive?',
        `Akun ${driveAccount.email} akan diputus dari sinkronisasi cadangan otomatis.`,
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Putuskan',
            style: 'destructive',
            onPress: async () => {
              await disconnectGoogleDrive();
              setDriveAccount(getDriveAccountInfo());
            },
          },
        ]
      );
    } else {
      Alert.alert(
        'Hubungkan Google Drive',
        'Aplikasi akan meminta izin menyimpan cadangan terenkripsi ke folder Google Drive pribadi.',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hubungkan Akun',
            onPress: async () => {
              const res = await connectGoogleDrive();
              setDriveAccount(res);
              Alert.alert('Terhubung', `Berhasil menghubungkan akun ${res.email}`);
            },
          },
        ]
      );
    }
  };

  const handleBackupNow = async () => {
    if (backupStatus !== 'idle') return;
    if (!driveAccount.isConnected) {
      Alert.alert(
        'Akun Belum Terhubung',
        'Silakan hubungkan akun Google Drive terlebih dahulu untuk menyimpan cadangan ke cloud.',
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Hubungkan', onPress: handleToggleAccount },
        ]
      );
      return;
    }

    setBackupStatus('syncing');
    try {
      const { rawJson, summary } = exportBackupToJson();
      const driveRes = await uploadBackupToDrive(rawJson);
      setLastBackupMeta(getLastBackupMetadata());
      setBackupStatus('success');
      Alert.alert(
        'Cadangan Berhasil Diunggah ke Drive',
        `Data tersimpan: ${summary.courseCount} mata kuliah, ${summary.taskCount} tugas, dan ${summary.eventCount} jadwal (${(summary.sizeBytes / 1024).toFixed(1)} KB) di folder cadangan Google Drive (total ${driveRes.totalBackups} versi tersimpan).`,
        [{ text: 'OK' }]
      );
      setTimeout(() => {
        setBackupStatus('idle');
      }, 3000);
    } catch (err: any) {
      setBackupStatus('idle');
      Alert.alert('Gagal Mencadangkan', err?.message || 'Terjadi kesalahan saat mengunggah cadangan ke Google Drive.');
    }
  };

  const handleRestore = () => {
    // Konfirmasi Dua Langkah (Master Plan Â§9.3)
    // Langkah 1: Peringatan awal
    Alert.alert(
      'Pulihkan Data Cadangan?',
      'Apakah kamu yakin ingin memulihkan cadangan dari Google Drive? Data lokal saat ini akan ditimpa.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Lanjutkan',
          style: 'default',
          onPress: () => {
            // Langkah 2: Konfirmasi final penimpaan data lokal
            Alert.alert(
              'Konfirmasi Penimpaan Data',
              'Perubahan tugas atau jadwal lokal yang belum dicadangkan akan hilang. Yakin ingin menimpa sekarang?',
              [
                { text: 'Batal', style: 'cancel' },
                {
                  text: 'Ya, Timpa Data',
                  style: 'destructive',
                  onPress: () => {
                    void (async () => {
                      try {
                        const files = await listDriveBackups();
                        const latest = files[0];
                        if (!latest) {
                          Alert.alert(
                            'Tidak Ada Cadangan',
                            'Belum ada berkas cadangan di Google Drive. Buat cadangan terlebih dahulu.'
                          );
                          return;
                        }
                        const content = await getDriveBackupContent(latest.id);
                        if (!content) {
                          Alert.alert(
                            'Gagal Memulihkan',
                            'Isi berkas cadangan tidak dapat dibaca dari penyimpanan.'
                          );
                          return;
                        }
                        const result = restoreBackupFromJson(content);
                        if (result.success) {
                          Alert.alert('Pemulihan Sukses', result.message, [{ text: 'Selesai' }]);
                        } else {
                          Alert.alert('Pemulihan Gagal', result.message);
                        }
                      } catch (err: any) {
                        Alert.alert(
                          'Pemulihan Gagal',
                          err?.message || 'Terjadi kesalahan saat mengambil cadangan dari Google Drive.'
                        );
                      }
                    })();
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const handleChangePassword = () => {
    setIsPasswordModalOpen(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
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
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>Backup & Penyimpanan</Text>
            <Text style={styles.headerSubtitle}>Kelola arsip data semester</Text>
          </View>
        </View>

        <View style={styles.cardsContainer}>
          {/* Card 1: Cadangkan ke Google Drive */}
          <Card backgroundColor={THEME.colors.surfacePure} style={styles.sectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconBoxYellow}>
                <Cloud size={22} color={THEME.colors.ink} strokeWidth={2.5} />
              </View>
              <View style={styles.cardHeaderTextGroup}>
                <Text style={styles.cardTitle}>Cadangkan ke Google Drive</Text>
                <Text style={styles.cardSubtitle}>Penyimpanan awan terenkripsi</Text>
              </View>
            </View>

            {/* Email Line */}
            <Pressable
              style={[
                styles.emailBadge,
                !driveAccount.isConnected && { backgroundColor: THEME.colors.primary },
              ]}
              onPress={handleToggleAccount}
              accessibilityRole="button"
              accessibilityLabel={
                driveAccount.isConnected
                  ? `Akun Google Drive terhubung ${driveAccount.email}, tekan untuk opsi akun`
                  : 'Hubungkan akun Google Drive'
              }
            >
              <Mail size={16} color={THEME.colors.ink} strokeWidth={2} />
              <Text style={styles.emailText}>
                {driveAccount.isConnected
                  ? `Terhubung: ${driveAccount.email}`
                  : '+ Hubungkan Google Drive'}
              </Text>
            </Pressable>

            {/* Last Backup & Note */}
            <View style={styles.lastBackupBox}>
              <View style={styles.lastBackupTopRow}>
                <Clock size={16} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.lastBackupTitle}>
                  Terakhir:{' '}
                  {lastBackupMeta.timestamp === 0
                    ? 'Belum ada cadangan'
                    : `${new Date(lastBackupMeta.timestamp).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}, ${lastBackupMeta.formattedSize}`}
                </Text>
              </View>
              <Text style={styles.lastBackupNote}>
                Cadangan hanya dibuat saat kamu menekannya.
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtonsGroup}>
              {/* Button Cadangkan Sekarang */}
              <View style={styles.buttonShadowContainer}>
                <View style={styles.buttonShadowLayer} />
                <Pressable
                  style={styles.primaryActionButton}
                  onPress={handleBackupNow}
                  disabled={backupStatus !== 'idle'}
                  accessibilityLabel="Cadangkan sekarang"
                >
                  {backupStatus === 'syncing' ? (
                    <>
                      <ActivityIndicator size="small" color={THEME.colors.ink} />
                      <Text style={styles.primaryActionButtonText}>MENYINKRONKAN...</Text>
                    </>
                  ) : backupStatus === 'success' ? (
                    <>
                      <CheckCircle2 size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.primaryActionButtonText}>BERHASIL DICADANGKAN</Text>
                    </>
                  ) : (
                    <>
                      <UploadCloud size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.primaryActionButtonText}>Cadangkan sekarang</Text>
                    </>
                  )}
                </Pressable>
              </View>

              {/* Button Pulihkan dari Drive */}
              <View style={styles.buttonShadowContainer}>
                <View style={styles.buttonShadowLayer} />
                <Pressable
                  style={styles.secondaryActionButton}
                  onPress={handleRestore}
                  accessibilityLabel="Pulihkan dari Drive"
                >
                  <DownloadCloud size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.secondaryActionButtonText}>Pulihkan dari Drive</Text>
                </Pressable>
              </View>
            </View>
          </Card>

          {/* Card 2: Enkripsi dengan Password */}
          <Card backgroundColor={THEME.colors.surfacePure} style={styles.sectionCard}>
            <View style={styles.encryptionHeaderRow}>
              <View style={styles.encryptionTitleLeft}>
                <View style={styles.lockIconBox}>
                  <Lock size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </View>
                <Text style={styles.cardTitle}>Enkripsi dengan password</Text>
              </View>
              {/* Neo-brutalist Switch */}
              <Pressable
                onPress={() => setEncryptionEnabled((prev) => !prev)}
                style={[
                  styles.switchContainer,
                  encryptionEnabled ? styles.switchActive : styles.switchInactive,
                ]}
                accessibilityRole="switch"
                accessibilityState={{ checked: encryptionEnabled }}
                accessibilityLabel="Enkripsi dengan password"
              >
                <View
                  style={[
                    styles.switchThumb,
                    encryptionEnabled ? styles.switchThumbActive : styles.switchThumbInactive,
                  ]}
                />
              </Pressable>
            </View>

            {/* Masked Password Field */}
            {encryptionEnabled && (
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={styles.passwordInput}
                  value={passwordValue}
                  secureTextEntry
                  editable={false}
                />
                <Pressable
                  onPress={handleChangePassword}
                  style={styles.passwordChangeButton}
                  accessibilityLabel="Ubah Sandi"
                >
                  <Text style={styles.passwordChangeText}>Ubah</Text>
                </Pressable>
              </View>
            )}

            {/* Warning Box */}
            <View style={styles.warningBox}>
              <AlertTriangle size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.warningText}>
                Jika password hilang, backup tidak bisa dibuka.
              </Text>
            </View>
          </Card>

          {/* Storage Notice Line */}
          <View style={styles.storageNotice}>
            <Info size={16} color={THEME.colors.stoneDeep} strokeWidth={2} />
            <Text style={styles.storageNoticeText}>
              Biasanya 1-5 MB. Maksimal 25 MB per berkas.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Sheet Modal Ubah Kata Sandi Enkripsi */}
      {isPasswordModalOpen && (
        <View style={styles.modalOverlay}>
          <Animated.View style={[styles.modalBackdrop, { opacity: fadeAnim }]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={handleDismissPasswordModal}
              accessibilityLabel="Tutup modal sandi"
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.modalSheet,
              {
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.modalDragHandleContainer}>
              <View style={styles.modalDragHandle} />
            </View>

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ubah Kata Sandi Enkripsi</Text>
              <View style={styles.modalCloseButtonContainer}>
                <View style={styles.modalCloseButtonShadow} />
                <Pressable
                  style={({ pressed }) => [
                    styles.modalCloseButton,
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={handleDismissPasswordModal}
                  accessibilityLabel="Tutup"
                >
                  <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kata Sandi Baru</Text>
              <TextInput
                style={styles.modalInput}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Minimal 8 karakter"
                placeholderTextColor={THEME.overlay.ink(0.4)}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Konfirmasi Kata Sandi</Text>
              <TextInput
                style={styles.modalInput}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Ulangi kata sandi baru"
                placeholderTextColor={THEME.overlay.ink(0.4)}
                secureTextEntry
                autoCapitalize="none"
              />
              {/* Inline Error Message */}
              {isPasswordDirty && !passwordValidation.isValid && passwordValidation.error && (
                <Text style={styles.errorText}>{passwordValidation.error}</Text>
              )}
            </View>

            {/* Tombol Simpan */}
            <View style={styles.saveButtonContainer}>
              {passwordValidation.isValid && <View style={styles.saveButtonShadow} />}
              <Pressable
                style={({ pressed }) => [
                  styles.modalSaveButton,
                  !passwordValidation.isValid && styles.modalSaveButtonDisabled,
                  pressed &&
                    passwordValidation.isValid && {
                      transform: [{ translateX: 2 }, { translateY: 2 }],
                    },
                ]}
                onPress={handleSavePassword}
                disabled={!passwordValidation.isValid}
                accessibilityLabel="Simpan Kata Sandi"
              >
                <Text
                  style={[
                    styles.modalSaveButtonText,
                    !passwordValidation.isValid && styles.modalSaveButtonTextDisabled,
                  ]}
                >
                  Simpan Kata Sandi
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}

import { isTactileEnabled } from '../../features/device/motion.ts';
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  BackHandler,
  Platform,
  Animated,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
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
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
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
import { getLocaleTag } from '../../i18n/index.ts';
import { styles } from './backup.styles.ts';

type BackupStatus = 'idle' | 'syncing' | 'success';

export default function BackupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();

  const { capabilities } = useDeviceTier();

  const [driveAccount, setDriveAccount] = useState(() => getDriveAccountInfo());
  const [backupStatus, setBackupStatus] = useState<BackupStatus>('idle');
  const [encryptionEnabled, setEncryptionEnabled] = useState<boolean>(true);
  const [passwordValue, setPasswordValue] = useState<string>('••••••••••••');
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
      showAlert({
        title: t('backup.cancelPwdTitle'),
        message: t('backup.cancelPwdMsg'),
        variant: 'danger',
        cancelLabel: t('backup.keepEditing'),
        confirmLabel: t('backup.discard'),
        onConfirm: () => {
          closePasswordModal(() => {
            setNewPassword('');
            setConfirmPassword('');
          });
        },
      });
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

    setPasswordValue('••••••••••••');
    closePasswordModal(() => {
      setNewPassword('');
      setConfirmPassword('');
      showAlert({
        title: t('backup.savedTitle'),
        message: t('backup.savedMsg'),
        variant: 'success',
      });
    });
  };

  const handleToggleAccount = () => {
    if (driveAccount.isConnected) {
      showAlert({
        title: t('backup.disconnectTitle'),
        message: t('backup.disconnectMsg', { email: driveAccount.email }),
        variant: 'danger',
        cancelLabel: t('actions.cancel'),
        confirmLabel: t('backup.disconnect'),
        onConfirm: async () => {
          await disconnectGoogleDrive();
          setDriveAccount(getDriveAccountInfo());
        },
      });
    } else {
      showAlert({
        title: t('backup.connectTitle'),
        message: t('backup.connectMsg'),
        variant: 'info',
        cancelLabel: t('actions.cancel'),
        confirmLabel: t('backup.connectAccount'),
        onConfirm: async () => {
          const res = await connectGoogleDrive();
          setDriveAccount(res);
          showAlert({
            title: t('backup.connectedTitle'),
            message: t('backup.connectedMsg', { email: res.email }),
            variant: 'success',
          });
        },
      });
    }
  };

  const handleBackupNow = async () => {
    if (backupStatus !== 'idle') return;
    if (!driveAccount.isConnected) {
      showAlert({
        title: t('backup.notConnectedTitle'),
        message: t('backup.notConnectedMsg'),
        variant: 'info',
        cancelLabel: t('actions.cancel'),
        confirmLabel: t('backup.connect'),
        onConfirm: handleToggleAccount,
      });
      return;
    }

    setBackupStatus('syncing');
    try {
      const { rawJson, summary } = exportBackupToJson();
      const driveRes = await uploadBackupToDrive(rawJson);
      setLastBackupMeta(getLastBackupMetadata());
      setBackupStatus('success');
      showAlert({
        title: t('backup.uploadedTitle'),
        message: t('backup.uploadedMsg', {
          courses: summary.courseCount,
          tasks: summary.taskCount,
          events: summary.eventCount,
          size: (summary.sizeBytes / 1024).toFixed(1),
          total: driveRes.totalBackups,
        }),
        variant: 'success',
      });
      setTimeout(() => {
        setBackupStatus('idle');
      }, 3000);
    } catch (err: any) {
      setBackupStatus('idle');
      showAlert({
        title: t('backup.uploadFailedTitle'),
        message: err?.message || t('backup.uploadFailedMsg'),
        variant: 'danger',
      });
    }
  };

  const handleRestore = () => {
    // Konfirmasi Dua Langkah (Master Plan §9.3)
    // Langkah 1: Peringatan awal
    showAlert({
      title: t('backup.restoreTitle'),
      message: t('backup.restoreMsg'),
      variant: 'warning',
      cancelLabel: t('actions.cancel'),
      confirmLabel: t('backup.proceed'),
      onConfirm: () => {
        // Langkah 2: Konfirmasi final penimpaan data lokal
        showAlert({
          title: t('backup.overwriteTitle'),
          message: t('backup.overwriteMsg'),
          variant: 'danger',
          cancelLabel: t('actions.cancel'),
          confirmLabel: t('backup.overwriteYes'),
          onConfirm: () => {
            void (async () => {
              try {
                const files = await listDriveBackups();
                const latest = files[0];
                if (!latest) {
                  showAlert({
                    title: t('backup.noBackupTitle'),
                    message: t('backup.noBackupMsg'),
                    variant: 'info',
                  });
                  return;
                }
                const content = await getDriveBackupContent(latest.id);
                if (!content) {
                  showAlert({
                    title: t('backup.restoreFailedTitle'),
                    message: t('backup.unreadableMsg'),
                    variant: 'danger',
                  });
                  return;
                }
                const result = restoreBackupFromJson(content);
                if (result.success) {
                  showAlert({
                    title: t('backup.restoreOkTitle'),
                    message: result.message,
                    variant: 'success',
                    confirmLabel: t('backup.finish'),
                  });
                } else {
                  showAlert({ title: t('backup.restoreFailTitle'), message: result.message, variant: 'danger' });
                }
              } catch (err: any) {
                showAlert({
                  title: t('backup.restoreFailTitle'),
                  message: err?.message || t('backup.restoreFetchFailed'),
                  variant: 'danger',
                });
              }
            })();
          },
        });
      },
    });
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
              accessibilityLabel={t('settings.back')}
            >
              <ArrowLeft size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>{t('settings.backup')}</Text>
            <Text style={styles.headerSubtitle}>{t('backup.subtitle')}</Text>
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
                <Text style={styles.cardTitle}>{t('backup.cardTitle')}</Text>
                <Text style={styles.cardSubtitle}>{t('backup.cardSub')}</Text>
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
                  ? t('backup.connectedA11y', { email: driveAccount.email })
                  : t('backup.connectA11y')
              }
            >
              <Mail size={16} color={THEME.colors.ink} strokeWidth={2} />
              <Text style={styles.emailText}>
                {driveAccount.isConnected
                  ? t('backup.connected', { email: driveAccount.email })
                  : t('backup.connectCta')}
              </Text>
            </Pressable>

            {/* Last Backup & Note */}
            <View style={styles.lastBackupBox}>
              <View style={styles.lastBackupTopRow}>
                <Clock size={16} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.lastBackupTitle}>
                  {t('backup.lastLabel')}{' '}
                  {lastBackupMeta.timestamp === 0
                    ? t('backup.none')
                    : `${new Date(lastBackupMeta.timestamp).toLocaleDateString(getLocaleTag(), {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}, ${lastBackupMeta.formattedSize}`}
                </Text>
              </View>
              <Text style={styles.lastBackupNote}>
                {t('backup.note')}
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
                  accessibilityLabel={t('backup.backupNow')}
                >
                  {backupStatus === 'syncing' ? (
                    <>
                      <ActivityIndicator size="small" color={THEME.colors.ink} />
                      <Text style={styles.primaryActionButtonText}>{t('backup.syncing')}</Text>
                    </>
                  ) : backupStatus === 'success' ? (
                    <>
                      <CheckCircle2 size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.primaryActionButtonText}>{t('backup.done')}</Text>
                    </>
                  ) : (
                    <>
                      <UploadCloud size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.primaryActionButtonText}>{t('backup.backupNow')}</Text>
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
                  accessibilityLabel={t('backup.restoreFromDrive')}
                >
                  <DownloadCloud size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.secondaryActionButtonText}>{t('backup.restoreFromDrive')}</Text>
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
                <Text style={styles.cardTitle}>{t('backup.encryption')}</Text>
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
                accessibilityLabel={t('backup.encryption')}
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
                  accessibilityLabel={t('backup.changeA11y')}
                >
                  <Text style={styles.passwordChangeText}>{t('backup.change')}</Text>
                </Pressable>
              </View>
            )}

            {/* Warning Box */}
            <View style={styles.warningBox}>
              <AlertTriangle size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.warningText}>
                {t('backup.lostWarning')}
              </Text>
            </View>
          </Card>

          {/* Storage Notice Line */}
          <View style={styles.storageNotice}>
            <Info size={16} color={THEME.colors.stoneDeep} strokeWidth={2} />
            <Text style={styles.storageNoticeText}>
              {t('backup.sizeNote')}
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
              accessibilityLabel={t('backup.closePwdA11y')}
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
              <Text style={styles.modalTitle}>{t('backup.pwdSheetTitle')}</Text>
              <View style={styles.modalCloseButtonContainer}>
                <View style={styles.modalCloseButtonShadow} />
                <Pressable
                  style={({ pressed }) => [
                    styles.modalCloseButton,
                    pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={handleDismissPasswordModal}
                  accessibilityLabel={t('backup.close')}
                >
                  <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('backup.newPwd')}</Text>
              <TextInput
                style={styles.modalInput}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder={t('backup.newPwdPlaceholder')}
                placeholderTextColor={THEME.overlay.tint(0.4)}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('backup.confirmPwd')}</Text>
              <TextInput
                style={styles.modalInput}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder={t('backup.confirmPwdPlaceholder')}
                placeholderTextColor={THEME.overlay.tint(0.4)}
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
                accessibilityLabel={t('backup.savePwd')}
              >
                <Text
                  style={[
                    styles.modalSaveButtonText,
                    !passwordValidation.isValid && styles.modalSaveButtonTextDisabled,
                  ]}
                >
                  {t('backup.savePwd')}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}
      {alertElement}
    </SafeAreaView>
  );
}

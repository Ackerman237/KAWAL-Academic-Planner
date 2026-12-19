import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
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
  FileDown,
  FileUp,
  HardDrive,
} from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import {
  exportBackupToKbk,
  restoreBackupFromKbk,
  getLastBackupMetadata,
} from '../../data/repositories/backupRepo.ts';
import {
  getDriveAccountInfo,
  restoreDriveSession,
  connectGoogleDrive,
  disconnectGoogleDrive,
  uploadBackupToDrive,
  listDriveBackups,
  getDriveBackupContent,
} from '../../services/driveService.ts';
import { shareBackupFile, pickBackupFile } from '../../services/backupFileService.ts';
import { peekKbkHeader } from '../../domain/backupCrypto.ts';
import { MAX_BACKUP_BYTES } from '../../domain/backup.ts';
import { getLocaleTag } from '../../i18n/index.ts';
import { StorageCard } from './components/StorageCard.tsx';
import { PasswordSheet, type PasswordSheetMode } from './components/PasswordSheet.tsx';
import { createStyles } from './backup.styles.ts';

type BackupStatus = 'idle' | 'syncing' | 'success';

/** Aksi yang sedang menunggu password dari sheet. */
type PendingPasswordAction =
  | { kind: 'save'; target: 'file' | 'drive' }
  | { kind: 'restore'; bytes: Uint8Array };

export default function BackupScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();

  const [driveAccount, setDriveAccount] = useState(() => getDriveAccountInfo());
  const [backupStatus, setBackupStatus] = useState<BackupStatus>('idle');
  const [encryptionEnabled, setEncryptionEnabled] = useState<boolean>(true);
  const [lastBackupMeta, setLastBackupMeta] = useState(() => getLastBackupMetadata());

  // Cadangan berkas lokal
  const [fileBusy, setFileBusy] = useState(false);
  const [pending, setPending] = useState<PendingPasswordAction | null>(null);
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);

  // Mode terakhir dipertahankan agar sheet tidak berganti isi saat animasi menutup.
  const lastModeRef = useRef<PasswordSheetMode>('create');
  if (pending) lastModeRef.current = pending.kind === 'restore' ? 'unlock' : 'create';
  const passwordMode = lastModeRef.current;

  // Pulihkan sesi Google tanpa dialog agar status "Terhubung" sesuai kenyataan.
  useEffect(() => {
    let alive = true;
    void restoreDriveSession().then((acc) => {
      if (alive) setDriveAccount(acc);
    });
    return () => {
      alive = false;
    };
  }, []);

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
          try {
            const res = await connectGoogleDrive();
            setDriveAccount(res);
            if (res.isConnected) {
              showAlert({
                title: t('backup.connectedTitle'),
                message: t('backup.connectedMsg', { email: res.email }),
                variant: 'success',
              });
            }
          } catch (err: any) {
            showAlert({
              title: t('backup.connectFailedTitle'),
              message: err?.message || t('driveMsg.connectFailed'),
              variant: 'danger',
            });
          }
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

    if (encryptionEnabled) {
      setPasswordError(undefined);
      setPending({ kind: 'save', target: 'drive' });
    } else {
      void uploadToDrive(undefined);
    }
  };

  const uploadToDrive = async (password?: string) => {
    setBackupStatus('syncing');
    try {
      const exported = await exportBackupToKbk(password);
      if (!exported.ok) throw new Error(exported.message);
      const { summary } = exported;
      const driveRes = await uploadBackupToDrive(exported.bytes);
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

  const showRestoreResult = (result: { success: boolean; message: string }) => {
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
                if (peekKbkHeader(content)?.encrypted) {
                  setPasswordError(undefined);
                  setPending({ kind: 'restore', bytes: content });
                } else {
                  await restoreFromBytes(content);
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

  // ---- Cadangan berkas lokal (.kbk) ----

  const saveToFile = async (password?: string) => {
    setFileBusy(true);
    try {
      const res = await exportBackupToKbk(password);
      if (!res.ok) {
        showAlert({ title: t('backup.localSaveFailed'), message: res.message, variant: 'danger' });
        return;
      }
      const shared = await shareBackupFile(res.bytes);
      if (!shared) {
        showAlert({ title: t('backup.localSaveFailed'), message: t('backup.shareUnavailable'), variant: 'danger' });
        return;
      }
      setLastBackupMeta(getLastBackupMetadata());
      showAlert({
        title: t('backup.localSavedTitle'),
        message: t('backup.localSavedMsg', {
          courses: res.summary.courseCount,
          tasks: res.summary.taskCount,
          events: res.summary.eventCount,
          size: (res.bytes.length / 1024).toFixed(1),
          enc: password ? t('backup.localEncrypted') : t('backup.localPlain'),
        }),
        variant: 'success',
      });
    } catch (err: any) {
      showAlert({
        title: t('backup.localSaveFailed'),
        message: err?.message || t('backup.uploadFailedMsg'),
        variant: 'danger',
      });
    } finally {
      setFileBusy(false);
    }
  };

  const handleSaveToFile = () => {
    if (fileBusy) return;
    if (encryptionEnabled) {
      setPasswordError(undefined);
      setPending({ kind: 'save', target: 'file' });
    } else {
      void saveToFile(undefined);
    }
  };

  const restoreFromBytes = async (bytes: Uint8Array, password?: string) => {
    setFileBusy(true);
    try {
      const result = await restoreBackupFromKbk(bytes, password);
      if (result.success) {
        setPending(null);
        showRestoreResult(result);
      } else if (password !== undefined) {
        // Sheet password tetap terbuka agar bisa dicoba lagi (password salah).
        setPasswordError(result.message);
      } else {
        setPending(null);
        showRestoreResult(result);
      }
    } catch (err: any) {
      setPending(null);
      showAlert({
        title: t('backup.restoreFailTitle'),
        message: err?.message || t('backup.pickFailed'),
        variant: 'danger',
      });
    } finally {
      setFileBusy(false);
    }
  };

  const pickAndRestore = async () => {
    setFileBusy(true);
    let bytes: Uint8Array | null = null;
    try {
      const picked = await pickBackupFile();
      if (picked.status === 'cancelled') return;
      if (picked.status === 'tooBig') {
        showAlert({
          title: t('backup.restoreFailTitle'),
          message: t('validation.backupTooBig', { size: (picked.sizeBytes / (1024 * 1024)).toFixed(1) }),
          variant: 'danger',
        });
        return;
      }
      bytes = picked.bytes;
    } catch (err: any) {
      showAlert({
        title: t('backup.restoreFailTitle'),
        message: err?.message || t('backup.pickFailed'),
        variant: 'danger',
      });
      return;
    } finally {
      setFileBusy(false);
    }

    if (bytes.length > MAX_BACKUP_BYTES) return;
    if (peekKbkHeader(bytes)?.encrypted) {
      setPasswordError(undefined);
      setPending({ kind: 'restore', bytes });
    } else {
      await restoreFromBytes(bytes);
    }
  };

  const handleRestoreFromFile = () => {
    if (fileBusy) return;
    // Konfirmasi dua langkah yang sama dengan pemulihan dari Drive (Master Plan §9.3)
    showAlert({
      title: t('backup.restoreFileTitle'),
      message: t('backup.restoreFileMsg'),
      variant: 'warning',
      cancelLabel: t('actions.cancel'),
      confirmLabel: t('backup.proceed'),
      onConfirm: () => {
        showAlert({
          title: t('backup.overwriteTitle'),
          message: t('backup.overwriteMsg'),
          variant: 'danger',
          cancelLabel: t('actions.cancel'),
          confirmLabel: t('backup.overwriteYes'),
          onConfirm: () => {
            void pickAndRestore();
          },
        });
      },
    });
  };

  const handlePasswordSubmit = (password: string) => {
    if (!pending) return;
    if (pending.kind === 'save') {
      setPending(null);
      if (pending.target === 'drive') void uploadToDrive(password);
      else void saveToFile(password);
    } else {
      setPasswordError(undefined);
      void restoreFromBytes(pending.bytes, password);
    }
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
                <Cloud size={22} color={THEME.colors.onPrimary} strokeWidth={2.5} />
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
                      <ActivityIndicator size="small" color={THEME.colors.onPrimary} />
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

          {/* Card 2: Cadangan ke berkas lokal (.kbk) */}
          <Card backgroundColor={THEME.colors.surfacePure} style={styles.sectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconBoxYellow}>
                <HardDrive size={22} color={THEME.colors.onPrimary} strokeWidth={2.5} />
              </View>
              <View style={styles.cardHeaderTextGroup}>
                <Text style={styles.cardTitle}>{t('backup.localTitle')}</Text>
                <Text style={styles.cardSubtitle}>{t('backup.localSub')}</Text>
              </View>
            </View>

            <View style={styles.actionButtonsGroup}>
              <View style={styles.buttonShadowContainer}>
                <View style={styles.buttonShadowLayer} />
                <Pressable
                  style={styles.primaryActionButton}
                  onPress={handleSaveToFile}
                  disabled={fileBusy}
                  accessibilityLabel={t('backup.localSave')}
                >
                  {fileBusy ? (
                    <ActivityIndicator size="small" color={THEME.colors.onPrimary} />
                  ) : (
                    <FileDown size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                  )}
                  <Text style={styles.primaryActionButtonText}>{t('backup.localSave')}</Text>
                </Pressable>
              </View>

              <View style={styles.buttonShadowContainer}>
                <View style={styles.buttonShadowLayer} />
                <Pressable
                  style={styles.secondaryActionButton}
                  onPress={handleRestoreFromFile}
                  disabled={fileBusy}
                  accessibilityLabel={t('backup.localRestore')}
                >
                  <FileUp size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.secondaryActionButtonText}>{t('backup.localRestore')}</Text>
                </Pressable>
              </View>
            </View>
          </Card>

          {/* Card 3: Enkripsi dengan Password */}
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

            {/* Warning Box */}
            <View style={styles.warningBox}>
              <AlertTriangle size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.warningText}>
                {t('backup.lostWarning')}
              </Text>
            </View>
          </Card>

          {/* Card 4: Info penyimpanan */}
          <StorageCard
            lastBackupText={
              lastBackupMeta.timestamp === 0
                ? t('backup.storageLastNone')
                : new Date(lastBackupMeta.timestamp).toLocaleDateString(getLocaleTag(), {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
            }
            showAlert={showAlert}
          />

          {/* Storage Notice Line */}
          <View style={styles.storageNotice}>
            <Info size={16} color={THEME.colors.stoneDeep} strokeWidth={2} />
            <Text style={styles.storageNoticeText}>
              {t('backup.sizeNote')}
            </Text>
          </View>
        </View>
      </ScrollView>

      <PasswordSheet
        visible={pending !== null}
        mode={passwordMode}
        errorMessage={passwordError}
        busy={fileBusy}
        onSubmit={handlePasswordSubmit}
        onClose={() => setPending(null)}
      />
      {alertElement}
    </SafeAreaView>
  );
}

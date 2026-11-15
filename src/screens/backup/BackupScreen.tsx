import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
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
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Card } from '../../components/ui/Card.tsx';
import { styles } from './backup.styles.ts';

type BackupStatus = 'idle' | 'syncing' | 'success';

export default function BackupScreen() {
  const router = useRouter();

  const [backupStatus, setBackupStatus] = useState<BackupStatus>('idle');
  const [encryptionEnabled, setEncryptionEnabled] = useState<boolean>(true);
  const [passwordValue] = useState<string>('••••••••••••');

  const handleBackupNow = () => {
    if (backupStatus !== 'idle') return;

    setBackupStatus('syncing');
    setTimeout(() => {
      setBackupStatus('success');
      setTimeout(() => {
        setBackupStatus('idle');
      }, 2500);
    }, 1500);
  };

  const handleRestore = () => {
    Alert.alert(
      'Pulihkan Data',
      'Apakah kamu yakin ingin memulihkan cadangan dari Google Drive? Data lokal saat ini akan diperbarui.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Pulihkan',
          style: 'default',
          onPress: () => {
            Alert.alert('Sukses', 'Data berhasil dipulihkan dari Google Drive.');
          },
        },
      ]
    );
  };

  const handleChangePassword = () => {
    Alert.alert('Ubah Sandi', 'Fitur pengaturan kata sandi enkripsi baru.');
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
            <View style={styles.emailBadge}>
              <Mail size={16} color={THEME.colors.ink} strokeWidth={2} />
              <Text style={styles.emailText}>Terhubung: raditya.pratama@gmail.com</Text>
            </View>

            {/* Last Backup & Note */}
            <View style={styles.lastBackupBox}>
              <View style={styles.lastBackupTopRow}>
                <Clock size={16} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.lastBackupTitle}>Terakhir: 12 Nov 2026, 2,1 MB</Text>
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
            <Info size={16} color="#57534E" strokeWidth={2} />
            <Text style={styles.storageNoticeText}>
              Biasanya 1-5 MB. Maksimal 25 MB per berkas.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

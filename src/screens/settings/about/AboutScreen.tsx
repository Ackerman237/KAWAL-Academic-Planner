import React, { useEffect, useRef, useState } from 'react';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { INITIAL_VERSION_TAP, registerVersionTap, type VersionTapState } from '../../../domain/developerMode.ts';
import { enableDeveloperMode, isDeveloperModeEnabled } from '../../../data/repositories/developerModeRepo.ts';
import { useTranslation } from 'react-i18next';
import { View, Text, Linking, Alert } from 'react-native';
import { Github, ExternalLink, RefreshCw } from 'lucide-react-native';
import { UpdateModal } from '../../../components/ui/UpdateModal.tsx';
import { UpdateDot } from '../../../components/ui/UpdateDot.tsx';
import { useAppUpdate } from '../../../features/update/index.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { Card, PressableCard } from '../../../components/ui/Card.tsx';
import { KawalLogo } from '../../../components/ui/KawalLogo.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { BRAND } from '../../../config/brand.ts';
import { APP_VERSION } from '../../../config/appVersion.ts';
import { createStyles } from './about.styles.ts';

export default function AboutScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();

  const handleOpenRepo = () => {
    Linking.openURL(BRAND.repoUrl).catch(() => {
      Alert.alert(t('settings.semesterModal.attention', { defaultValue: 'Perhatian' }), t('about.openRepoFailed'));
    });
  };

  const update = useAppUpdate();
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  // Saat layar dibuka, cek diam-diam: bila ada versi baru, baris pembaruan diberi titik merah.
  const { check: checkUpdate } = update;
  useEffect(() => {
    void checkUpdate(true, { silent: true });
  }, [checkUpdate]);

  const tapRef = useRef<VersionTapState>(INITIAL_VERSION_TAP);
  const [devMessage, setDevMessage] = useState<string | null>(null);

  // Ketuk versi beberapa kali berturut-turut untuk membuka mode developer (tes alarm, dll).
  const handleVersionTap = () => {
    if (isDeveloperModeEnabled()) {
      setDevMessage(t('about.devAlready'));
      return;
    }
    const result = registerVersionTap(tapRef.current, Date.now());
    tapRef.current = { count: result.count, lastAt: result.lastAt };
    if (result.unlocked) {
      enableDeveloperMode();
      setDevMessage(t('about.devUnlocked'));
    } else {
      setDevMessage(result.hintRemaining === null ? null : t('about.devTapsLeft', { count: result.hintRemaining }));
    }
  };

  const handleCheckUpdate = async () => {
    if (checking) return;
    if (update.availableTag) {
      update.reopen();
      return;
    }
    setChecking(true);
    setCheckMessage(t('update.check.checking'));
    const status = await update.check(true);
    setChecking(false);
    setCheckMessage(
      status === 'upToDate'
        ? t('update.check.upToDate')
        : status === 'offline'
          ? t('update.check.offline')
          : status === 'error'
            ? t('update.check.error')
            : null,
    );
  };

  return (
    <SettingsPage title={t('settings.about')} subtitle={BRAND.appName}>
      {/* Identitas & Logo Aplikasi */}
      <Card backgroundColor={THEME.colors.surfacePure}>
        <View style={styles.titleRow}>
          <KawalLogo size={54} />
          <View style={styles.titleMeta}>
            <Text style={styles.title}>{BRAND.appName}</Text>
            <Text style={styles.tagline}>{t('about.tagline')}</Text>
          </View>
        </View>
        <Text style={styles.description}>{t('about.description')}</Text>
      </Card>

      {/* Filosofi Nama & Desain */}
      <Card backgroundColor={THEME.colors.surfacePure}>
        <Text style={styles.sectionBadge}>{t('about.philosophyTitle')}</Text>
        <View style={styles.philosophyBlock}>
          <Text style={styles.philosophyHeading}>{t('about.namePhilosophyTitle')}</Text>
          <Text style={styles.philosophyBody}>{t('about.namePhilosophyBody')}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.philosophyBlock}>
          <Text style={styles.philosophyHeading}>{t('about.designPhilosophyTitle')}</Text>
          <Text style={styles.philosophyBody}>{t('about.designPhilosophyBody')}</Text>
        </View>
      </Card>

      {/* Tautan Repositori (Format List) & Versi */}
      <View style={styles.linksSection}>
        <Text style={styles.sectionLabel}>{t('about.linksTitle')}</Text>

        <PressableCard
          backgroundColor={THEME.colors.surfacePure}
          style={styles.repoRowCard}
          onPress={handleOpenRepo}
          accessibilityRole="link"
          accessibilityLabel={t('about.githubLabel')}
        >
          <View style={styles.repoRowLeft}>
            <View style={styles.repoIconBox}>
              <Github size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </View>
            <View style={styles.repoTextCol}>
              <Text style={styles.repoTitle}>{t('about.githubLabel')}</Text>
              <Text style={styles.repoSub} numberOfLines={1}>
                {t('about.githubSub')}
              </Text>
            </View>
          </View>
          <ExternalLink size={16} color={THEME.colors.ink} strokeWidth={2.5} />
        </PressableCard>

        <PressableCard
          backgroundColor={THEME.colors.surfacePure}
          style={styles.repoRowCard}
          onPress={handleCheckUpdate}
          accessibilityRole="button"
          accessibilityLabel={t('update.check.title')}
        >
          <View style={styles.repoRowLeft}>
            <View style={styles.repoIconBox}>
              <RefreshCw size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              {update.availableTag && <UpdateDot />}
            </View>
            <View style={styles.repoTextCol}>
              <Text style={styles.repoTitle}>{t('update.check.title')}</Text>
              <Text style={styles.repoSub} numberOfLines={2}>
                {update.availableTag
                  ? t('update.check.available', { version: update.availableTag })
                  : (checkMessage ?? t('update.check.sub'))}
              </Text>
            </View>
          </View>
        </PressableCard>

        <Pressable style={styles.infoRow} onPress={handleVersionTap} accessibilityLabel={t('about.versionLabel')}>
          <Text style={styles.infoLabel}>{t('about.versionLabel')}</Text>
          <Text style={styles.infoValue}>{APP_VERSION}</Text>
        </Pressable>
        {devMessage && <Text style={styles.infoValue}>{devMessage}</Text>}
      </View>
      <UpdateModal {...update.modalProps} showIgnoreOption={false} />
    </SettingsPage>
  );
}

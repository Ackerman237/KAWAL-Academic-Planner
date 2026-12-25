import React, { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Coffee, Download, Github, Play, RefreshCw } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppLogo } from '../../../components/ui/kawal/AppLogo.tsx';
import { AppMenuRow } from '../../../components/ui/kawal/AppMenuRow.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { BRAND } from '../../../config/brand.ts';
import { APP_VERSION } from '../../../config/appVersion.ts';
import { INITIAL_VERSION_TAP, registerVersionTap, type VersionTapState } from '../../../domain/developerMode.ts';
import { enableDeveloperMode, isDeveloperModeEnabled } from '../../../data/repositories/developerModeRepo.ts';
import { useAppUpdate } from '../../../features/update/useAppUpdate.ts';
import { UpdateSheet } from '../../../features/update/UpdateSheet.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './about.styles.ts';
import { KayoHello } from './components/KayoHello.tsx';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

/** Tanpa alamat, kartu dukungan hanya terlihat di aplikasi uji supaya tempatnya bisa dicek. */
const HAS_SUPPORT = Boolean(BRAND.supportUrl);
const SHOW_SUPPORT = HAS_SUPPORT || __DEV__;

/** Layar Tentang (20:3152). */
export default function AboutScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, about } = useTheme().theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();

  const update = useAppUpdate();
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const { check } = update;
  useEffect(() => {
    void check(true, { silent: true });
  }, [check]);

  const tapRef = useRef<VersionTapState>(INITIAL_VERSION_TAP);
  const [devMessage, setDevMessage] = useState<string | null>(null);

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

  const openLink = (url: string, failed: string) => {
    Linking.openURL(url).catch(() => Alert.alert(t('semesterPage.attention'), failed));
  };

  const checkUpdate = async () => {
    if (checking) return;
    if (update.availableTag) {
      update.openOffer();
      return;
    }
    setChecking(true);
    setCheckMessage(null);
    const status = await check(true);
    setChecking(false);
    if (status === 'offline') setCheckMessage(t('update.check.offline'));
    else if (status === 'error') setCheckMessage(t('update.check.error'));
  };

  const updateSubtitle = () => {
    if (update.info) return t('update.check.available', { version: update.info.version });
    if (checking) return t('update.check.checking');
    return checkMessage ?? t('update.check.sub');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.about')} onBack={() => router.back()} backLabel={t('settings.back')} />

        <View style={styles.identity}>
          <AppLogo />
          <Text style={styles.name}>{BRAND.appName}</Text>
          <Text style={styles.tagline}>{t('about.tagline')}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.description}>{t('about.description')}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('about.namePhilosophyTitle')}</Text>
          <Text style={styles.cardBody}>{t('about.namePhilosophyBody')}</Text>
        </View>

        <View style={styles.card}>
          <KayoHello />
          <Text style={styles.kayoTitle}>{t('about.kayoTitle')}</Text>
          <Text style={styles.kayoSub}>{t('about.kayoSub')}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('about.kayoNameTitle')}</Text>
          <Text style={styles.cardBody}>{t('about.kayoNameBody')}</Text>
          <Text style={styles.cardTitle}>{t('about.kayoFromTitle')}</Text>
          <Text style={styles.cardBody}>{t('about.kayoFromBody')}</Text>
          <Text style={styles.cardTitle}>{t('about.kayoJobTitle')}</Text>
          <Text style={styles.cardBody}>{t('about.kayoJobBody')}</Text>
        </View>

        {SHOW_SUPPORT && (
          <View style={styles.card}>
            <View style={styles.supportHead}>
              <Coffee size={about.supportIcon} strokeWidth={2} color={colors.primary} />
              <Text style={styles.cardTitle}>{t('about.supportTitle')}</Text>
            </View>
            <Text style={styles.supportBody} textBreakStrategy="simple">{t('about.supportBody')}</Text>
            <AppButton
              title={t('about.supportButton')}
              size="md"
              disabled={!HAS_SUPPORT}
              onPress={() => openLink(BRAND.supportUrl, t('about.supportFailed'))}
            />
          </View>
        )}

        <AppMenuRow
          icon={Play}
          title={t('about.replayStory')}
          subtitle={t('about.replayStorySub')}
          onPress={() => router.push('/settings/story' as never)}
        />
        <AppMenuRow
          icon={Github}
          title={t('about.githubLabel')}
          subtitle={t('about.githubSub')}
          onPress={() => openLink(BRAND.repoUrl, t('about.openRepoFailed'))}
        />
        <AppMenuRow
          icon={update.info ? Download : RefreshCw}
          title={t(update.info ? 'update.check.newTitle' : 'update.check.title')}
          subtitle={updateSubtitle()}
          onPress={() => void checkUpdate()}
          dot={update.availableTag !== null}
        />

        <Pressable style={styles.version} onPress={handleVersionTap} accessibilityLabel={t('about.versionLabel')}>
          <Text style={styles.versionLabel}>{t('about.versionLabel')}</Text>
          <Text style={styles.versionValue}>{APP_VERSION}</Text>
        </Pressable>
        {devMessage && <Text style={styles.devMessage}>{devMessage}</Text>}
      </FadeScrollView>

      <UpdateSheet update={update} />
    </SafeAreaView>
  );
}

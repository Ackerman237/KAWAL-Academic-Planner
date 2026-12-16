import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text } from 'react-native';
import { Info } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { Card } from '../../../components/ui/Card.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { BRAND } from '../../../config/brand.ts';
import { APP_VERSION } from '../../../config/appVersion.ts';
import { styles } from './about.styles.ts';

export default function AboutScreen() {
  const { t } = useTranslation();
  return (
    <SettingsPage title={t('settings.about')} subtitle={BRAND.appName}>
      <Card backgroundColor={THEME.colors.surfacePure}>
        <View style={styles.titleRow}>
          <View style={styles.iconBox}>
            <Info size={22} color={THEME.colors.ink} strokeWidth={2.5} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{BRAND.appName}</Text>
            <Text style={styles.tagline}>{t('about.tagline')}</Text>
          </View>
        </View>
        <Text style={styles.description}>{t('about.description')}</Text>
      </Card>

      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>{t('about.versionLabel')}</Text>
        <Text style={styles.infoValue}>{APP_VERSION}</Text>
      </View>
    </SettingsPage>
  );
}

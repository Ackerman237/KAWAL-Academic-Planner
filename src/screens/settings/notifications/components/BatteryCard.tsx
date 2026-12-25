import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { layoutAnimateNext } from '../../../../features/device/motion.ts';
import { openAppSettings, openBatterySettings } from '../../../../services/phoneSettings.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../notifications.styles.ts';

const BRANDS = [
  { id: 'xiaomi', name: 'Xiaomi', tipKey: 'notif.tipXiaomi' },
  { id: 'oppo', name: 'Oppo', tipKey: 'notif.tipOppo' },
  { id: 'vivo', name: 'Vivo', tipKey: 'notif.tipVivo' },
  { id: 'samsung', name: 'Samsung', tipKey: 'notif.tipSamsung' },
] as const;

/** Panduan baterai per merek (24:9933). */
export const BatteryCard: React.FC = () => {
  const styles = useThemedStyles(createStyles);
  const { colors, notif } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [brand, setBrand] = useState<(typeof BRANDS)[number]>(BRANDS[0]);
  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <View style={styles.batteryCard}>
      <Text style={styles.batteryTitle}>{t('notif.batteryTitle')}</Text>
      <Text style={styles.batteryBody}>{t('notif.batteryDesc')}</Text>
      <Pressable
        style={styles.guideToggle}
        onPress={() => {
          layoutAnimateNext();
          setOpen((v) => !v);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Text style={styles.guideLabel}>{t('notif.batteryTipsToggle')}</Text>
        <Chevron size={notif.toggleIcon} color={colors.primary} />
      </Pressable>
      {open && (
        <>
          <View style={styles.brandRow}>
            {BRANDS.map((item) => {
              const selected = item.id === brand.id;
              return (
                <Pressable
                  key={item.id}
                  style={[styles.brand, selected && styles.brandSelected]}
                  onPress={() => setBrand(item)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                >
                  <Text style={[styles.brandLabel, selected && styles.brandLabelSelected]}>{item.name}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.tip}>
            <Text style={styles.tipText}>{t(brand.tipKey)}</Text>
          </View>
        </>
      )}
      <Pressable style={styles.batteryButton} onPress={openBatterySettings} accessibilityRole="button">
        <Text style={styles.batteryButtonLabel}>{t('notif.openBattery')}</Text>
      </Pressable>
      <Pressable style={styles.batteryLink} onPress={openAppSettings} accessibilityRole="button">
        <Text style={styles.batteryLinkLabel}>{t('notif.openAppSettings')}</Text>
      </Pressable>
    </View>
  );
};

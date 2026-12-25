import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlarmClock, Bell, type LucideIcon } from 'lucide-react-native';
import { AppSlider } from '../../../../components/ui/kawal/AppSlider.tsx';
import { VOLUME_STREAMS, volumePercent, type VolumeStream } from '../../../../domain/volume.ts';
import { showToast } from '../../../../features/feedback/toast.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../alarmSound.styles.ts';
import { useDeviceVolumes } from '../useDeviceVolumes.ts';

const ICONS: Record<VolumeStream, LucideIcon> = { alarm: AlarmClock, notification: Bell };

/** Volume alarm dan notifikasi milik HP. */
export function VolumeCard() {
  const styles = useThemedStyles(createStyles);
  const { colors, alarm } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { volumes, change } = useDeviceVolumes(() => showToast(t('alarmSound.volumeBlocked'), 'alert'));

  if (!volumes) return null;
  return (
    <>
      <Text style={[styles.section, styles.sectionNext]}>{t('alarmSound.volumeSection')}</Text>
      <View style={styles.box}>
        {VOLUME_STREAMS.map((stream, index) => {
          const Icon = ICONS[stream];
          const title = t(`alarmSound.volume.${stream}`);
          return (
            <View key={stream}>
              {index > 0 && <View style={[styles.divider, styles.deviceDivider]} />}
              <View style={styles.volumeRow}>
                <View style={styles.deviceTile}>
                  <Icon size={alarm.deviceTileIcon} color={colors.primary} />
                </View>
                <View style={styles.volumeBody}>
                  <View style={styles.volumeHead}>
                    <Text style={styles.optionTitle}>{title}</Text>
                    <Text style={styles.optionSub}>{volumePercent(volumes[stream])}%</Text>
                  </View>
                  <AppSlider {...volumes[stream]} label={title} onChange={(value) => void change(stream, value)} />
                </View>
              </View>
            </View>
          );
        })}
      </View>
      {volumes.silenced && <Text style={styles.volumeNote}>{t('alarmSound.volumeSilenced')}</Text>}
    </>
  );
}

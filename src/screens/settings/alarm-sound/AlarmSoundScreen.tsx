import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FolderOpen, Music, Smartphone, Bell, ChevronDown, ChevronUp } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { layoutAnimateNext } from '../../../features/device/motion.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { PressableCard } from '../../../components/ui/Card.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import {
  DEFAULT_ALARM_SOUND,
  KAWAL_ALARM_SOUND_IDS,
  customSoundErrorKey,
  isSameAlarmSound,
  type AlarmSoundChoice,
} from '../../../domain/alarmSound.ts';
import { getAlarmSoundPreference, setAlarmSoundPreference } from '../../../data/repositories/alarmSoundRepo.ts';
import {
  pickCustomSound,
  pickSystemRingtone,
  previewNativeAlarm,
  previewNativeSound,
  stopNativeSoundPreview,
  syncNativeAlarmSound,
} from '../../../services/nativeAlarm.ts';
import { createStyles } from './alarmSound.styles.ts';

export default function AlarmSoundScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const [choice, setChoice] = useState<AlarmSoundChoice>(() => getAlarmSoundPreference());
  const iconProps = { size: 20, color: THEME.colors.ink, strokeWidth: 2.5 } as const;

  // Samakan sisi native dengan pilihan tersimpan (mis. setelah data dipulihkan dari backup),
  // dan hentikan contoh suara saat layar ditinggalkan.
  useEffect(() => {
    void syncNativeAlarmSound(getAlarmSoundPreference());
    return () => void stopNativeSoundPreview();
  }, []);

  /** Simpan pilihan (lokal + native, karena alarm bisa berbunyi saat app tertutup) lalu putar contohnya. */
  const apply = async (next: AlarmSoundChoice) => {
    setAlarmSoundPreference(next);
    setChoice(next);
    await syncNativeAlarmSound(next);
    void previewNativeSound(next);
  };

  const handlePickRingtone = async () => {
    const picked = await pickSystemRingtone(choice.source === 'ringtone' ? choice.value : '');
    if (!picked) return;
    await apply({ source: 'ringtone', value: picked.uri, label: picked.title || undefined });
  };

  const handlePickCustom = async () => {
    const pick = await pickCustomSound();
    if (pick.status === 'cancelled') return;
    const errorKey = customSoundErrorKey(pick.status);
    if (errorKey || !pick.uri) {
      showAlert({
        title: t('notif.customTooLargeTitle'),
        message: t(errorKey ?? 'notif.customUnreadable'),
        variant: 'warning',
      });
      return;
    }
    await apply({ source: 'custom', value: pick.uri, label: pick.title || undefined });
  };

  const isSelected = (candidate: AlarmSoundChoice) => isSameAlarmSound(choice, candidate);
  const [isKawalOpen, setIsKawalOpen] = useState(choice.source === 'kawal');
  const activeKawalTitle =
    choice.source === 'kawal'
      ? t(`alarmSound.kawal.${choice.value}.title`)
      : t('alarmSound.kawalToggleSub');

  return (
    <SettingsPage title={t('settings.alarmSound')} subtitle={t('settings.alarmSoundSub')} overlay={alertElement}>
      {/* Pratinjau: ketuk untuk melihat layar alarm penuh dengan suara yang sedang dipilih. */}
      <PressableCard
        backgroundColor={THEME.colors.tintYellow}
        onPress={() => {
          void stopNativeSoundPreview();
          void previewNativeAlarm(choice);
        }}
        accessibilityRole="button"
        accessibilityLabel={t('alarmSound.previewHint')}
        style={styles.previewCard}
      >
        <Text style={styles.previewTime}>{t('alarmSound.previewTime')}</Text>
        <View style={styles.previewInner}>
          <Text style={styles.previewTitle}>{t('notif.previewTitle')}</Text>
        </View>
        <Text style={styles.previewHint}>{t('alarmSound.previewHint')}</Text>
      </PressableCard>

      <Text style={styles.sectionLabel}>{t('alarmSound.soundSection')}</Text>
      <View style={styles.group}>
        <OptionCard
          title={t('alarmSound.system')}
          subtitle={t('alarmSound.systemSub')}
          icon={<Smartphone {...iconProps} />}
          selected={isSelected(DEFAULT_ALARM_SOUND)}
          onPress={() => void apply(DEFAULT_ALARM_SOUND)}
        />
      </View>

      <Pressable
        onPress={() => {
          layoutAnimateNext();
          setIsKawalOpen((prev) => !prev);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: isKawalOpen }}
        style={[styles.kawalAccordionHeader, choice.source === 'kawal' && styles.kawalAccordionActive]}
      >
        <View style={styles.kawalAccordionLeft}>
          <Music {...iconProps} />
          <View style={styles.kawalAccordionText}>
            <Text style={styles.sectionLabel}>{t('alarmSound.kawalSection')}</Text>
            <Text style={styles.kawalAccordionSub}>{activeKawalTitle}</Text>
          </View>
        </View>
        {isKawalOpen ? (
          <ChevronUp size={18} color={THEME.colors.ink} strokeWidth={2.5} />
        ) : (
          <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
        )}
      </Pressable>
      {isKawalOpen && (
        <View style={styles.group}>
          {KAWAL_ALARM_SOUND_IDS.map((id) => (
            <OptionCard
              key={id}
              title={t(`alarmSound.kawal.${id}.title`)}
              subtitle={t(`alarmSound.kawal.${id}.sub`)}
              icon={<Music {...iconProps} />}
              selected={isSelected({ source: 'kawal', value: id })}
              onPress={() => void apply({ source: 'kawal', value: id })}
            />
          ))}
        </View>
      )}

      <Text style={styles.sectionLabel}>{t('alarmSound.deviceSection')}</Text>
      <View style={styles.group}>
        <OptionCard
          title={t('alarmSound.ringtone')}
          subtitle={choice.source === 'ringtone' && choice.label ? choice.label : t('alarmSound.ringtoneSub')}
          icon={<Bell {...iconProps} />}
          selected={choice.source === 'ringtone'}
          onPress={() => void handlePickRingtone()}
        />
        <OptionCard
          title={t('alarmSound.custom')}
          subtitle={choice.source === 'custom' && choice.label ? choice.label : t('alarmSound.customSub')}
          icon={<FolderOpen {...iconProps} />}
          selected={choice.source === 'custom'}
          onPress={() => void handlePickCustom()}
        />
      </View>
    </SettingsPage>
  );
}

import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Bell, Check, ChevronRight, File, Play, Smartphone, type LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import {
  KAWAL_ALARM_SOUND_IDS,
  SYSTEM_ALARM_SOUND,
  customSoundErrorKey,
  isSameAlarmSound,
  type AlarmSoundChoice,
} from '../../../domain/alarmSound.ts';
import { getAlarmSoundPreference, setAlarmSoundPreference } from '../../../data/repositories/alarmSoundRepo.ts';
import { layoutAnimateNext } from '../../../features/device/motion.ts';
import {
  pickCustomSound,
  pickSystemRingtone,
  previewNativeAlarm,
  syncNativeAlarmSound,
} from '../../../services/nativeAlarm.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { SoundPlayButton } from './components/SoundPlayButton.tsx';
import { VolumeCard } from './components/VolumeCard.tsx';
import { useSoundPreview } from './useSoundPreview.ts';
import { createStyles } from './alarmSound.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

/** Layar Nada & Layar Alarm (24:9742). */
export default function AlarmSoundScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, alarm } = useTheme().theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const [choice, setChoice] = useState<AlarmSoundChoice>(() => getAlarmSoundPreference());
  const [kawalOpen, setKawalOpen] = useState(choice.source === 'kawal');
  const preview = useSoundPreview();
  const [soundError, setSoundError] = useState<string | null>(null);

  useEffect(() => {
    void syncNativeAlarmSound(getAlarmSoundPreference());
  }, []);

  const apply = async (next: AlarmSoundChoice, restart = false) => {
    setAlarmSoundPreference(next);
    setChoice(next);
    await syncNativeAlarmSound(next);
    if (restart) void preview.play(next);
    else if (!preview.isPlaying(next)) void preview.toggle(next);
  };

  const pickRingtone = async () => {
    const picked = await pickSystemRingtone(choice.source === 'ringtone' ? choice.value : '');
    if (!picked) return;
    await apply({ source: 'ringtone', value: picked.uri, label: picked.title || undefined }, true);
  };

  const pickFile = async () => {
    const pick = await pickCustomSound();
    if (pick.status === 'cancelled') return;
    const errorKey = customSoundErrorKey(pick.status);
    if (errorKey || !pick.uri) {
      setSoundError(t(errorKey ?? 'notif.customUnreadable'));
      return;
    }
    await apply({ source: 'custom', value: pick.uri, label: pick.title || undefined }, true);
  };

  const devices: { key: string; icon: LucideIcon; title: string; sub: string; selected: boolean; onPress: () => void }[] = [
    {
      key: 'system',
      icon: Smartphone,
      title: t('alarmSound.system'),
      sub: t('alarmSound.systemSub'),
      selected: isSameAlarmSound(choice, SYSTEM_ALARM_SOUND),
      onPress: () => void apply(SYSTEM_ALARM_SOUND),
    },
    {
      key: 'ringtone',
      icon: Bell,
      title: t('alarmSound.ringtone'),
      sub: choice.source === 'ringtone' && choice.label ? choice.label : t('alarmSound.ringtoneSub'),
      selected: choice.source === 'ringtone',
      onPress: () => void pickRingtone(),
    },
    {
      key: 'custom',
      icon: File,
      title: t('alarmSound.custom'),
      sub: choice.source === 'custom' && choice.label ? choice.label : t('alarmSound.customSub'),
      selected: choice.source === 'custom',
      onPress: () => void pickFile(),
    },
  ];

  const playButton = (option: AlarmSoundChoice, name: string) => {
    const playing = preview.isPlaying(option);
    return (
      <SoundPlayButton
        playing={playing}
        label={t(playing ? 'alarmSound.pauseLabel' : 'alarmSound.playLabel', { name })}
        onPress={() => void preview.toggle(option)}
      />
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.alarmSound')} onBack={() => router.back()} backLabel={t('settings.back')} />

        <Pressable
          style={styles.preview}
          onPress={() => {
            preview.stop();
            void previewNativeAlarm(choice);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('alarmSound.previewHint')}
        >
          <Text style={styles.previewTime}>{t('alarmSound.previewTime')}</Text>
          <Text style={styles.previewTitle}>{t('notif.previewTitle')}</Text>
          <Text style={styles.previewHint}>{t('alarmSound.previewHint')}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t('notif.previewBadge')}</Text>
          </View>
          <View style={styles.previewPlay}>
            <Play size={alarm.playIcon} color={alarm.screen.bg} />
          </View>
        </Pressable>

        <Text style={[styles.section, styles.sectionFirst]}>{t('alarmSound.kawalSection')}</Text>
        <Pressable
          style={[styles.box, styles.switchBox]}
          onPress={() => {
            layoutAnimateNext();
            setKawalOpen((v) => !v);
          }}
          accessibilityRole="switch"
          accessibilityState={{ checked: kawalOpen }}
        >
          <View style={styles.switchTexts}>
            <Text style={styles.switchTitle}>{t('alarmSound.kawalToggleSub')}</Text>
            <Text style={styles.switchSub}>{t('alarmSound.kawalPickHint')}</Text>
          </View>
          <AppSwitch value={kawalOpen} />
        </Pressable>

        {kawalOpen && (
          <View style={[styles.box, styles.list]}>
            {KAWAL_ALARM_SOUND_IDS.map((id, index) => {
              const option: AlarmSoundChoice = { source: 'kawal', value: id };
              const selected = isSameAlarmSound(choice, option);
              const name = t(`alarmSound.kawal.${id}.title`);
              return (
                <View key={id}>
                  {index > 0 && <View style={styles.divider} />}
                  <View style={styles.option}>
                    <Pressable
                      style={styles.optionMain}
                      onPress={() => void apply(option)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                    >
                      <View style={[styles.radio, selected && styles.radioSelected]}>
                        {selected && <Check size={alarm.radioIcon} color={colors.onPrimary} strokeWidth={3} />}
                      </View>
                      <View style={styles.optionTexts}>
                        <Text style={styles.optionTitle}>{name}</Text>
                        <Text style={styles.optionSub}>{t(`alarmSound.kawal.${id}.sub`)}</Text>
                      </View>
                    </Pressable>
                    {playButton(option, name)}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <Text style={[styles.section, styles.sectionNext]}>{t('alarmSound.deviceSection')}</Text>
        <View style={styles.box}>
          {devices.map(({ key, icon: Icon, title, sub, selected, onPress }, index) => (
            <View key={key}>
              {index > 0 && <View style={[styles.divider, styles.deviceDivider]} />}
              <View style={styles.deviceRow}>
                <Pressable
                  style={styles.device}
                  onPress={onPress}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                >
                  <View style={styles.deviceTile}>
                    <Icon size={alarm.deviceTileIcon} color={colors.primary} />
                  </View>
                  <View style={styles.optionTexts}>
                    <Text style={styles.optionTitle}>{title}</Text>
                    <Text style={styles.optionSub} numberOfLines={1}>
                      {sub}
                    </Text>
                  </View>
                  {selected ? (
                    <Check size={alarm.chevron} color={colors.primary} strokeWidth={3} />
                  ) : (
                    <ChevronRight size={alarm.chevron} color={colors.textMuted} />
                  )}
                </Pressable>
                {selected && <View style={styles.devicePlay}>{playButton(choice, title)}</View>}
              </View>
            </View>
          ))}
        </View>

        <VolumeCard />
      </FadeScrollView>

      <AppDialog
        visible={soundError !== null}
        onClose={() => setSoundError(null)}
        closeLabel={t('update.ok')}
        title={t('notif.customTooLargeTitle')}
        message={soundError ?? ''}
      >
        <AppButton title={t('update.ok')} size="md" onPress={() => setSoundError(null)} />
      </AppDialog>
    </SafeAreaView>
  );
}

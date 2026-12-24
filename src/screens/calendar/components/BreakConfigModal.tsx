import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Coffee, X } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
import { AppTimePair } from '../../../components/ui/kawal/AppTimePair.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime } from '../../../domain/time.ts';
import { BREAK_PRESETS, isBreakPreset } from '../../../domain/breakLabels.ts';
import { breakTimeError } from '../../../domain/breakTimes.ts';
import {
  getBreakSettings,
  setBreakSettings,
  type BreakSettings,
} from '../../../data/repositories/breakSettingsRepo.ts';
import { createStyles } from './breakConfig.styles.ts';

export interface BreakConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

/** Lembar "Pengaturan Jeda Istirahat" (26:12623, galat 26:12849, nonaktif 26:13076). */
export const BreakConfigModal: React.FC<BreakConfigModalProps> = ({ visible, onClose, onUpdated }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, breakSheet, session } = theme.kawal;
  const { t } = useTranslation();
  const [settings, setSettings] = useState<BreakSettings>(() => getBreakSettings());
  const [customLabel, setCustomLabel] = useState(isBreakPreset(settings.label) ? '' : settings.label);
  const [error, setError] = useState<'regular' | 'friday' | null>(null);

  useEffect(() => {
    if (!visible) return;
    const latest = getBreakSettings();
    setSettings(latest);
    setCustomLabel(isBreakPreset(latest.label) ? '' : latest.label);
    setError(null);
  }, [visible]);

  const update = (patch: Partial<BreakSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setError(null);
  };

  // Keadaan nonaktif tidak punya tombol simpan, jadi sakelar utama langsung tersimpan.
  const toggleEnabled = () => {
    const enabled = !settings.enabled;
    setBreakSettings({ ...getBreakSettings(), enabled });
    update({ enabled });
    onUpdated();
  };

  const handleSave = () => {
    const invalid = breakTimeError(settings);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBreakSettings({ ...settings, label: customLabel.trim() || settings.label });
    onUpdated();
    onClose();
  };

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('session.closeA11y')}
      title={t('breakCfg.title')}
      titleStyle={styles.title}
      bodyStyle={styles.body}
      headerRight={
        <Pressable
          style={styles.close}
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('session.closeA11y')}
        >
          <X size={session.closeIcon} color={colors.textMuted} />
        </Pressable>
      }
      footer={
        settings.enabled ? (
          <AppButton title={t('breakCfg.save')} size="sm" onPress={handleSave} style={styles.save} />
        ) : undefined
      }
    >
      <Text style={styles.desc}>{t('breakCfg.desc')}</Text>

      <Pressable
        style={styles.card}
        onPress={toggleEnabled}
        accessibilityRole="switch"
        accessibilityState={{ checked: settings.enabled }}
      >
        <View style={styles.tile}>
          <Coffee size={breakSheet.tileIcon} color={colors.primary} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.cardTitle}>{t('breakCfg.toggleLabel')}</Text>
          <Text style={styles.sub}>
            {settings.enabled
              ? t('breakCfg.activeSub', {
                  start: formatMinutesToTime(settings.startMin),
                  end: formatMinutesToTime(settings.endMin),
                })
              : t('breakCfg.inactiveSub')}
          </Text>
        </View>
        <AppSwitch value={settings.enabled} />
      </Pressable>

      {settings.enabled && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('breakCfg.regularHeader')}</Text>
            <AppTimePair
              startMin={settings.startMin}
              endMin={settings.endMin}
              onStart={(startMin) => update({ startMin })}
              onEnd={(endMin) => update({ endMin })}
              startLabel={t('breakCfg.start')}
              endLabel={t('breakCfg.end')}
              error={error === 'regular' ? t('breakCfg.errRegular') : undefined}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('breakCfg.fridayHeader')}</Text>
            <Pressable
              style={styles.fridayCard}
              onPress={() => update({ fridaySpecialEnabled: !settings.fridaySpecialEnabled })}
              accessibilityRole="switch"
              accessibilityState={{ checked: settings.fridaySpecialEnabled }}
            >
              <View style={styles.texts}>
                <Text style={styles.cardTitle}>{t('breakCfg.fridayToggle')}</Text>
                <Text style={styles.sub}>{t('breakCfg.fridaySub')}</Text>
              </View>
              <AppSwitch value={settings.fridaySpecialEnabled} />
            </Pressable>
            {settings.fridaySpecialEnabled && (
              <View style={styles.fridayTimes}>
                <AppTimePair
                  startMin={settings.fridayStartMin}
                  endMin={settings.fridayEndMin}
                  onStart={(fridayStartMin) => update({ fridayStartMin })}
                  onEnd={(fridayEndMin) => update({ fridayEndMin })}
                  startLabel={t('breakCfg.fridayStart')}
                  endLabel={t('breakCfg.fridayEnd')}
                  error={error === 'friday' ? t('breakCfg.errFriday') : undefined}
                />
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('breakCfg.labelHeader')}</Text>
            <View style={styles.chips}>
              {BREAK_PRESETS.map(({ stored, key }) => {
                const selected = settings.label === stored && !customLabel;
                return (
                  <Pressable
                    key={stored}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => {
                      update({ label: stored });
                      setCustomLabel('');
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t(key)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={styles.input}
              placeholder={t('breakCfg.customPlaceholder')}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t('breakCfg.customPlaceholder')}
              value={customLabel}
              numberOfLines={1}
              onChangeText={(value) => {
                setCustomLabel(value);
                if (value) update({ label: value });
              }}
            />
          </View>
        </>
      )}
    </AppSheet>
  );
};

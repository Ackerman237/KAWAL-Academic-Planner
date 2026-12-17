import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Volume2, VolumeX } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import { getSoundPackPreference, setSoundPackPreference } from '../../../data/repositories/soundRepo.ts';
import { SOUND_PACK_IDS, type SoundPackId } from '../../../domain/sound.ts';
import { playSoundFromPack } from '../../../features/sound/soundEngine.ts';

const ICON_PROPS = { size: 20, color: THEME.colors.ink, strokeWidth: 2.5 } as const;

export default function SoundScreen() {
  const { t } = useTranslation();
  const [pack, setPack] = useState<SoundPackId>(() => getSoundPackPreference());

  return (
    <SettingsPage title={t('settings.sound')} subtitle={t('settings.soundSub')}>
      {SOUND_PACK_IDS.map((id) => (
        <OptionCard
          key={id}
          title={t(`sound.${id}`)}
          subtitle={t(`sound.${id}Sub`)}
          icon={id === 'off' ? <VolumeX {...ICON_PROPS} /> : <Volume2 {...ICON_PROPS} />}
          selected={pack === id}
          onPress={() => {
            setSoundPackPreference(id);
            setPack(id);
            // Contoh suara dari paket yang baru dipilih.
            playSoundFromPack(id, 'tap');
          }}
        />
      ))}
    </SettingsPage>
  );
}

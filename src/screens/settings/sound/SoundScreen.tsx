import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppOptionPage } from '../../../components/ui/kawal/AppOptionPage.tsx';
import { getSoundPackPreference, setSoundPackPreference } from '../../../data/repositories/soundRepo.ts';
import { SOUND_PACK_IDS, type SoundPackId } from '../../../domain/sound.ts';
import { playSoundFromPack, warmUpSounds } from '../../../features/sound/soundEngine.ts';

export default function SoundScreen() {
  const { t } = useTranslation();
  const [pack, setPack] = useState<SoundPackId>(() => getSoundPackPreference());

  return (
    <AppOptionPage
      title={t('settings.sound')}
      intro={t('settings.soundSub')}
      options={SOUND_PACK_IDS.map((key) => ({ key, title: t(`sound.${key}`), subtitle: t(`sound.${key}Sub`) }))}
      selected={pack}
      onSelect={(id) => {
        setSoundPackPreference(id);
        setPack(id);
        warmUpSounds(id);
        playSoundFromPack(id, 'tap');
      }}
    />
  );
}

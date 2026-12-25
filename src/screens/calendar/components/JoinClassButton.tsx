import React from 'react';
import { Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Video } from 'lucide-react-native';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { useTheme } from '../../../theme/ThemeProvider.tsx';
import type { CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { isOnlineRoom } from '../../../domain/session.ts';

/** Tautan kelas online pertemuan ini, bila masih berlaku. */
export function joinLinkOf(occurrence: CalendarOccurrence): string | undefined {
  if (occurrence.isCancelled || !isOnlineRoom(occurrence.room)) return undefined;
  return occurrence.exceptionLink;
}

/** Membuka tautan di aplikasinya (Meet, Zoom) atau peramban. */
export function JoinClassButton({ url }: { url: string }) {
  const { colors, session } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const open = () => {
    Linking.openURL(url).catch(() => showAlert({ title: t('session.join'), message: t('meetings.linkOpenFailed') }));
  };
  return (
    <>
      <AppButton
        title={t('session.join')}
        icon={<Video size={session.modeIcon} strokeWidth={2.2} color={colors.onPrimary} />}
        onPress={open}
      />
      {alertElement}
    </>
  );
}

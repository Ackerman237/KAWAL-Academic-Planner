import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CirclePlay, Link as LinkIcon } from 'lucide-react-native';
import { AppField } from '../../components/ui/kawal/index.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { saveMeetingLinkToDb } from '../../data/repositories/meetingsRepo.ts';
import { linkSource, normalizeLink } from '../../domain/meetings.ts';
import { uniqueId } from '../../features/meetings/files.ts';
import { MeetingFormFrame } from './components/MeetingFormFrame.tsx';
import { useMeeting } from './useMeeting.ts';
import { createStyles } from './meetings.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

/** Tambah atau ubah tautan (41:1573). */
export function MeetingLinkScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, meeting: layout } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { linkId } = useLocalSearchParams<{ linkId?: string }>();
  const { item, content } = useMeeting();
  const [existing] = useState(() => content.links.find((link) => link.id === linkId));
  const [url, setUrl] = useState(existing?.url ?? '');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [error, setError] = useState<string>();
  if (!item) return null;

  const address = normalizeLink(url);
  const source = address ? linkSource(address) : null;
  const SourceIcon = source?.kind === 'youtube' ? CirclePlay : LinkIcon;

  return (
    <MeetingFormFrame
      title={t(existing ? 'meetings.editLink' : 'meetings.addLink')}
      saveLabel={t('meetings.saveLink')}
      savedToast={t(existing ? 'toast.changes' : 'meetings.linkSaved')}
      isDirty={url.trim() !== (existing?.url ?? '') || title.trim() !== (existing?.title ?? '')}
      onSave={() => {
        if (!address) {
          setError(t(url.trim() ? 'meetings.linkInvalid' : 'meetings.linkRequired'));
          return false;
        }
        saveMeetingLinkToDb(item, {
          id: existing?.id ?? uniqueId('link'),
          meetingId: item.id,
          url: address,
          title: title.trim() || undefined,
          createdAt: existing?.createdAt ?? Date.now(),
        });
        return true;
      }}
    >
      <FadeScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppField
          label={t('meetings.linkField')}
          value={url}
          onChangeText={(text) => {
            setError(undefined);
            setUrl(text);
          }}
          placeholder="https://"
          error={error}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          inputMode="url"
          importantForAutofill="no"
        />
        {source && (
          <View style={styles.source} accessible accessibilityLabel={`${source.label}, ${t('meetings.detected')}`}>
            <View style={styles.sourceTile}>
              <SourceIcon size={layout.sourceIcon} strokeWidth={2} color={colors.primary} />
            </View>
            <View style={styles.rowTexts}>
              <Text style={styles.rowTitle} numberOfLines={1}>{source.label}</Text>
              <Text style={styles.sourceHint}>{t('meetings.detected')}</Text>
            </View>
          </View>
        )}
        <AppField
          label={t('meetings.linkTitleField')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('meetings.linkTitlePh')}
          importantForAutofill="no"
        />
      </FadeScrollView>
    </MeetingFormFrame>
  );
}

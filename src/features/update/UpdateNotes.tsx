import React from 'react';
import { Text, View, type StyleProp, type TextStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import { groupReleaseNotes, type ReleaseNote } from '../../domain/appUpdate.ts';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { createStyles } from './update.styles.ts';

export const UpdateNotes: React.FC<{ notes: ReleaseNote[]; textStyle: StyleProp<TextStyle> }> = ({
  notes,
  textStyle,
}) => {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  if (notes.length === 0) return <Text style={textStyle}>{t('update.noNotes')}</Text>;
  return (
    <>
      {groupReleaseNotes(notes).map((group, g) => (
        <React.Fragment key={`${g}-${group.kind ?? 'plain'}`}>
          {group.kind && <Text style={styles.noteKind}>{t(`update.kinds.${group.kind}`)}</Text>}
          {group.notes.map((note, i) => (
            <View key={`${i}-${note.text.slice(0, 12)}`} style={styles.noteRow}>
              <View style={styles.bullet} />
              <Text style={[textStyle, styles.noteText]}>
                {note.title && <Text style={styles.noteTitle}>{`${note.title}: `}</Text>}
                {note.text}
              </Text>
            </View>
          ))}
        </React.Fragment>
      ))}
    </>
  );
};

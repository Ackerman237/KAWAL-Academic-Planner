import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Camera, FileUp, Image as ImageIcon, Link, NotebookPen, SquareCheck, type LucideIcon } from 'lucide-react-native';
import { AppSheet } from '../../../components/ui/kawal/index.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { ItemRow } from './ItemRow.tsx';
import { createStyles } from '../meetings.styles.ts';

export type AddChoice = 'note' | 'document' | 'camera' | 'gallery' | 'link' | 'task';

const OPTIONS: { choice: AddChoice | 'photo'; icon: LucideIcon; title: string; sub: string }[] = [
  { choice: 'note', icon: NotebookPen, title: 'meetings.note', sub: 'meetings.noteSub' },
  { choice: 'document', icon: FileUp, title: 'meetings.addFile', sub: 'meetings.addFileSub' },
  { choice: 'photo', icon: Camera, title: 'meetings.photo', sub: 'meetings.addPhotoSub' },
  { choice: 'link', icon: Link, title: 'meetings.link', sub: 'meetings.addLinkSub' },
  { choice: 'task', icon: SquareCheck, title: 'meetings.task', sub: 'meetings.addTaskSub' },
];

const PHOTO_OPTIONS: typeof OPTIONS = [
  { choice: 'camera', icon: Camera, title: 'profile.takePhoto', sub: 'profile.takePhotoSub' },
  { choice: 'gallery', icon: ImageIcon, title: 'profile.gallery', sub: 'profile.gallerySub' },
];

interface AddSheetProps {
  visible: boolean;
  onClose: () => void;
  onChoose: (choice: AddChoice) => void;
}

/** Lembar "Tambah ke pertemuan" (41:1316); "Foto" membuka pilihan kamera atau galeri. */
export function AddSheet({ visible, onClose, onChoose }: AddSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [photo, setPhoto] = useState(false);
  const chosen = useRef<AddChoice | null>(null);

  useEffect(() => {
    if (!visible) return;
    setPhoto(false);
    chosen.current = null;
  }, [visible]);

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      // Pemilih file dan layar baru dibuka setelah lembar benar-benar tertutup.
      onClosed={() => {
        const choice = chosen.current;
        chosen.current = null;
        if (choice) onChoose(choice);
      }}
      closeLabel={t('actions.cancel')}
      title={t(photo ? 'meetings.photo' : 'meetings.addTo')}
      titleStyle={styles.sheetTitle}
    >
      <View style={styles.sheetOptions}>
        {(photo ? PHOTO_OPTIONS : OPTIONS).map(({ choice, icon, title, sub }) => (
          <ItemRow
            key={choice}
            icon={icon}
            title={t(title)}
            subtitle={t(sub)}
            onPress={() => {
              if (choice === 'photo') return setPhoto(true);
              chosen.current = choice;
              onClose();
            }}
          />
        ))}
        <Text style={styles.sheetNote}>{t('meetings.storageNote')}</Text>
      </View>
    </AppSheet>
  );
}

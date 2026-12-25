import React, { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, CirclePlay, ExternalLink, Link as LinkIcon, Pencil, Star, Trash2 } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton, AppChip, AppDialog, AppSheet } from '../../components/ui/kawal/index.ts';
import { AppDetailBar } from '../../components/ui/kawal/AppDetailBar.tsx';
import { AppKayoEmpty } from '../../components/ui/kawal/AppKayo.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { deleteMeetingLinkInDb, saveMeetingToDb, type MeetingPatch } from '../../data/repositories/meetingsRepo.ts';
import { toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { linkSource } from '../../domain/meetings.ts';
import { formatBytes } from '../../domain/storageInfo.ts';
import { formatDateIndoDay, formatMinutesToTime, localDateStr } from '../../domain/time.ts';
import type { MeetingFile, MeetingLink, Task } from '../../domain/types.ts';
import {
  attachFile,
  openFile,
  pickFile,
  removeFile,
  retryFile,
  useCopyProgress,
  type CopyResult,
} from '../../features/meetings/files.ts';
import { showToast } from '../../features/feedback/toast.ts';
import { DetailTaskCard } from '../course-detail/components/DetailTaskCard.tsx';
import { TaskDetailModal } from '../tasks/TaskDetailModal.tsx';
import { AddSheet, type AddChoice } from './components/AddSheet.tsx';
import { EmptyMeetings } from './components/EmptyMeetings.tsx';
import { FileRow } from './components/FileRow.tsx';
import { ItemRow } from './components/ItemRow.tsx';
import { linkTexts, meetingName, savedFiles, shortDate } from './meetingText.ts';
import { useGoBack, useMeeting } from './useMeeting.ts';
import { createStyles } from './meetings.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

type Attachment = { type: 'link'; link: MeetingLink } | { type: 'file'; file: MeetingFile };

const attachmentName = (target: Attachment) =>
  target.type === 'link' ? linkTexts(target.link).title : target.file.name;

/** Detail pertemuan (40:1176, kosong 41:1576, file disalin/gagal 41:1694, penyimpanan penuh 41:1780). */
export function MeetingDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, meeting: layout } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = useGoBack();
  const { showAlert, alertElement } = useKawalAlert();
  const { data, item, content, refresh } = useMeeting();
  const progress = useCopyProgress();

  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState<Attachment | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [removing, setRemoving] = useState<Attachment | null>(null);
  const [full, setFull] = useState<{ name: string; size?: number; retry: () => void } | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  if (!data || !item) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.detail}>
          <AppDetailBar title={t('meetings.detailTitle')} onBack={goBack} backLabel={t('actions.back')} />
          <View style={styles.empty}>
            <AppKayoEmpty mood="calm" item="magnifier" />
            <Text style={styles.emptyBody}>{t('meetings.notFound')}</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const { course } = data;
  const { meeting } = item;
  const { links, files, tasks } = content;
  const params = { id: item.id, courseId: course.id };
  const isEmpty = !meeting?.notes && links.length + files.length + tasks.length === 0;

  const attempt = (change: () => void): boolean => {
    try {
      change();
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message ?? '' });
      return false;
    }
    refresh();
    return true;
  };

  const save = (patch: MeetingPatch) => attempt(() => saveMeetingToDb(item, patch));

  const finishCopy = (copying: Promise<CopyResult>, file: { name: string; size?: number }, retry: () => void) =>
    copying
      .then((result) => {
        refresh();
        if (result === 'full') setFull({ name: file.name, size: file.size, retry });
      })
      .catch((err: any) => showAlert({ title: t('tasks.saveFailed'), message: err?.message ?? '' }));

  const addFile = async (source: 'document' | 'camera' | 'gallery') => {
    const now = new Date();
    const time = formatMinutesToTime(now.getHours() * 60 + now.getMinutes()).replace(':', '.');
    try {
      const picked = await pickFile(source, `${t('meetings.photo')} ${shortDate(localDateStr(now.getTime()))} ${time}`);
      if (picked === 'cancelled') return;
      if (picked === 'denied') return showToast(t('profile.cameraDenied'), 'alert');
      const start = () => void finishCopy(attachFile(item, picked, refresh), picked, start);
      start();
    } catch {
      showToast(t('meetings.pickFailed'), 'alert');
    }
  };

  const choose = (choice: AddChoice) => {
    if (choice === 'note') router.push({ pathname: '/meeting/note', params });
    else if (choice === 'link') router.push({ pathname: '/meeting/link', params });
    else if (choice === 'task') router.push({ pathname: '/meeting/task', params });
    else void addFile(choice);
  };

  const openLink = (link: MeetingLink) => {
    Linking.openURL(link.url).catch(() => showToast(t('meetings.linkOpenFailed'), 'alert'));
  };

  const open = async (file: MeetingFile) => {
    if (!(await openFile(file))) showToast(t('meetings.fileOpenFailed'), 'alert');
  };

  const retry = (file: MeetingFile) => {
    void finishCopy(retryFile(file), file, () => {
      // Barisnya sudah dihapus saat penyimpanan penuh, jadi dibuat ulang.
      const { name, mime, size, uri } = file;
      const start = () => void finishCopy(attachFile(item, { name, mime, size, uri }, refresh), file, start);
      start();
    });
    refresh();
  };

  const confirmRemove = () => {
    const target = removing;
    setRemoving(null);
    if (!target) return;
    if (target.type === 'link') attempt(() => deleteMeetingLinkInDb(target.link.id));
    else void removeFile(target.file).then(refresh, (err: any) => showToast(err?.message ?? t('tasks.saveFailed'), 'alert'));
  };

  const toggleTask = (task: Task) => {
    if (attempt(() => toggleTaskDoneInDb(task.id, task.status !== 'DONE'))) reconcileAlarmQueue();
  };

  const openMenu = (target: Attachment) => {
    setMenu(target);
    setMenuOpen(true);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <FadeScrollView contentContainerStyle={styles.detail} showsVerticalScrollIndicator={false}>
        <AppDetailBar
          title={t('meetings.detailTitle')}
          onBack={goBack}
          backLabel={t('actions.back')}
          onEdit={() => router.push({ pathname: '/meeting/form', params })}
          editLabel={t('meetings.edit')}
        />

        <View style={styles.head}>
          <Text style={styles.eyebrow}>{`${meetingName(t, item)} · ${formatDateIndoDay(item.date)}`}</Text>
          <Text style={[styles.title, !meeting?.title && styles.titleEmpty]} accessibilityRole="header">
            {meeting?.title ?? t('meetings.untitled')}
          </Text>
          <Text style={styles.subtitle}>{course.name}</Text>
        </View>

        {(!isEmpty || meeting?.isImportant || meeting?.doneAt || meeting?.title) && (
          <View style={styles.chips}>
            <AppChip
              label={t('meetings.important')}
              selected={!!meeting?.isImportant}
              onPress={() => save({ isImportant: !meeting?.isImportant })}
              icon={<Star size={layout.mark} strokeWidth={2} color={meeting?.isImportant ? colors.onPrimary : colors.text} />}
              style={styles.chip}
              labelStyle={meeting?.isImportant ? undefined : styles.chipLabel}
            />
            <AppChip
              label={t(meeting?.doneAt ? 'courses.scheduleDone' : 'meetings.markDone')}
              selected={!!meeting?.doneAt}
              onPress={() => save({ doneAt: meeting?.doneAt ? null : Date.now() })}
              icon={<Check size={layout.mark} strokeWidth={2} color={meeting?.doneAt ? colors.onPrimary : colors.text} />}
              style={styles.chip}
              labelStyle={meeting?.doneAt ? undefined : styles.chipLabel}
            />
          </View>
        )}

        {isEmpty && <EmptyMeetings title={t('meetings.detailEmptyTitle')} body={t('meetings.detailEmptyBody')} />}

        {!!meeting?.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('meetings.note')}</Text>
            <Pressable
              style={styles.note}
              onPress={() => router.push({ pathname: '/meeting/note', params })}
              accessibilityRole="button"
              accessibilityHint={t('meetings.noteTitle')}
            >
              <Text style={styles.noteText}>{meeting.notes}</Text>
            </Pressable>
          </View>
        )}

        {links.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('meetings.linksHeading', { count: links.length })}</Text>
            {links.map((link) => (
              <ItemRow
                key={link.id}
                icon={linkSource(link.url).kind === 'youtube' ? CirclePlay : LinkIcon}
                {...linkTexts(link)}
                onPress={() => openLink(link)}
                onLongPress={() => openMenu({ type: 'link', link })}
                trailing={ExternalLink}
              />
            ))}
          </View>
        )}

        {files.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('meetings.filesHeading', { count: savedFiles(files).length })}</Text>
            {files.map((file) => (
              <FileRow
                key={file.id}
                file={file}
                progress={progress.get(file.id)}
                onOpen={() => void open(file)}
                onMenu={() => openMenu({ type: 'file', file })}
                onRetry={() => retry(file)}
                onRemove={() => setRemoving({ type: 'file', file })}
              />
            ))}
          </View>
        )}

        {tasks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('meetings.tasksHeading', { count: tasks.length })}</Text>
            {tasks.map((task) => (
              <DetailTaskCard
                key={task.id}
                task={task}
                now={Date.now()}
                onOpen={() => setSelectedTask(task)}
                onToggle={() => toggleTask(task)}
              />
            ))}
          </View>
        )}

        <AppButton
          title={t('meetings.addTo')}
          size="md"
          onPress={() => setAdding(true)}
        />
      </FadeScrollView>

      <AddSheet visible={adding} onClose={() => setAdding(false)} onChoose={choose} />

      <AppSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        closeLabel={t('actions.cancel')}
        title={menu ? attachmentName(menu) : undefined}
      >
        <View style={styles.sheetOptions}>
          {menu?.type === 'link' && (
            <AppButton
              title={t('meetings.editLink')}
              variant="secondary"
              size="md"
              icon={<Pencil size={layout.plus} strokeWidth={2} color={colors.text} />}
              onPress={() => {
                setMenuOpen(false);
                router.push({ pathname: '/meeting/link', params: { ...params, linkId: menu.link.id } });
              }}
            />
          )}
          <AppButton
            title={t(menu?.type === 'link' ? 'meetings.deleteLink' : 'meetings.deleteFile')}
            variant="dangerOutline"
            size="md"
            icon={<Trash2 size={layout.plus} strokeWidth={2} color={colors.danger} />}
            onPress={() => {
              setMenuOpen(false);
              setRemoving(menu);
            }}
          />
        </View>
      </AppSheet>

      <AppDialog
        visible={removing !== null}
        onClose={() => setRemoving(null)}
        closeLabel={t('actions.cancel')}
        title={t(removing?.type === 'link' ? 'meetings.deleteLinkTitle' : 'meetings.deleteFileTitle')}
        message={
          removing
            ? t(removing.type === 'link' ? 'meetings.deleteLinkMsg' : 'meetings.deleteFileMsg', {
                name: attachmentName(removing),
              })
            : undefined
        }
      >
        <AppButton title={t('actions.delete')} variant="danger" size="md" onPress={confirmRemove} />
        <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={() => setRemoving(null)} />
      </AppDialog>

      <AppDialog
        visible={full !== null}
        onClose={() => setFull(null)}
        closeLabel={t('actions.cancel')}
        title={t('meetings.fullTitle')}
        message={
          full
            ? t('meetings.fullMsg', { name: full.size ? `${full.name} (${formatBytes(full.size)})` : full.name })
            : undefined
        }
      >
        <AppButton
          title={t('meetings.retry')}
          size="md"
          onPress={() => {
            setFull(null);
            full?.retry();
          }}
        />
        <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={() => setFull(null)} />
      </AppDialog>

      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={toggleTask}
        onTaskUpdated={refresh}
        onDeleted={refresh}
      />
      {alertElement}
    </SafeAreaView>
  );
}

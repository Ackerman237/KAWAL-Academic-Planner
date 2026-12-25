import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { BookOpen, Calendar, Clock, ListChecks, MapPin, Search, X } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppKayoEmpty } from '../../components/ui/kawal/AppKayo.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { modalAnimation } from '../../features/device/motion.ts';
import { daysFull, monthsAbbr } from '../../i18n/dateNames.ts';
import {
  activeTasksOfCourse,
  hasSearchResults,
  nextExamOfCourse,
  searchAcademic,
} from '../../domain/search.ts';
import { formatMinutesToTime, localDateStr } from '../../domain/time.ts';
import { addDays } from '../../domain/homeSummary.ts';
import type { Course, Event, Task } from '../../domain/types.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb } from '../../data/repositories/calendarRepo.ts';
import {
  formatOverdueText,
  formatTaskDueDate,
  getTasksFromDb,
  toggleTaskDoneInDb,
} from '../../data/repositories/tasksRepo.ts';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';
import { CourseTiles, ResultGroup, SearchHints } from './components/SearchParts.tsx';
import { createStyles } from './search.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

export interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  semesterId?: string;
}

export function SearchModal(props: SearchModalProps) {
  const { theme } = useTheme();
  // Jendela Modal menyalin warna ikon status bar saat dibuka, jadi warnanya diganti sesaat sebelumnya:
  // Beranda memakai ikon putih yang tidak terbaca di latar pencarian.
  // Latarnya jangan ikut diganti: halaman ini sudah menutupi area jam, dan memutih duluan terlihat berkedip.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!props.visible) return undefined;
    const id = setTimeout(() => setReady(true), 32);
    return () => {
      clearTimeout(id);
      setReady(false);
    };
  }, [props.visible]);

  // Isi baru dipasang saat dibuka, sehingga kata kunci dan data selalu segar.
  if (!props.visible) return null;
  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      {ready && <SearchContent {...props} />}
    </>
  );
}

const shortDate = (date: Date) =>
  `${(daysFull()[date.getDay()] ?? '').slice(0, 3)}, ${date.getDate()} ${monthsAbbr()[date.getMonth()]}`;
const longDate = (date: Date) =>
  `${daysFull()[date.getDay()]}, ${date.getDate()} ${monthsAbbr()[date.getMonth()]}`;
const parseDay = (value: string) => new Date(`${value}T00:00:00`);

function SearchContent({ onClose, semesterId }: SearchModalProps) {
  const { theme } = useTheme();
  const { colors, search } = theme.kawal;
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const inputRef = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [revision, setRevision] = useState(0);
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const source = useMemo(
    () => ({
      courses: getCoursesFromDb(semesterId),
      events: getEventsFromDb(semesterId),
      tasks: getTasksFromDb(semesterId),
    }),
    [semesterId, revision]
  );
  const results = useMemo(() => searchAcademic(query, source), [query, source]);

  const now = Date.now();
  const today = localDateStr(now);
  const courseName = (id?: string) => source.courses.find((course) => course.id === id)?.name;
  const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' · ');

  const go = (href: Parameters<typeof router.push>[0]) => {
    onClose();
    router.push(href);
  };
  const openCourse = (course: Course) => go({ pathname: '/course/[id]', params: { id: course.id } });
  const openTask = (task: Task) =>
    setSelectedTask({ ...task, courseName: courseName(task.courseId) });

  const eventSubtitle = (event: Event) => {
    const time = formatMinutesToTime(event.startMin);
    if (event.date) return join(longDate(parseDay(event.date)), time, event.room);
    return join(`${daysFull()[(event.weekday ?? 0) % 7]} ${time}`, event.room);
  };
  const eventRows = (events: Event[]) =>
    events.map((event) => ({
      key: event.id,
      title:
          event.kind === 'PRACTICUM' && !event.title.toLowerCase().startsWith(t('examForm.defaultPracticumTitle').toLowerCase())
            ? t('search.practicumTitle', { title: event.title })
            : event.title,
      subtitle: eventSubtitle(event),
      icon: Calendar,
      onPress: () => go('/(tabs)/calendar'),
    }));

  const hints = [
    { label: t('search.hintCourse'), icon: BookOpen },
    { label: t('search.hintTask'), icon: Search },
    { label: t('search.hintRoom'), icon: MapPin },
    { label: t('search.hintLecturer'), icon: Clock },
  ];
  const tiles = (withCount: boolean) =>
    source.courses.map((course) => ({
      key: course.id,
      title: course.name,
      subtitle: withCount ? t('courses.activeTasks', { count: activeTasksOfCourse(source.tasks, course.id) }) : undefined,
      onPress: () => openCourse(course),
    }));

  const renderStart = () => {
    const nearest = source.tasks
      .filter((task) => task.status !== 'DONE' && !task.deletedAt)
      .sort((a, b) => a.dueAt - b.dueAt)
      .slice(0, 3);
    return (
      <>
        <SearchHints label={t('search.hintLabel')} hints={hints} />
        <ResultGroup
          label={t('search.nearest')}
          rows={nearest.map((task) => ({
            key: task.id,
            title: task.title,
            subtitle: join(
              task.dueAt < now ? formatOverdueText(task.dueAt, now) : longDate(new Date(task.dueAt)),
              courseName(task.courseId)
            ),
            danger: task.dueAt < now,
            onPress: () => openTask(task),
          }))}
        />
        <CourseTiles label={t('search.courses')} tiles={tiles(true)} />
      </>
    );
  };

  const renderNotFound = () => (
    <>
      <View style={styles.notFound}>
        <AppKayoEmpty mood="calm" item="magnifier" />
        <Text style={styles.notFoundTitle}>{t('pickers.noResults', { query })}</Text>
        <Text style={styles.notFoundBody}>{t('search.notFoundBody')}</Text>
      </View>
      <SearchHints label={t('search.hintLabel')} hints={hints} />
      <CourseTiles label={t('search.orBrowse')} tiles={tiles(false)} />
    </>
  );

  const renderResults = () => {
    const course = results.courses.length === 1 ? results.courses[0] : undefined;
    const exam = course ? nextExamOfCourse(source.events, course.id, today) : undefined;
    let daysToExam = 0;
    if (exam?.date) while (addDays(today, daysToExam) < exam.date) daysToExam += 1;
    const examName = exam?.title.match(/^(UTS|UAS)\b/i)?.[1]?.toUpperCase() ?? t('search.examWord');
    return (
      <>
        <ResultGroup
          label={t('pickers.groupTask')}
          rows={results.tasks.map((task) => ({
            key: task.id,
            title: task.title,
            subtitle: join(
              task.status === 'DONE'
                ? t('tasks.complete')
                : task.dueAt < now
                  ? formatOverdueText(task.dueAt, now)
                  : t('search.due', { date: shortDate(new Date(task.dueAt)) }),
              courseName(task.courseId)
            ),
            icon: ListChecks,
            onPress: () => openTask(task),
          }))}
        />
        <ResultGroup
          label={t('pickers.groupCourse')}
          rows={results.courses.map((item) => ({
            key: item.id,
            title: item.name,
            subtitle: join(
              t('courses.sks', { count: item.credits }),
              item.lecturer,
              source.events.find((event) => event.courseId === item.id && event.kind === 'LECTURE')?.room
            ),
            icon: BookOpen,
            onPress: () => openCourse(item),
          }))}
        />
        <ResultGroup label={t('pickers.groupSchedule')} rows={eventRows(results.schedule)} />
        <ResultGroup
          label={t('pickers.groupExam')}
          rows={results.exams.map((event) => ({
            key: event.id,
            title: event.title,
            subtitle: eventSubtitle(event),
            onPress: () => go('/(tabs)/calendar'),
          }))}
        />
        <ResultGroup label={t('pickers.groupPersonal')} rows={eventRows(results.personal)} />
        {course && (
          <>
            <View style={styles.tiles}>
              <View style={styles.tile}>
                <Text style={styles.statValue}>{activeTasksOfCourse(source.tasks, course.id)}</Text>
                <Text style={styles.tileSubtitle}>{t('search.activeTaskWord')}</Text>
              </View>
              {exam && (
                <View style={styles.tile}>
                  <Text style={styles.statValue}>{daysToExam}</Text>
                  <Text style={styles.tileSubtitle}>{t('search.daysToExam', { exam: examName })}</Text>
                </View>
              )}
            </View>
            <AppButton
              title={t('search.addTaskFor', { name: course.name })}
              onPress={() => go(`/(tabs)/add?type=task&courseId=${course.id}`)}
              style={styles.addButton}
            />
          </>
        )}
      </>
    );
  };

  return (
    <Modal
      visible
      transparent={false}
      animationType={modalAnimation('fade')}
      onRequestClose={onClose}
      // `autoFocus` di dalam Modal Android tidak memunculkan keyboard.
      onShow={() => setTimeout(() => inputRef.current?.focus(), 100)}
      statusBarTranslucent
    >
      <View style={[styles.screen, { paddingTop: Math.max(search.top, insets.top + theme.kawal.space.s16) }]}>
        <View style={styles.bar}>
          <View style={styles.field}>
            <Search size={search.inputIcon} color={colors.textMuted} strokeWidth={2} />
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder={t('search.placeholder')}
              placeholderTextColor={colors.textMuted}
              ref={inputRef}
              numberOfLines={1}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
              accessibilityLabel={t('pickers.searchA11y')}
            />
            {text.length > 0 && (
              <Pressable
                style={styles.clear}
                onPress={() => setText('')}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t('search.clearA11y')}
              >
                <X size={search.clearIcon} color={colors.textMuted} strokeWidth={2} />
              </Pressable>
            )}
          </View>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
            <Text style={styles.cancel}>{t('actions.cancel')}</Text>
          </Pressable>
        </View>

        <FadeScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {query.length === 0 ? renderStart() : hasSearchResults(results) ? renderResults() : renderNotFound()}
        </FadeScrollView>
      </View>

      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onNavigate={onClose}
        onToggleDone={(task) => {
          toggleTaskDoneInDb(task.id, task.status !== 'DONE');
          setRevision((value) => value + 1);
        }}
        onTaskUpdated={() => setRevision((value) => value + 1)}
        onDeleted={() => setRevision((value) => value + 1)}
      />
    </Modal>
  );
}

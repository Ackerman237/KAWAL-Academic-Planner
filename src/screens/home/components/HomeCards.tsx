import React from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { BADGE_KEYS } from '../../../components/ui/kawal/AppBadge.tsx';
import { examCourseName, isOnlineRoom, onlinePlatform, sessionBadges } from '../../../domain/session.ts';
import {
  EXAM_WINDOW_DAYS,
  HOLD_CLASS_MINUTES,
  TOMORROW_FROM_HOUR,
  daysBetween,
  pickHomeCards,
  semesterProgress,
  weekLoad,
  weekTaskProgress,
  type HomeCardId,
} from '../../../domain/homeCards.ts';
import { addDays, findNextClass } from '../../../domain/homeSummary.ts';
import { expandOccurrences } from '../../../domain/occurrences.ts';
import { formatMinutesToTime, isoWeekday, mondayOf } from '../../../domain/time.ts';
import type { Course, Event, EventException, EventKind, Occurrence, Semester, Task } from '../../../domain/types.ts';
import { daysFull, daysShort } from '../../../i18n/dateNames.ts';
import { spanText } from '../spanText.ts';
import { CardCarousel } from './CardCarousel.tsx';
import { RingCard, TextCard, TicketCard, WeekCard } from './HomeCardViews.tsx';

const NEXT_LABEL_KEYS = {
  LECTURE: 'home.nextClass',
  PRACTICUM: 'home.nextPracticum',
  EXAM: 'home.nextExam',
  PERSONAL: 'home.nextActivity',
} as const satisfies Record<EventKind, string>;

interface HomeCardsProps {
  events: Event[];
  exceptions: EventException[];
  courses: Course[];
  /** Semua tugas semester aktif, termasuk yang selesai. */
  tasks: Task[];
  semester: Semester | undefined;
  now: number;
  todayStr: string;
}

export function HomeCards({ events, exceptions, courses, tasks, semester, now, todayStr }: HomeCardsProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const date = new Date(now);
  const nowMinutes = date.getHours() * 60 + date.getMinutes();
  const eventOf = (occ: Occurrence) => events.find((e) => e.id === occ.eventId);
  const titleOf = (occ: Occurrence) => eventOf(occ)?.title ?? '';
  const roomOf = (room?: string) => (room && isOnlineRoom(room) ? onlinePlatform(room) || room : room);
  const placeOf = (occ: Occurrence) => {
    const event = eventOf(occ);
    const course = courses.find((c) => c.id === event?.courseId)?.name;
    return [examCourseName(event?.kind, titleOf(occ), course), roomOf(occ.room)].filter(Boolean).join(' · ') || undefined;
  };
  const dayName = (day: string) => daysFull()[isoWeekday(day) % 7] ?? '';

  const inDays = (count: number) => t('home.inSpan', { span: t('home.spanDays', { count }) });

  // Kartu kelas: jadwal hari ini, atau yang terdekat di hari lain.
  const next = findNextClass(events, exceptions, todayStr, nowMinutes);
  const shown = next.current ?? next.after;

  const exam = expandOccurrences(events, exceptions, todayStr, addDays(todayStr, EXAM_WINDOW_DAYS))
    .filter((o) => eventOf(o)?.kind === 'EXAM' && (o.date > todayStr || o.endMin > nowMinutes))
    .filter((o) => !(shown && o.eventId === shown.eventId && o.date === shown.date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin)[0];

  const tomorrowStr = addDays(todayStr, 1);
  const tomorrow = expandOccurrences(events, exceptions, tomorrowStr, tomorrowStr).sort((a, b) => a.startMin - b.startMin);

  const live = tasks.filter((task) => !task.deletedAt);
  const overdue = live.filter((task) => task.status !== 'DONE' && task.dueAt < now).sort((a, b) => a.dueAt - b.dueAt);
  const monday = mondayOf(todayStr);
  const progress = weekTaskProgress(live, monday, now);
  const load = weekLoad(expandOccurrences(events, exceptions, monday, addDays(monday, 6)), live, monday);
  const term = semesterProgress(semester?.startDate, semester?.endDate, todayStr);

  const ids = pickHomeCards({
    hasClass: shown !== undefined,
    examSoon: exam !== undefined,
    overdue: overdue.length > 0,
    showTomorrow: date.getHours() >= TOMORROW_FROM_HOUR && tomorrow.length > 0,
    weekTasks: progress.total,
    weekItems: load.reduce((a, b) => a + b, 0),
    hasSemester: term !== null,
  });

  const openCalendar = () => router.push('/(tabs)/calendar');
  const openTasks = () => router.push('/(tabs)/tasks');

  const classCard = () => {
    const current = next.current;
    const badges = (occ: Occurrence) => sessionBadges(occ).map((tone) => ({ tone, label: t(BADGE_KEYS[tone]) }));
    if (current) {
      const ongoing = next.state === 'ongoing';
      const after = next.after;
      const params = after && { title: titleOf(after), time: formatMinutesToTime(after.startMin) };
      return (
        <TicketCard
          label={t(ongoing ? 'home.ongoing' : NEXT_LABEL_KEYS[eventOf(current)?.kind ?? 'LECTURE'])}
          title={titleOf(current)}
          side={[undefined, formatMinutesToTime(current.startMin), formatMinutesToTime(current.endMin)]}
          room={placeOf(current)}
          badges={badges(current)}
          pill={
            ongoing
              ? t('home.endsIn', { span: spanText(t, (current.endMin - nowMinutes) * 60_000, false) })
              : t('home.inSpan', { span: spanText(t, (current.startMin - nowMinutes) * 60_000, false) })
          }
          after={
            after && params
              ? after.date === todayStr
                ? t('home.afterThis', params)
                : after.date === tomorrowStr
                  ? t('home.tomorrowClass', params)
                  : t('home.dayClass', { ...params, day: dayName(after.date) })
              : undefined
          }
          onPress={openCalendar}
        />
      );
    }
    const later = shown!;
    return (
      <TicketCard
        later
        label={t(next.state === 'done' ? 'home.cards.doneToday' : 'home.cards.upcoming')}
        title={titleOf(later)}
        side={[dayName(later.date).slice(0, 3), String(Number(later.date.slice(8))), formatMinutesToTime(later.startMin)]}
        room={placeOf(later)}
        badges={badges(later)}
        pill={inDays(daysBetween(todayStr, later.date))}
        onPress={openCalendar}
      />
    );
  };

  const busiest = load.indexOf(Math.max(...load));
  const render: Record<HomeCardId, () => React.ReactNode> = {
    class: classCard,
    exam: () => {
      const days = daysBetween(todayStr, exam!.date);
      return (
        <TextCard
          label={t('home.cards.exam')}
          title={titleOf(exam!)}
          meta={[dayName(exam!.date), formatMinutesToTime(exam!.startMin), placeOf(exam!)].filter(Boolean).join(' · ')}
          pill={days === 0 ? t('home.today') : inDays(days)}
          onPress={openCalendar}
        />
      );
    },
    overdue: () => {
      const task = overdue[0]!;
      // "3 hari" dipecah jadi angka besar dan satuannya di sisi kiri.
      const [count = '', ...unit] = spanText(t, now - task.dueAt, true).split(' ');
      return (
        <TicketCard
          late
          label={t('home.cards.overdue')}
          title={task.title}
          side={[t('home.cards.lateShort'), count, unit.join(' ')]}
          after={courses.find((c) => c.id === task.courseId)?.name}
          pill={overdue.length > 1 ? t('home.cards.moreTasks', { count: overdue.length - 1 }) : undefined}
          onPress={openTasks}
        />
      );
    },
    tomorrow: () => (
      <TextCard
        label={t('home.cards.tomorrow')}
        title={t('home.cards.scheduleCount', { count: tomorrow.length })}
        meta={t('home.cards.startsAt', { time: formatMinutesToTime(tomorrow[0]!.startMin), title: titleOf(tomorrow[0]!) })}
        onPress={openCalendar}
      />
    ),
    progress: () => {
      const left = progress.total - progress.done;
      const parts = [left === 0 ? t('home.cards.allDone') : t('home.cards.left', { count: left })];
      if (progress.overdue > 0) parts.push(t('home.cards.late', { count: progress.overdue }));
      return (
        <RingCard
          label={t('home.cards.progress')}
          done={progress.done}
          total={progress.total}
          meta={parts.join(', ')}
          onPress={openTasks}
        />
      );
    },
    week: () => (
      <WeekCard
        title={t('home.cards.busiest', { day: daysFull()[(busiest + 1) % 7] })}
        days={daysShort()}
        load={load}
        today={isoWeekday(todayStr) - 1}
        onPress={openCalendar}
      />
    ),
    semester: () => (
      <TextCard
        label={t('home.cards.semester')}
        title={t('home.cards.semesterWeek', { week: term!.week, total: term!.total })}
        meta={semester!.name}
        ratio={term!.ratio}
        onPress={() => router.push('/settings/semester')}
      />
    ),
  };

  const minutesToStart = next.state === 'upcoming' ? next.current!.startMin - nowMinutes : undefined;
  const hold = next.state === 'ongoing' || (minutesToStart !== undefined && minutesToStart <= HOLD_CLASS_MINUTES);

  if (ids.length === 0) {
    return <TextCard label={t('home.today')} title={t('home.cards.nothingNear')} onPress={openCalendar} />;
  }
  return <CardCarousel hold={hold} cards={ids.map((id) => ({ id, node: render[id]() }))} />;
}

import {
  Bell,
  BookOpen,
  Bug,
  CalendarCheck,
  CalendarDays,
  CloudUpload,
  Flag,
  FlaskConical,
  GraduationCap,
  Layers,
  ListChecks,
  MessageSquare,
  MousePointerClick,
  MoveVertical,
  Palette,
  Repeat,
  Undo2,
  type LucideIcon,
  Star,
} from 'lucide-react-native';
import type { TutorialTargetId } from '../../domain/tutorial.ts';
import type { KayoLook } from '../../theme/kayoArt.ts';
import type { FeedbackKind } from '../../domain/feedback.ts';
import type { HelpTopicId, TipId } from '../../domain/tips.ts';

/** Ekspresi dan benda Kayo di tiap langkah tur; arah matanya diatur kartu turnya. */
export const TOUR_KAYO: Partial<Record<TutorialTargetId, KayoLook>> = {
  'home-mission': { mood: 'eager', item: 'home' },
  'home-cards': { mood: 'eager', item: 'home' },
  'home-empty': { mood: 'eager', item: 'home' },
  'tab-courses': { mood: 'calm', item: 'books' },
  'courses-add': { mood: 'calm', item: 'books' },
  fab: { mood: 'eager', item: 'plus' },
  'add-menu': { mood: 'eager', item: 'plus' },
  'calendar-month': { mood: 'thinking', item: 'calendar' },
  'tasks-list': { mood: 'happy', item: 'check' },
  'home-avatar': { mood: 'happy', item: 'photo', tilt: -4 },
};

export const TIP_ICONS: Record<TipId, LucideIcon> = {
  'calendar-fold': MoveVertical,
  'calendar-schedule': MousePointerClick,
  'calendar-today': CalendarCheck,
  'calendar-conflict': Layers,
  'tasks-tabs': ListChecks,
  'tasks-undo': Undo2,
  'schedule-form': Repeat,
  'exam-form': FlaskConical,
  'task-form': Bell,
  'course-detail': BookOpen,
  reminders: Bell,
  backup: CloudUpload,
  semester: GraduationCap,
  appearance: Palette,
};

export const FEEDBACK_ICONS: Record<FeedbackKind, LucideIcon> = {
  bug: Bug,
  idea: MessageSquare,
  rate: Star,
};

export const TOPIC_ICONS: Record<HelpTopicId, LucideIcon> = {
  calendar: CalendarDays,
  conflict: Layers,
  exam: Flag,
  tasks: ListChecks,
  reminders: Bell,
  backup: CloudUpload,
};

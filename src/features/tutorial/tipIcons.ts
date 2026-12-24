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
  House,
  Layers,
  ListChecks,
  MessageSquare,
  MousePointerClick,
  MoveVertical,
  Palette,
  Plus,
  Repeat,
  Target,
  Undo2,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import type { TutorialTargetId } from '../../domain/tutorial.ts';
import type { FeedbackKind } from '../../domain/feedback.ts';
import type { HelpTopicId, TipId } from '../../domain/tips.ts';

export const TOUR_ICONS: Partial<Record<TutorialTargetId, LucideIcon>> = {
  'home-mission': Target,
  'home-cards': House,
  'home-empty': House,
  'tab-courses': BookOpen,
  'courses-add': BookOpen,
  fab: Plus,
  'add-menu': Plus,
  'calendar-month': CalendarDays,
  'tasks-list': ListChecks,
  'home-avatar': User,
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
};

export const TOPIC_ICONS: Record<HelpTopicId, LucideIcon> = {
  calendar: CalendarDays,
  conflict: Layers,
  exam: Flag,
  tasks: ListChecks,
  reminders: Bell,
  backup: CloudUpload,
};

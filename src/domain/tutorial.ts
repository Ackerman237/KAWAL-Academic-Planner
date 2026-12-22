import { FAB } from '../theme/tokens.ts';
export type TutorialTargetId =
  | 'home-actions'
  | 'tab-home'
  | 'tab-agenda'
  | 'tab-tasks'
  | 'tab-courses'
  | 'fab'
  | 'add-menu';
export type TutorialAdvance =
  | { type: 'button' }
  | { type: 'route'; match: string }
  | { type: 'menuOpen' };

export interface TutorialStep {
  id: 'home' | 'header' | 'agenda' | 'add' | 'menu' | 'tasks' | 'courses';
  placement: 'top' | 'bottom';
  target?: TutorialTargetId;
  screen?: string;
  advance: TutorialAdvance;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: 'home', placement: 'bottom', target: 'tab-home', screen: '/(tabs)', advance: { type: 'button' } },
  { id: 'header', placement: 'top', target: 'home-actions', advance: { type: 'button' } },
  {
    id: 'agenda',
    placement: 'bottom',
    target: 'tab-agenda',
    screen: '/(tabs)/calendar',
    advance: { type: 'button' },
  },
  { id: 'add', placement: 'bottom', target: 'fab', advance: { type: 'menuOpen' } },
  { id: 'menu', placement: 'bottom', target: 'add-menu', advance: { type: 'button' } },
  {
    id: 'tasks',
    placement: 'bottom',
    target: 'tab-tasks',
    screen: '/(tabs)/tasks',
    advance: { type: 'button' },
  },
  {
    id: 'courses',
    placement: 'bottom',
    target: 'tab-courses',
    screen: '/(tabs)/courses',
    advance: { type: 'button' },
  },
];
export function isTapStep(step: TutorialStep): boolean {
  return step.advance.type !== 'button';
}

export interface TutorialRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TutorialHighlight extends TutorialRect {
  radius: number;
}

export interface TargetGeometry {
  hole: TutorialRect;
  highlight: TutorialHighlight;
}

function inflate(r: TutorialRect, byX: number, byY: number = byX): TutorialRect {
  return { x: r.x - byX, y: r.y - byY, width: r.width + byX * 2, height: r.height + byY * 2 };
}

function capsule(r: TutorialRect): TutorialHighlight {
  return { ...r, radius: Math.min(r.width, r.height) / 2 };
}

export function getTargetGeometry(id: TutorialTargetId, raw: TutorialRect): TargetGeometry {
  switch (id) {
    case 'fab': {
      const shadow = FAB.shadowOffset;
      const size = Math.max(raw.width, raw.height) + shadow + 12;
      const box = {
        x: raw.x + raw.width / 2 + shadow / 2 - size / 2,
        y: raw.y + raw.height / 2 + shadow / 2 - size / 2,
        width: size,
        height: size,
      };
      return { hole: box, highlight: capsule(box) };
    }
    case 'home-actions': {
      const box = inflate(raw, 6);
      return { hole: box, highlight: { ...box, radius: 14 } };
    }
    case 'add-menu': {
      const box = inflate(raw, 4);
      return { hole: box, highlight: { ...box, radius: 18 } };
    }
    default:
      return { hole: raw, highlight: capsule(inflate(raw, -8, 2)) };
  }
}
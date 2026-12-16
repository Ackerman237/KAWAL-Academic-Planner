import type { id } from './id.ts';

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };

/**
 * English dictionary. Typed against id.ts so a missing or extra key fails `tsc`.
 */
export const en: Widen<typeof id> = {
  nav: {
    home: 'Home',
    calendar: 'Calendar',
    tasks: 'Tasks',
    courses: 'Courses',
    settings: 'Settings',
  },
  settings: {
    title: 'Settings',
    performance: 'Device Performance',
    appearance: 'Appearance',
    language: 'Language',
    notifications: 'Notifications & Alarms',
    semester: 'Semester',
    backup: 'Backup & Storage',
    about: 'About',
    back: 'Back',
    version: 'Version {{version}}',
    notificationsSub: 'Class, task and exam reminders',
    noSemester: 'No semester yet',
    noBackup: 'No backup yet',
    lastBackup: 'Last: {{date}}',
    languageSub: 'Choose the app language',
    performanceSub: 'Match animations to your phone',
    appearanceSub: 'Light, dark, or follow the system',
    semesterSub: 'Manage semesters and their periods',
  },
  theme: {
    light: {
      title: 'Light',
      subtitle: 'Classic academic palette on ivory paper',
      label: 'Light (Ivory Paper)',
    },
    dark: {
      title: 'Dark',
      subtitle: 'Blue-black background with cream text, easy on the eyes',
      label: 'Dark (Dark Mode)',
    },
    system: {
      title: 'Follow System',
      subtitle: 'Automatically matches your device setting',
      label: 'Follow System Setting',
    },
    closeTitle: 'The App Will Close',
    closeMessage:
      'To apply the new theme, the app closes automatically. Open it again from your app list afterwards.',
    closeConfirm: 'Close Now',
    reopenTitle: 'Reopen the App',
    reopenMessage:
      'Theme saved. To apply it, swipe the app away from your recent apps, then open it again.',
  },
  tier: {
    auto: {
      title: 'Automatic',
      subtitle: 'Adapts to your phone',
      label: 'Automatic (Adapts to Phone)',
    },
    lowEnd: {
      title: 'Battery Saver',
      subtitle: 'Minimal animation for low-end phones',
      label: 'Battery Saver (Low-End Phone)',
    },
    standard: {
      title: 'Standard',
      subtitle: 'Balanced between smooth and light',
      label: 'Standard (Balanced)',
    },
    highEnd: {
      title: 'Maximum',
      subtitle: 'Full animation for 90/120Hz screens',
      label: 'Maximum (90/120Hz)',
    },
  },
  notif: {
    queueTitle: 'System Reminder Queue',
    queueDesc:
      'All reminders sync automatically to a rolling window (14 days) based on your nearest classes and tasks.',
    queueActive: 'Active scheduled alarms:',
    queueCount: '{{count}} Scheduled',
    testTitle: '1-Minute Alarm Test',
    testDesc:
      'Make sure your device can wake the screen and sound an alarm while the phone is locked (Doze mode).',
    testSchedule: 'Schedule Test Alarm',
    testReschedule: 'Reschedule Test',
    testDoneTitle: 'Test Scheduled Successfully',
    testDoneMessage:
      'The test alarm "{{title}}" was added to the system queue (fire at {{time}}).',
    batteryTitle: 'Make Sure Reminders Are On Time',
    batteryDesc:
      'Android battery optimization aggressively kills background processes. Follow the setting for your device:',
    tipXiaomi:
      'Open App Info > turn on Autostart. Set Battery Saver to "No restrictions".',
    tipOppo:
      'Settings > Battery > App Battery Usage > Allow background activity & Allow auto-launch.',
    tipVivo:
      'Settings > Battery > High background power consumption > Enable permission for this app.',
    tipSamsung:
      'Settings > Device Care > Battery > Background Usage Limits > Add to "Never sleeping apps".',
  },
  semesterPage: {
    empty: 'No semester yet.',
    setPeriod: 'Set period',
    editPeriodLabel: 'Edit period of {{name}}',
    active: 'Active',
    makeActive: 'Make Active',
    periodHeading: 'SEMESTER PERIOD',
    start: 'START',
    end: 'END',
    pickStartLabel: 'Pick semester start date',
    pickEndLabel: 'Pick semester end date',
    newTitle: 'New Semester',
    nameHeading: 'SEMESTER NAME',
    namePlaceholder: 'Example: Semester 6 or Short Semester',
    nameLabel: 'New semester name',
    makeCurrentActive: 'Make this the active semester',
    add: 'Add New Semester',
    deleteTitle: 'Delete {{name}}?',
    deleteTitleFallback: 'Delete Semester?',
    deleteWithData:
      'This semester has {{courses}} courses and {{tasks}} tasks. All of that data will be permanently deleted.',
    deleteEmpty: 'This semester has no courses or tasks yet.',
    deleteAsk: 'Are you sure you want to delete this semester?',
    invalidPeriod: 'The semester period is not valid.',
    invalidName: 'The semester name is not valid.',
    savePeriodFailed: 'Could not save the semester period. Please try again.',
    saveFailed: 'Could not save the semester. Please try again.',
    attention: 'Attention',
  },
  about: {
    tagline: 'Guard your studies, finish on time.',
    description:
      'A class schedule and agenda manager built to keep your study rhythm on track. Distraction-free, firm, and focused on punctuality.',
    versionLabel: 'Version',
  },
  actions: {
    save: 'Save',
    cancel: 'Cancel',
    reset: 'Reset',
    back: 'Back',
    delete: 'Delete',
    restore: 'Restore',
    understood: 'Got it',
  },
  priority: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
  },
  status: {
    all: 'All',
    urgent: 'Urgent',
    done: 'Done',
  },
};

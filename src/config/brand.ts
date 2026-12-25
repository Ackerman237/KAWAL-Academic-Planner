export const BRAND = {
  appName: 'KAWAL',
  appFullName: 'KAWAL: Academic Planner (Kalender & Jadwal Akademik)',
  tagline: 'Kawal studimu, tuntas tepat waktu.',
  splashBadge: 'KALENDER & JADWAL AKADEMIK',
  subTagline:'Kendali penuh atas perjalanan akademikmu.',
  description:
    'Aplikasi manajemen jadwal dan agenda perkuliahan yang dirancang untuk menjaga ritme belajarmu tetap pada jalurnya. Bebas distraksi, tegas, dan berfokus pada ketepatan waktu.',
  appSlug: 'kawal',
  appId: 'com.syukron.academicplanner',
  urlScheme: 'academicplanner',
  backupDirName: 'KAWAL Backup',
  backupExtension: '.kbk',
  backupMagicHeader: 'APP_BACKUP_V1',
  repoUrl: 'https://github.com/Ackerman237/KAWAL-Academic-Planner',
  /** Halaman dukungan, Saweria. Selama kosong, kartunya tidak tampil di versi rilis. */
  supportUrl: 'https://saweria.co/vkaxfyfimlgs' as string,
} as const;

export type BrandConfig = typeof BRAND;

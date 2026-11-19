/**
 * Modul Standarisasi & Sanitasi Input Teks Akademik Kawal.
 * Menjamin konsistensi kapitalisasi (Title Case), penanganan akronim IT/akademik,
 * standardisasi gelar dosen, penamaan semester, dan pembersihan whitespace berlebih.
 */

// Daftar akronim/singkatan umum di perkuliahan dan IT yang wajib dipertahankan UPPERCASE
const KNOWN_UPPERCASE_ACRONYMS = new Set([
  'UI',
  'UX',
  'UI/UX',
  'AI',
  'API',
  'REST',
  'PBO',
  'SKS',
  'IF',
  'TI',
  'SI',
  'RPL',
  'KRR',
  'C++',
  'SQL',
  'IOT',
  'ML',
  'DL',
  'NLP',
  'OOP',
  'WEB',
  'MOBILE',
  'OS',
  'JARKOM',
  'SDA',
  'DB',
  'DBMS',
  'PBB',
  'PKN',
  'PAI',
  'PBI',
  'KTI',
  'TA',
  'KP',
  'KKN',
  'MBKM',
  'UTS',
  'UAS',
  'SPP',
  'KRS',
  'KHS',
  'IPK',
  'IPS',
]);

// Kata hubung / preposisi Bahasa Indonesia yang ditulis lowercase di tengah judul
const LOWERCASE_PARTICLES = new Set([
  'dan',
  'atau',
  'ke',
  'di',
  'dari',
  'pada',
  'untuk',
  'dengan',
  'serta',
  'terhadap',
  'tentang',
  'dalam',
  'yang',
]);

// Angka Romawi umum untuk penomoran bab atau kelas
const ROMAN_NUMERALS = new Set([
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
]);

/**
 * Menghapus spasi berlebih (multiple spaces) dan spasi di awal/akhir string.
 */
export function cleanWhitespace(str: string): string {
  if (!str) return '';
  return str.trim().replace(/\s+/g, ' ');
}

/**
 * Mengubah teks menjadi Title Case standar akademik Indonesia dengan pengecualian
 * akronim IT, angka romawi, dan kata penghubung lowercase.
 *
 * Contoh:
 * - "struktur data & algoritma" -> "Struktur Data & Algoritma"
 * - "PEMROGRAMAN BERORIENTASI OBJEK (PBO)" -> "Pemrograman Berorientasi Objek (PBO)"
 * - "rekayasa perangkat lunak ui/ux" -> "Rekayasa Perangkat Lunak UI/UX"
 * - "kalkulus ii" -> "Kalkulus II"
 */
export function toAcademicTitleCase(str: string): string {
  const cleaned = cleanWhitespace(str);
  if (!cleaned) return '';

  const words = cleaned.split(' ');
  const totalWords = words.length;

  return words
    .map((word, index) => {
      // Periksa karakter pembungkus seperti kurung buka/tutup: (PBO) -> PBO
      const leadingMatch = word.match(/^([([{"'`]*)(.*?)([)\]}"'`]*)$/);
      if (!leadingMatch) return word;

      const [, prefix, core, suffix] = leadingMatch;
      if (!core) return word;

      const upperCore = core.toUpperCase();
      const lowerCore = core.toLowerCase();

      // 1. Cek apakah ini akronim yang dikenal (misal UI/UX, PBO, SKS, C++)
      if (KNOWN_UPPERCASE_ACRONYMS.has(upperCore)) {
        // Kasus khusus untuk C++ atau IoT
        if (upperCore === 'IOT') return `${prefix}IoT${suffix}`;
        if (upperCore === 'UI/UX') return `${prefix}UI/UX${suffix}`;
        return `${prefix}${upperCore}${suffix}`;
      }

      // 2. Cek apakah angka Romawi (I, II, III, IV, dll.)
      if (ROMAN_NUMERALS.has(upperCore)) {
        return `${prefix}${upperCore}${suffix}`;
      }

      // 3. Cek apakah kata penghubung / partikel di tengah kalimat
      if (index > 0 && index < totalWords - 1 && LOWERCASE_PARTICLES.has(lowerCore)) {
        return `${prefix}${lowerCore}${suffix}`;
      }

      // 4. Default: Title case standar (Huruf pertama kapital, sisanya huruf kecil)
      const capitalized = core.charAt(0).toUpperCase() + core.slice(1).toLowerCase();
      return `${prefix}${capitalized}${suffix}`;
    })
    .join(' ');
}

/**
 * Standarisasi penulisan nama dosen dan gelar akademik.
 * Merapikan koma pemisah gelar dan kapitalisasi singkatan gelar.
 *
 * Contoh:
 * - "dr. bambang sutedjo, m.kom." -> "Dr. Bambang Sutedjo, M.Kom."
 * - "prof. hendra kusuma, ph.d." -> "Prof. Hendra Kusuma, Ph.D."
 * - "ahmad fauzi m.t." -> "Ahmad Fauzi, M.T."
 */
export function sanitizeLecturerName(name: string): string {
  const cleaned = cleanWhitespace(name);
  if (!cleaned) return '';

  // Dictionary pengganti gelar umum
  const TITLE_REPLACEMENTS: Record<string, string> = {
    'dr.': 'Dr.',
    'dr': 'Dr.',
    'prof.': 'Prof.',
    'prof': 'Prof.',
    'ir.': 'Ir.',
    'ir': 'Ir.',
    'drs.': 'Drs.',
    'dra.': 'Dra.',
    's.kom.': 'S.Kom.',
    's.kom': 'S.Kom.',
    'm.kom.': 'M.Kom.',
    'm.kom': 'M.Kom.',
    's.t.': 'S.T.',
    's.t': 'S.T.',
    'm.t.': 'M.T.',
    'm.t': 'M.T.',
    'ph.d.': 'Ph.D.',
    'ph.d': 'Ph.D.',
    'phd': 'Ph.D.',
    'm.sc.': 'M.Sc.',
    'm.sc': 'M.Sc.',
    'b.sc.': 'B.Sc.',
    's.pd.': 'S.Pd.',
    'm.pd.': 'M.Pd.',
    's.si.': 'S.Si.',
    'm.si.': 'M.Si.',
    's.e.': 'S.E.',
    'm.m.': 'M.M.',
  };

  // Pisahkan bagian nama depan/utama dan gelar belakang (berdasarkan tanda koma)
  const parts = cleaned.split(',').map((p) => cleanWhitespace(p));
  const mainPart = parts[0] ?? '';
  const mainNameWords = mainPart.split(' ');

  const formattedMainName = mainNameWords
    .map((word) => {
      const lower = word.toLowerCase();
      if (TITLE_REPLACEMENTS[lower]) {
        return TITLE_REPLACEMENTS[lower];
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');

  if (parts.length === 1) {
    return formattedMainName;
  }

  // Format gelar belakang setelah koma
  const degrees = parts.slice(1).map((degree) => {
    const degWords = degree.split(' ');
    return degWords
      .map((dw) => {
        const lower = dw.toLowerCase();
        return TITLE_REPLACEMENTS[lower] ?? dw.toUpperCase();
      })
      .join(' ');
  });

  return `${formattedMainName}, ${degrees.join(', ')}`;
}

/**
 * Standarisasi nama semester.
 *
 * Contoh:
 * - "semester 4" -> "Semester 4"
 * - "SEMESTER 5" -> "Semester 5"
 * - "4" -> "Semester 4"
 * - "ganjil 2026/2027" -> "Ganjil 2026/2027"
 */
export function normalizeSemesterName(str: string): string {
  const cleaned = cleanWhitespace(str);
  if (!cleaned) return '';

  // Jika user hanya mengetik angka saja (misal "4" atau "5")
  if (/^\d+$/.test(cleaned)) {
    return `Semester ${cleaned}`;
  }

  // Jika diawali kata "semester" (case insensitive)
  const match = cleaned.match(/^semester\s+(\d+.*)$/i);
  if (match) {
    return `Semester ${match[1]}`;
  }

  return toAcademicTitleCase(cleaned);
}

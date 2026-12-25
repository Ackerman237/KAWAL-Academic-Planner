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

export function cleanWhitespace(str: string): string {
  if (!str) return '';
  return str.trim().replace(/\s+/g, ' ');
}

/** Huruf besar di tengah kata yang diketik sendiri (PHP, McDonald) dibiarkan, kecuali semuanya diketik kapital. */
const hasOwnCasing = (word: string, whole: string): boolean => /.\p{Lu}/u.test(word) && /\p{Ll}/u.test(whole);

export function toAcademicTitleCase(str: string): string {
  const cleaned = cleanWhitespace(str);
  if (!cleaned) return '';

  const words = cleaned.split(' ');
  const totalWords = words.length;

  return words
    .map((word, index) => {
      const leadingMatch = word.match(/^([([{"'`]*)(.*?)([)\]}"'`]*)$/);
      if (!leadingMatch) return word;

      const [, prefix, core, suffix] = leadingMatch;
      if (!core) return word;

      const upperCore = core.toUpperCase();
      const lowerCore = core.toLowerCase();

      if (KNOWN_UPPERCASE_ACRONYMS.has(upperCore)) {
        if (upperCore === 'IOT') return `${prefix}IoT${suffix}`;
        if (upperCore === 'UI/UX') return `${prefix}UI/UX${suffix}`;
        return `${prefix}${upperCore}${suffix}`;
      }

      if (ROMAN_NUMERALS.has(upperCore)) {
        return `${prefix}${upperCore}${suffix}`;
      }

      if (index > 0 && index < totalWords - 1 && LOWERCASE_PARTICLES.has(lowerCore)) {
        return `${prefix}${lowerCore}${suffix}`;
      }

      if (hasOwnCasing(core, cleaned)) return word;

      const capitalized = core.charAt(0).toUpperCase() + core.slice(1).toLowerCase();
      return `${prefix}${capitalized}${suffix}`;
    })
    .join(' ');
}

export function sanitizeLecturerName(name: string): string {
  const cleaned = cleanWhitespace(name);
  if (!cleaned) return '';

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

  const parts = cleaned.split(',').map((p) => cleanWhitespace(p));
  const mainPart = parts[0] ?? '';
  const mainNameWords = mainPart.split(' ');

  const formattedMainName = mainNameWords
    .map((word) => {
      const lower = word.toLowerCase();
      if (TITLE_REPLACEMENTS[lower]) {
        return TITLE_REPLACEMENTS[lower];
      }
      if (hasOwnCasing(word, cleaned)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');

  if (parts.length === 1) {
    return formattedMainName;
  }

  const degrees = parts.slice(1).map((degree) => {
    const degWords = degree.split(' ');
    return degWords
      .map((dw) => {
        const lower = dw.toLowerCase();
        return TITLE_REPLACEMENTS[lower] ?? (hasOwnCasing(dw, dw) ? dw : dw.toUpperCase());
      })
      .join(' ');
  });

  return `${formattedMainName}, ${degrees.join(', ')}`;
}

export function normalizeSemesterName(str: string): string {
  const cleaned = cleanWhitespace(str);
  if (!cleaned) return '';

  if (/^\d+$/.test(cleaned)) {
    return `Semester ${cleaned}`;
  }

  const match = cleaned.match(/^semester\s+(\d+.*)$/i);
  if (match) {
    return `Semester ${match[1]}`;
  }

  return toAcademicTitleCase(cleaned);
}

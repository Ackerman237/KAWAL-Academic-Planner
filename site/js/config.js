// Sambungan ke Supabase. Isi dua nilai ini setelah proyek Supabase dibuat (lihat site/README.md).
// "anon key" memang dirancang publik; keamanan dijaga oleh aturan RLS di supabase/schema.sql
// (anon hanya boleh menambah data, tidak boleh membaca). JANGAN pernah mengisi service_role key di sini.
window.KAWAL_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  tabel: 'masukan',
  // Alamat unduh APK terbaru.
  unduhUrl: 'https://github.com/Ackerman237/KAWAL-Academic-Planner/releases/latest',
};

/**
 * Tempat penampungan masukan: proyek Supabase yang sama dengan situs masukan (`site/js/config.js`,
 * tabel di `site/supabase/schema.sql`). Kunci publik: hanya boleh menambah baris. Jangan pernah
 * mengisi service_role di sini.
 */
export const FEEDBACK_SERVER = {
  url: 'https://hwxwtpvbtogvfcdwplvv.supabase.co',
  publicKey: 'sb_publishable_0E8zn0saV4Sufe-h8KyO-w_EWxg5gqN',
  table: 'masukan',
  timeoutMs: 15000,
} as const;

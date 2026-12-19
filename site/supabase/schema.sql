-- Tabel masukan pengguna KAWAL. Jalankan di Supabase: SQL Editor -> New query -> Run.
-- Pengunjung (anon) HANYA boleh menambah baris. Tidak ada izin membaca, mengubah, atau menghapus.
-- Anda membaca hasilnya lewat dashboard Supabase (Table Editor) yang memakai akun pemilik proyek.

create table if not exists public.masukan (
  id         bigint generated always as identity primary key,
  dibuat     timestamptz not null default now(),
  versi_app  text not null default 'tidak diketahui',
  jawaban    jsonb not null,
  constraint versi_app_panjang check (char_length(versi_app) <= 20),
  constraint jawaban_objek check (jsonb_typeof(jawaban) = 'object'),
  constraint jawaban_ukuran check (pg_column_size(jawaban) <= 30000)
);

alter table public.masukan enable row level security;

drop policy if exists "anon boleh menambah" on public.masukan;
create policy "anon boleh menambah"
  on public.masukan
  for insert
  to anon
  with check (true);

-- Cabut hak lain dari anon, hanya sisakan insert.
revoke all on public.masukan from anon;
grant insert on public.masukan to anon;

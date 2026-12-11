# MindSpace / Campus Rhythm

Platform produktivitas mahasiswa yang sadar wellbeing: check-in harian opsional, pengelolaan tugas, blok waktu tersedia, mesin rekomendasi jadwal berbasis aturan yang menghasilkan draft plan untuk diterima atau ditolak pengguna, timer fokus dan pemulihan, pencatatan aktivitas digital manual, dan insight mingguan deskriptif.

MindSpace bukan alat diagnosis, terapi, atau konseling. Skor check-in adalah input refleksi subjektif pengguna; sistem tidak memberi label klinis dan tidak mengklaim sebab-akibat.

Dibangun untuk TECHCOMFEST 2027, kategori Web Application, subtema Smart Lifestyle & Digital Wellbeing.
[]
## Fitur

- Autentikasi email dan kata sandi, termasuk reset kata sandi via kode OTP email.
- Onboarding tiga langkah: persetujuan privasi, ritme harian (zona waktu, preferensi durasi fokus, jam aktif), dan ringkasan. Langkah dapat dilewati dan dilanjutkan pada login berikutnya.
- Daily check-in opsional: mood, energi, stres, fokus, dan durasi tidur. Satu catatan per hari lokal, dapat diperbarui, dapat dilewati.
- Task management: buat, ubah, mulai, selesaikan, batalkan, dan arsipkan tugas, dengan label terlambat turunan dari tenggat.
- Blok waktu tersedia (availability) sebagai masukan penjadwalan.
- Recommendation engine berbasis aturan (bukan AI generatif): menyusun draft jadwal dari tenggat, tingkat kepentingan, kapasitas waktu, dan kondisi check-in, lengkap dengan alasan per item dan pemeriksaan feasibility. Draft tidak aktif sebelum diterima pengguna; penolakan tidak mengubah jadwal yang sudah diterima.
- Focus & recovery timer berbasis timestamp server; timer tidak mengubah status tugas secara otomatis.
- Digital Balance Tracker: pencatatan durasi aktivitas digital manual per kategori dengan agregasi harian, edit, dan soft delete, tanpa penilaian moral dan tanpa membaca screen time perangkat.
- Weekly Insight: ringkasan deskriptif tujuh hari dengan periode dan cakupan data yang dinyatakan terbuka; data kurang dari tujuh hari ditampilkan sebagai insufficient data, bukan pola karangan.
- Privasi dan penghapusan akun permanen, termasuk halaman privasi publik.

## Teknologi

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui.
- Supabase: Auth, PostgreSQL, Row Level Security pada semua tabel.
- Zod dan react-hook-form untuk validasi client dan server.
- date-fns dan date-fns-tz untuk seluruh konversi tanggal dan zona waktu profil.
- Recharts untuk grafik insight.

## Menjalankan secara lokal

Prasyarat: Node.js 20 atau lebih baru dan proyek Supabase.

1. Pasang dependensi.

   ```bash
   npm install
   ```

2. Salin `.env.example` menjadi `.env.local`, lalu isi dari dashboard Supabase proyek (Project Settings > API).

   ```bash
   cp .env.example .env.local
   ```

   `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server untuk penghapusan akun permanen. Jangan memberi prefix `NEXT_PUBLIC_` pada key ini dan jangan commit nilainya.

3. Terapkan skema database dari folder `supabase/migrations/` ke proyek Supabase, misalnya dengan Supabase CLI.

   ```bash
   supabase link --project-ref <project-ref>
   supabase db push
   ```

4. Untuk alur lupa kata sandi via OTP email, aktifkan Custom SMTP pada proyek Supabase (Authentication > Emails) dan pastikan template Reset Password memuat kode `{{ .Token }}` dengan panjang OTP 6 digit. Tanpa SMTP kustom, email bawaan Supabase hanya terkirim ke anggota organisasi proyek.

5. Jalankan server pengembangan.

   ```bash
   npm run dev
   ```

   Buka http://localhost:3000.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build production |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |

## Struktur proyek

- `src/app/` — route App Router (landing, auth, onboarding, dashboard, check-in, tasks, planner, focus, digital-balance, insights, settings, privacy).
- `src/features/` — komponen UI per fitur.
- `src/lib/` — domain per fitur (auth, profile, checkin, tasks, availability, engine, planner, focus, digital-balance, insights) berisi skema validasi, query, dan Server Actions.
- `src/components/` — komponen bersama dan layout.
- `supabase/migrations/` — skema database, enum, constraint, index, dan policy RLS.
- `docs/` — PRD, Spesifikasi Produk, Framework & States, DESIGN.md, dan ROADMAP slice.
- `AGENTS.md` dan `PROGRESS.md` — aturan kerja dan papan progress proyek.

## Data demo

Demo memakai akun dan data sintetis. Jangan memakai data pribadi nyata pada video demo atau tangkapan layar publik.

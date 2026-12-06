# PROGRESS.md — MindSpace / Campus Rhythm

Papan progress resmi proyek. File ini adalah satu-satunya sumber kebenaran soal apa yang sudah dan belum dikerjakan, dipakai bersama oleh pemilik proyek dan semua AI coding agent dari harness mana pun.

**Aturan file ini (mengikat, juga tertulis di AGENTS.md):**
- Baca file ini di awal setiap sesi, sebelum membaca kode.
- Perbarui file ini di akhir setiap sesi, sebelum melapor selesai. Sesi yang tidak memperbarui file ini dianggap belum selesai.
- Status slice hanya boleh diubah berdasarkan verifikasi yang benar-benar dijalankan (build/typecheck/lint, dan skenario PRD bila slice-nya menyebutkannya). Jangan menandai selesai berdasarkan kesan.
- Jangan menghapus isi log; koreksi ditulis sebagai entri baru yang menyebut entri yang dikoreksi.

## Status Slice

Urutan dan isi slice ada di `docs/ROADMAP.md`. Nilai status: `belum`, `sedang`, `selesai`, `terblokir`.

| Slice | Nama | Status |
| --- | --- | --- |
| S0 | Fondasi proyek dan design system | selesai |
| S1 | Skema data, RLS, dan kontrak dasar | selesai |
| S2 | Authentication dan proteksi route | selesai |
| S2b | Reset kata sandi via OTP email | selesai |
| S3 | Onboarding dan profil dasar | belum |
| S4 | Task Management | belum |
| S5 | Daily Check-in | belum |
| S6 | Availability Blocks | belum |
| S7 | Recommendation Engine (core) | belum |
| S8 | Planner UI: review, accept, reject | belum |
| S9 | Focus & Recovery Timer | belum |
| S10 | Dashboard lengkap | belum |
| S11 | Weekly / Personal Insight | belum |
| S12 | Profil, privasi, dan hapus akun/data | belum |
| S13 | Digital Balance Tracker (Could) | belum |
| S14 | Resource Center dan Content Management (Could) | belum |
| S15 | Penutup: end-to-end, demo, deploy | belum |

## Slice Berikutnya

S3 — Onboarding dan profil dasar. Prasyarat S0, S1, S2, S2b, dan keputusan bentuk JSON `active_hours` sudah terpenuhi.

## Gerbang Keputusan yang Menunggu

Keputusan yang harus diambil sebelum slice terkait dimulai. Jangan menebak isinya.

| Keputusan | Dibutuhkan oleh | Status |
| --- | --- | --- |
| Bentuk JSON `active_hours` | S1 | diputuskan: `{"start":"HH:mm","end":"HH:mm"}` (satu jendela aktif harian, timezone mengikuti `profiles.timezone`, validasi `end > start`) |
| Arah skala check-in 1-5 (1 = terendah atau tertinggi) | S5 | menunggu |
| Formula skor engine (usulan PRD: bobot 0,60/0,40) | S7 | menunggu |
| CON-12 penyimpanan fase break (rekomendasi PRD: satu row per phase) | S9 | menunggu |
| CON-20 kebijakan retensi dan hapus akun | S12 | menunggu |

## Temuan Test Manual dan Bug

Temuan dari test manual pemilik proyek dicatat di sini oleh agent pada sesi berikutnya, atau langsung oleh pemilik proyek. Aturan: bug fatal (build gagal, alur inti putus, data salah) wajib dibereskan sebelum slice baru dimulai; bug kecil masuk antrean dan dikerjakan di awal slice berikutnya.

| Tanggal | Temuan | Slice terkait | Tingkat | Status |
| --- | --- | --- | --- | --- |
| 2026-12-05 | Error `Date.now()` saat prerender `/onboarding` di `next dev` (`OnboardingGate` / `GoTrueClient.__loadSession`) | S2 | fatal | selesai |

## Log Sesi

Satu entri per sesi kerja, format tetap. Tulis agent/harness apa adanya supaya riwayatnya jelas.

### 2026-12-05 — Slice S0 (Fondasi proyek dan design system)
- Agent: Antigravity (Gemini 4 Hydrogen High)
- Slice: S0 — Fondasi proyek dan design system
- Dikerjakan: Scaffold Next.js 16.5 App Router + React 19 + TypeScript + Tailwind CSS v4 + ESLint dan inisialisasi shadcn/ui; konfigurasi 10 token warna, tipografi Inter + Material Symbols Rounded, radius, dan skala spacing dari `docs/DESIGN.md` ke `src/app/globals.css` dan `src/app/layout.tsx`; pemindahan `assets/mori/` ke `public/assets/mori/`; pembuatan komponen bersama (`MaterialIcon`, `Button`, `Input`, `Field`, `Badge`, `Pill`, `Card`, `Sidebar`, `NavItem`, `Header`, `BottomNavigation`, `AppShell`, `AuthShell`, `EmptyRouteShell`); implementasi halaman Landing statis sesuai frame Figma `7:34` & `7:1020` dan shell kosong untuk seluruh 14 route di `docs/DESIGN.md` Bagian 7; pembuatan Supabase browser/server client (`@supabase/ssr`, `@supabase/supabase-js`) memakai env `.env.local`.
- File diubah/dibuat: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `components.json`, `.gitignore`, `README.md`, `public/assets/mori/*` (dipindahkan dari `assets/mori/`), `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/lib/utils.ts`, `src/lib/supabase/{env,client,server}.ts`, `src/components/ui/{material-icon,button,input,field,badge,pill,card}.tsx`, `src/components/layout/{nav-config,nav-item,sidebar,app-header,bottom-navigation,app-shell,auth-shell,empty-route-shell}.tsx`, `src/app/(auth)/{login,register}/page.tsx`, `src/app/onboarding/page.tsx`, `src/app/(app)/layout.tsx`, `src/app/(app)/{dashboard,checkin,tasks,planner,focus,digital-balance,resources,insights,settings}/page.tsx`, `src/app/(content)/layout.tsx`, `src/app/(content)/content/page.tsx`, `PROGRESS.md`.
- Verifikasi yang dijalankan dan hasilnya: `npm run typecheck` lolos (0 error); `npm run lint` lolos (0 error, 0 warning); `npm run build` lolos (17 output statis untuk 14 route + `/_not-found`); pemeriksaan regex hex mentah di `src/` di luar `globals.css` menghasilkan 0 temuan; inspeksi browser di `http://localhost:3000/` dan `http://localhost:3000/dashboard` (Desktop `1440x1024` & Mobile `390x844`) serta navigasi ke `/tasks`, `/resources`, `/content`, `/login`, `/register`, `/onboarding` menghasilkan HTTP `200`, `0` error konsol, tanpa scroll horizontal, ikon Material Symbols Rounded dan gambar MORI termuat, serta tampilan Landing dan shell selaras dengan frame Figma `7:34`, `7:1020`, `2:2`, dan `7:587`.
- Keputusan/asumsi yang diambil: (1) `src/lib/supabase/env.ts` membaca `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sesuai `.env.local` (dengan fallback `NEXT_PUBLIC_SUPABASE_ANON_KEY`) agar cocok dengan format key publishable Supabase; (2) `Material Symbols Rounded` dimuat via Google Fonts stylesheet di `src/app/layout.tsx` (dengan rule `eslint-disable-next-line @next/next/no-page-custom-font` karena App Router root layout) untuk menjaga set ikon persis sesuai `docs/DESIGN.md` tanpa menambah library ikon lain; (3) `Sidebar` dan `Header` mendukung varian `role="content-manager"` untuk route `/content` sesuai frame Figma `7:96`; (4) `README.md` bawaan template `create-next-app` ikut tersalin di root tanpa mengubah dokumen proyek (`AGENTS.md`, `docs/*`, `assets/README.md`).
- Sisa pekerjaan dan catatan handoff: S0 selesai. Lanjutkan ke S1 (Skema data, RLS, dan kontrak dasar) setelah pemilik proyek mengonfirmasi gerbang keputusan bentuk JSON `active_hours`.

### 2026-12-05 — Slice S1 (Skema data, RLS, dan kontrak dasar)
- Agent: Antigravity (Gemini 4 Hydrogen High)
- Slice: S1 — Skema data, RLS, dan kontrak dasar
- Dikerjakan: Membuat migrasi skema SQL kanonis sesuai PRD Bagian 11, Bagian 20, dan `docs/Framework_and_States.md` (13 enum domain, fungsi `set_updated_at()` dan `is_valid_active_hours(jsonb)`, 10 tabel kanonis `profiles`, `daily_checkins`, `tasks`, `availability_blocks`, `schedule_plans`, `schedule_items`, `focus_sessions`, `digital_activity_logs`, `insight_reports`, `resources`, seluruh constraint domain termasuk `active_hours` `{"start":"HH:mm","end":"HH:mm"}` dengan `end > start`, index PRD 11.4, trigger `updated_at`, RLS aktif di semua 10 tabel dengan 29 policy per pengguna/parent/published, serta hak akses tabel least-privilege untuk role `anon` dan `authenticated`); menambahkan kontrak tipe TypeScript di `src/types/database.ts`; menerapkan kedua migrasi ke proyek Supabase `lpbcsadybanzljknefql`.
- File diubah/dibuat: `supabase/migrations/20261205000001_initial_schema_rls.sql`, `supabase/migrations/20261205000002_rls_table_grants.sql`, `src/types/database.ts`, `PROGRESS.md`.
- Verifikasi yang dijalankan dan hasilnya: `supabase db push --yes` menerapkan kedua migrasi ke `lpbcsadybanzljknefql`; `supabase migration list` mengonfirmasi `20261205000001` dan `20261205000002` sinkron lokal dan remote; query `pg_tables` mengonfirmasi 10 tabel ada di schema `public` dengan `rowsecurity = true` semua; query `pg_policies` mengonfirmasi 29 policy RLS aktif; query `pg_type`/`pg_enum` mengonfirmasi 13 enum; transaksi uji isolasi dua user (rolled back) membuktikan seluruh 17 kasus uji `passed: true` (User B tidak bisa `SELECT`/`UPDATE`/`INSERT` data User A di semua 9 tabel personal maupun `schedule_items` via parent, hanya melihat `resources` berstatus `published`, dan `active_hours` menolak `end <= start`); `npm run typecheck` lolos (0 error); `npm run lint` lolos (0 error, 0 warning).
- Keputusan/asumsi yang diambil: (1) Keputusan gerbang pemilik proyek untuk `active_hours` (`{"start":"HH:mm","end":"HH:mm"}`, satu jendela aktif harian, timezone mengikuti `profiles.timezone`, validasi `end > start`) dikunci pada `is_valid_active_hours(jsonb)` dan `profiles` CHECK constraint; (2) `schedule_items.item_type` memakai enum `focus`, `break`, `general` (CON-16) dan `availability_blocks.source` dibiarkan `text nullable` sesuai PRD 11.3; (3) Tidak ada baris seed yang dimasukkan ke `resources` karena PRD/Framework belum memuat data kontak/artikel terverifikasi (dan mengarang kontak/owner/`verified_at` dilarang PRD R-09/CON-17); (4) Hak akses tabel `anon` dan `authenticated` diatur secara eksplisit (least-privilege via `20261205000002_rls_table_grants.sql`) karena pembuatan tabel via CLI tidak otomatis memberi `GRANT SELECT/INSERT/UPDATE` ke `authenticated` dan `anon`.
- Sisa pekerjaan dan catatan handoff: S1 selesai. Lanjutkan ke S2 (Authentication dan proteksi route).

### 2026-12-05 — Slice S2 (Authentication dan proteksi route)
- Agent: Antigravity (Gemini 4 Hydrogen High)
- Slice: S2 — Authentication dan proteksi route
- Dikerjakan: Memasang `react-hook-form`, `zod`, dan `@hookform/resolvers`; membangun skema validasi Zod bersama (`src/lib/auth/schemas.ts`), helper session & profile (`src/lib/auth/session.ts`), dan Server Actions `registerAction`, `loginAction`, `logoutAction` (`src/lib/auth/actions.ts`) memakai `@supabase/ssr`; membuat `src/proxy.ts` (konvensi Next.js 16) dan guard server pada `(app)/layout.tsx`, `(content)/layout.tsx`, `onboarding/page.tsx`, dan `(auth)/layout.tsx` agar route privat tanpa session tertolak ke `/login` tanpa mengirim data privat, user yang sudah login pada `/login` atau `/register` diarahkan sesuai `profiles.onboarding_completed`, dan `onboarding_completed = false` diarahkan ke `/onboarding`; mengisi UI `/register` (`RegisterForm`) dan `/login` (`LoginForm`) mengikuti frame Figma `7:2`/`7:229` dan `7:1159`/`7:1192` dengan `AuthShell`, komponen bersama S0, toggle visibilitas sandi, catatan inline `"Lupa kata sandi?"`, serta tombol `Keluar` di `Header` dan `/onboarding`.
- File diubah/dibuat: `package.json`, `package-lock.json`, `src/lib/auth/{schemas,session,actions}.ts`, `src/proxy.ts`, `src/features/auth/components/{register-form,login-form}.tsx`, `src/components/layout/{auth-shell,app-header,app-shell}.tsx`, `src/app/(auth)/{layout,login/page,register/page}.tsx`, `src/app/(app)/layout.tsx`, `src/app/(content)/layout.tsx`, `src/app/onboarding/page.tsx`, `PROGRESS.md`.
- Verifikasi yang dijalankan dan hasilnya: `npm run typecheck` lolos (`0` error); `npm run lint` lolos (`0` error, `0` warning); `npm run build` lolos (termasuk `ƒ Proxy (Middleware)` dan Partial Prerender pada route auth/app/onboarding); pencarian regex hex mentah di `src/` di luar `globals.css` menghasilkan `0` temuan; pemeriksaan `/auth/v1/settings` mengonfirmasi `mailer_autoconfirm: true`; perbandingan visual `/login` dan `/register` di Desktop (`1440x1024`) dan Mobile (`390x844`) selaras dengan frame Figma `7:1159`, `7:1192`, `7:2`, dan `7:229` tanpa horizontal overflow; uji E2E browser membuktikan validasi Zod client, register akun baru (`nadia.s2verify.1902@example.com`) → masuk `/onboarding`, query `auth.users JOIN public.profiles` di Supabase mengonfirmasi baris `profiles` tercipta dengan `ids_match: true` dan `onboarding_completed: false`, akses `/login`/`/register`/`/dashboard` saat `onboarding_completed = false` diarahkan ke `/onboarding`, klik `Keluar` mengakhiri session → `/login`, buka `/dashboard` saat logout tertolak ke `/login` tanpa data privat, login salah sandi mempertahankan email dengan pesan aman, dan login benar → `/onboarding` (akun uji sintetis kemudian dibersihkan dari `auth.users`).
- Keputusan/asumsi yang diambil: (1) Keputusan Opsi A pemilik proyek: Confirm email dimatikan pada Supabase Dashboard (`mailer_autoconfirm: true`) sehingga `signUp()` langsung mengeluarkan `session` dan Server Action `registerAction` dapat membuat row `profiles` di bawah RLS S1 tanpa mengubah skema S1; (2) [Asumsi] aturan kata sandi pada `registerSchema` ditetapkan minimal 8 karakter dengan kombinasi minimal 1 huruf dan 1 angka mengikuti teks bantuan pada frame Figma Register (`7:2`); (3) [Asumsi] kotak persetujuan pemahaman non-diagnosis pada frame Figma `7:2` dijadikan wajib (`consent === true`) untuk registrasi; (4) `"Lupa kata sandi?"` pada `/login` menampilkan catatan inline jujur bahwa fitur reset kata sandi mandiri belum tersedia (tanpa membuat alur reset baru).
- Sisa pekerjaan dan catatan handoff: S2 selesai. Lanjutkan ke S3 (Onboarding dan profil dasar).

### 2026-12-05 — Perbaikan Bug Prerender `/onboarding` (Koreksi Pasca-S2)
- Agent: Antigravity (Gemini 4 Hydrogen High)
- Slice: Perbaikan bug pada S2 (Authentication dan proteksi route), sebelum S3
- Dikerjakan: Menelusuri dan memperbaiki error Next.js 16 `Blocking Route: Next.js encountered the unstable value Date.now() while prerendering` pada `OnboardingGate` (`src/app/onboarding/page.tsx`). Akar penyebab: dengan `cacheComponents: true` dan `partialPrefetching: true`, `await cookies()` dalam `createClient()` dapat lolos saat runtime prerendering di `next dev`, lalu `supabase.auth.getUser()` memanggil `GoTrueClient.__loadSession()` (`node_modules/@supabase/auth-js/dist/main/GoTrueClient.js:2541`, `2567`, `4189`, `4374`) yang membaca `Date.now()` untuk pengecekan expiry token sebelum ada request nyata. Menambahkan `await connection()` dari `next/server` di awal `getAuthenticatedSession()` (`src/lib/auth/session.ts`) serta di awal `OnboardingGate` (`src/app/onboarding/page.tsx`), `AuthenticatedStudentShell` (`src/app/(app)/layout.tsx`), `AuthenticatedContentShell` (`src/app/(content)/layout.tsx`), dan `GuestOnlyGate` (`src/app/(auth)/layout.tsx`).
- File diubah/dibuat: `src/lib/auth/session.ts`, `src/app/onboarding/page.tsx`, `src/app/(app)/layout.tsx`, `src/app/(content)/layout.tsx`, `src/app/(auth)/layout.tsx`, `PROGRESS.md`.
- Verifikasi yang dijalankan dan hasilnya: Verifikasi ulang pada server `next dev` (`http://localhost:3000`): akses `/dashboard` saat logout -> `/login`; register akun baru -> `/onboarding`; reload langsung `/onboarding` (`HTTP 200`) tampil bersih tanpa overlay error (`Blocking Route` / `Date.now()` hilang, `0` error pada `.next/dev/logs/next-development.log` setelah kompilasi ulang); klik `Keluar` -> `/login`; `/dashboard` saat logout -> `/login`; login ulang -> `/onboarding` tanpa error. `npm run typecheck`, `npm run lint`, dan `npm run build` semuanya lolos (`0` error, `0` warning). Catatan: S3 (`Onboarding dan profil dasar`) belum dimulai (`belum` di `PROGRESS.md`), sehingga alur isi/selesaikan onboarding dan `"Lewati"` per sesi belum ada untuk diuji di tahap ini.
- Keputusan/asumsi yang diambil: Memakai `await connection()` dari `next/server` di dalam gate `<Suspense>` tanpa menonaktifkan `cacheComponents` atau `partialPrefetching`.
- Sisa pekerjaan dan catatan handoff: Bug prerender `Date.now()` pada S2 selesai diperbaiki. Slice berikutnya tetap S3 (Onboarding dan profil dasar).

### 2026-12-06 — Slice S2b (Reset kata sandi via OTP email)
- Agent: Antigravity (Gemini 4 Hydrogen High)
- Slice: S2b — Reset kata sandi via OTP email
- Dikerjakan: Mengimplementasikan alur reset kata sandi via OTP 6 digit Supabase Auth mengikuti frame Figma `175:2`/`182:2` (`/forgot-password`), `177:2`/`183:2` (`/forgot-password/verify`), dan `179:2`/`190:2` (`/reset-password`); menambahkan skema Zod (`forgotPasswordSchema`, `verifyOtpSchema`, `resetPasswordSchema` dengan `passwordSchema` bersama Register), helper cookie HTTP-only (`src/lib/auth/recovery.ts`, `src/lib/auth/recovery-constants.ts`), serta Server Actions (`requestPasswordResetOtpAction`, `resendRecoveryOtpAction`, `verifyRecoveryOtpAction`, `resetPasswordAction`, `cancelRecoveryAction`); memperbarui `src/proxy.ts` serta guard layout/halaman (`(auth)/layout.tsx`, `(app)/layout.tsx`, `(content)/layout.tsx`, `onboarding/page.tsx`, `reset-password/page.tsx`) agar `/reset-password` hanya bisa diakses setelah OTP recovery terverifikasi (`ms_recovery_verified === user.id`) dan session recovery tidak dapat melompat ke `/dashboard`/`/onboarding`; mengganti tautan `"Lupa kata sandi?"` pada `LoginForm` menuju `/forgot-password` serta menambah komponen `PasswordInput` (`src/components/ui/password-input.tsx`) dan opsi `switchPrefix`/`mobileBackHref` pada `AuthShell`.
- File diubah/dibuat: `src/lib/auth/{schemas,recovery,recovery-constants,actions}.ts`, `src/proxy.ts`, `src/components/ui/password-input.tsx`, `src/components/layout/auth-shell.tsx`, `src/features/auth/components/{forgot-password-form,verify-otp-form,reset-password-form,login-form}.tsx`, `src/app/(auth)/{layout,login/page,forgot-password/page,forgot-password/verify/page}.tsx`, `src/app/reset-password/page.tsx`, `src/app/(app)/layout.tsx`, `src/app/(content)/layout.tsx`, `src/app/onboarding/page.tsx`, `PROGRESS.md`.
- Verifikasi yang dijalankan dan hasilnya: `npm run typecheck` lolos (`0` error); `npm run lint` lolos (`0` error, `0` warning); `npm run build` lolos (20 output statis/partial-prerender termasuk `/forgot-password`, `/forgot-password/verify`, `/reset-password`); pencarian regex hex mentah di `src/` di luar `globals.css` menghasilkan `0` temuan; inspeksi browser Desktop (`1440x1024`) dan Mobile (`390x844`) pada ketiga halaman selaras dengan frame Figma `175:2`/`182:2`, `177:2`/`183:2`, dan `179:2`/`190:2` tanpa horizontal overflow dan `0` console error; uji E2E penuh membuktikan: akses langsung `/reset-password` & `/forgot-password/verify` diarahkan ke `/forgot-password`, permintaan untuk email tidak terdaftar (`notregistered.s2b@gmail.com`) memberi respons generik yang sama tanpa membocorkan status akun, OTP salah (`000000`) menampilkan `"Kode salah, coba lagi."`, hitung mundur 30 detik berubah menjadi tombol `"Kirim ulang kode"`, verifikasi OTP nyata (`827574`) untuk akun uji `johnkipli969+s2btest@gmail.com` membuka `/reset-password` (sementara `/dashboard` memantul kembali ke `/reset-password`), konfirmasi tidak cocok menampilkan `"Kata sandi tidak cocok."`, simpan sandi baru (`NewPassword2026`) menghapus session recovery → `/login?reset=success`, buka ulang `/reset-password` diarahkan ke `/forgot-password`, login sandi lama (`OldPassword2026`) ditolak, dan login sandi baru (`NewPassword2026`) berhasil masuk ke `/onboarding` (akun uji kemudian dibersihkan dari `auth.users`).
- Keputusan/asumsi yang diambil: (1) Memakai cookie HTTP-only `ms_recovery_email`, `ms_recovery_sent_at`, dan `ms_recovery_verified` (terikat ke `user.id`) untuk menjaga status alur OTP & memisahkan session recovery sementara dari akses app privat tanpa mengubah skema S1; (2) [Asumsi] aturan kata sandi baru di `resetPasswordSchema` memakai `passwordSchema` yang sama dengan Register (min 8 karakter kombinasi huruf dan angka), mengikuti ketentuan S2b dan teks helper UI.
- Sisa pekerjaan dan catatan handoff: S2b selesai. Lanjutkan ke S3 (Onboarding dan profil dasar).

## Usulan Fitur di Luar Roadmap

Usulan dicatat di sini dulu, mengikuti prosedur di `docs/ROADMAP.md` bagian "Menambah Fitur di Luar Daftar Ini". Belum ada usulan berarti belum ada yang boleh dikerjakan di luar daftar slice.

| Usulan | Sumber | Posisi/titik tempel | Dampak ke core | Status keputusan |
| --- | --- | --- | --- | --- |
| 2026-12-05 | Error `Date.now()` saat prerender `/onboarding` di `next dev` (`OnboardingGate` / `GoTrueClient.__loadSession`) | S2 | fatal | selesai |

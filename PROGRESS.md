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
| S1 | Skema data, RLS, dan kontrak dasar | belum |
| S2 | Authentication dan proteksi route | belum |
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

S1 — Skema data, RLS, dan kontrak dasar. Prasyarat S0 sudah terpenuhi. Catatan: gerbang keputusan bentuk JSON `active_hours` wajib dikonfirmasi sebelum S1 selesai.

## Gerbang Keputusan yang Menunggu

Keputusan yang harus diambil sebelum slice terkait dimulai. Jangan menebak isinya.

| Keputusan | Dibutuhkan oleh | Status |
| --- | --- | --- |
| Bentuk JSON `active_hours` | S1 | menunggu |
| Arah skala check-in 1-5 (1 = terendah atau tertinggi) | S5 | menunggu |
| Formula skor engine (usulan PRD: bobot 0,60/0,40) | S7 | menunggu |
| CON-12 penyimpanan fase break (rekomendasi PRD: satu row per phase) | S9 | menunggu |
| CON-20 kebijakan retensi dan hapus akun | S12 | menunggu |

## Temuan Test Manual dan Bug

Temuan dari test manual pemilik proyek dicatat di sini oleh agent pada sesi berikutnya, atau langsung oleh pemilik proyek. Aturan: bug fatal (build gagal, alur inti putus, data salah) wajib dibereskan sebelum slice baru dimulai; bug kecil masuk antrean dan dikerjakan di awal slice berikutnya.

| Tanggal | Temuan | Slice terkait | Tingkat | Status |
| --- | --- | --- | --- | --- |
| - | - | - | - | - |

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

## Usulan Fitur di Luar Roadmap

Usulan dicatat di sini dulu, mengikuti prosedur di `docs/ROADMAP.md` bagian "Menambah Fitur di Luar Daftar Ini". Belum ada usulan berarti belum ada yang boleh dikerjakan di luar daftar slice.

| Usulan | Sumber | Posisi/titik tempel | Dampak ke core | Status keputusan |
| --- | --- | --- | --- | --- |
| - | - | - | - | - |

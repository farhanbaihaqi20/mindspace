# ROADMAP.md — MindSpace / Campus Rhythm

Urutan pembangunan dari bawah ke atas (fondasi dulu, fitur kunci didahulukan, fitur pendukung terakhir). Daftar fitur dan prioritasnya diambil dari PRD v1.0.2 Bagian 5 (Scope MVP – MoSCoW) dan Bagian 7 (Functional Requirements per Modul), bukan karangan baru. Kriteria selesai tiap slice merujuk ke acceptance criteria modul terkait di PRD Bagian 7 dan rencana pengujian di PRD Bagian 16; agent wajib membaca bagian itu sebelum mengerjakan slice-nya.

Aturan prioritas dari PRD Bagian 5 yang mengikat seluruh roadmap ini: **bila waktu mepet, yang dipotong adalah Digital Balance, Resource Center, Content Manager, animasi, dan dashboard dekoratif. Yang tidak boleh dipotong: RLS, validasi server, feasibility, reason, accept/reject dan versioning, timestamp timer, dan alur end-to-end.**

## Prinsip Urutan

1. Fondasi sebelum fitur: proyek, token desain, skema data, dan auth dibangun paling awal karena semua fitur menempel di sana.
2. Fitur Must selesai sebelum fitur Could dimulai. Urutan slice di bawah sudah mengikuti itu.
3. Core dikerjakan sebagai slice tersendiri sebelum UI yang memakainya, supaya logic-nya bisa diverifikasi lewat skenario PRD tanpa tercampur tampilan.
4. Tiap slice berakhir dengan aplikasi yang tetap bisa di-build dan dijalankan, supaya bisa dites manual kapan pun.
5. Dashboard dibangun bertahap: kerangka dan kartunya mengikuti data yang sudah tersedia (check-in dan task dulu, plan setelah planner, aktivitas setelah timer). Versi lengkapnya ditutup di S10.

## Titik Tempel Fitur

Setiap fitur di produk ini menempel di tempat yang sama polanya. Agent yang menambah atau mengubah fitur wajib menyebutkan kelimanya di rencana slice-nya:

| Lapisan | Isinya | Sumber kebenaran |
| --- | --- | --- |
| Route/halaman | route sesuai inventaris layar | `docs/DESIGN.md` Bagian 7 |
| Komponen UI | komponen bersama + komponen khusus fitur | `docs/DESIGN.md` Bagian 5 |
| Operasi server | Server Action / kontrak operasi fitur itu | PRD Bagian 12 dan Framework |
| Data | tabel, kolom, enum, RLS | PRD Bagian 11 dan Framework |
| State | state machine dan status yang berlaku | PRD Bagian 8 dan Framework |

Fitur yang tidak bisa ditunjuk titik tempelnya di dokumen tidak boleh dikarang; berhenti dan tanyakan (aturan grounding di AGENTS.md).

## Daftar Slice

Status tiap slice dicatat di `PROGRESS.md`, bukan di file ini.

### S0 — Fondasi proyek dan design system
- Isi: setup Next.js + TypeScript + Tailwind + shadcn/ui sesuai stack terkunci, token `docs/DESIGN.md` masuk ke theme Tailwind, komponen bersama dibangun satu kali dari Dashboard (Sidebar, NavItem, Header, BottomNavigation, Button, Input/Field, Badge, Pill, Card), shell aplikasi dan routing semua halaman sebagai halaman kosong yang benar layout-nya, halaman Landing statis sesuai frame.
- Prasyarat: tidak ada.
- Sumber: `docs/DESIGN.md`, AGENTS.md bagian Stack dan Aturan Desain.

### S1 — Skema data, RLS, dan kontrak dasar
- Isi: migrasi skema lengkap sesuai model data kanonis, RLS per tabel, enum sesuai Framework, seed minimal (kategori dan data awal yang memang ada di dokumen, bukan karangan).
- Gerbang keputusan (wajib diputuskan dan dicatat sebelum slice ini selesai): bentuk JSON `active_hours` (CON-13, belum ditetapkan di dokumen).
- Prasyarat: S0.
- Sumber: PRD Bagian 11, `docs/Framework_and_States.md`, PRD Bagian 20 untuk daftar konflik.

### S2 — Authentication dan proteksi route
- Isi: register, login, logout, session, pembuatan profil saat register, proteksi semua route privat (route privat tanpa session diarahkan ke Login dan tidak mengirim data privat).
- Prasyarat: S1.
- Sumber: PRD Bagian 7.a dan 6.3 (journey acceptance).

### S3 — Onboarding dan profil dasar
- Isi: onboarding (timezone, focus preference, active hours), resume onboarding saat login kembali bila belum lengkap, halaman Settings & Profile untuk edit profil dan preferensi.
- Prasyarat: S2. Memakai bentuk `active_hours` yang dikunci di S1.
- Sumber: PRD Bagian 7.a dan 7.j.

### S4 — Task Management (Must)
- Isi: CRUD task, archive, status todo/in_progress/completed/cancelled, field wajib title/deadline_at/estimated_minutes (CON-02), priority enum low/normal/high/urgent dengan label UI "Tingkat kepentingan" (CON-15), difficulty dan category.
- Prasyarat: S3.
- Sumber: PRD Bagian 7.c dan Bagian 8 (state machine task).

### S5 — Daily Check-in (Must)
- Isi: satu check-in per user per local_date (timezone profil, lewat date-fns-tz), mood/energy/stress/focus skala 1-5, sleep_minutes opsional (CON-01), edit/upsert di hari yang sama, skip diperbolehkan, fallback transparan untuk planner bila tidak ada check-in (CON-03).
- Gerbang keputusan: arah skala 1-5 (dokumen tim belum mengunci; konfirmasi sebelum implementasi, jangan menebak).
- Prasyarat: S3 (paralel dengan S4 boleh, tidak saling bergantung).
- Sumber: PRD Bagian 7.b.

### S6 — Availability Blocks (Must)
- Isi: input blok waktu tersedia, validasi end > start dan benturan antar blok.
- Prasyarat: S4.
- Sumber: PRD Bagian 5 (MoSCoW) dan 7.d (input engine).

### S7 — Recommendation Engine (Must, core)
- Isi: service TypeScript rule-based: fallback tanpa check-in, skor urgency/priority, capacity dari availability dan active hours, split task, breaks, feasibility check dengan konflik/defisit eksplisit, reason per item, pembuatan draft plan dan versioning. Tanpa UI planner di slice ini.
- Gerbang keputusan: formula skor masih [ASUMSI] di PRD (bobot usulan 0,60/0,40); konfirmasi sebelum dikunci sebagai konfigurasi terpusat. Menyentuh core: ikuti aturan tanya dulu di AGENTS.md.
- Verifikasi khusus: jalankan skenario di PRD Bagian 10 dan kasus uji terkait di Bagian 16, laporkan hasil per skenario.
- Prasyarat: S4, S5, S6.
- Sumber: PRD Bagian 7.d dan Bagian 10.

### S8 — Planner UI: review, accept, reject (Must)
- Isi: halaman Adaptive Planner memakai engine S7: generate selalu aksi manual pengguna (CON-08 versi Spesifikasi), tampilkan reason dan feasibility, partial draft boleh dengan task unplaced yang eksplisit (CON-09 versi Spesifikasi), edit draft menghasilkan versi baru, accept mengaktifkan plan, reject tidak mengubah accepted plan sebelumnya, draft belum diterima tidak dianggap jadwal aktif di Dashboard.
- Prasyarat: S7.
- Sumber: PRD Bagian 7.d, `docs/Spesifikasi_Produk.md` untuk CON-08/CON-09.

### S9 — Focus & Recovery Timer (Must)
- Isi: timer fokus untuk task atau umum, start/pause/resume/stop dengan timestamp server, fase break, recovery sesi terputus. Timer tidak otomatis mengubah status task menjadi completed.
- Gerbang keputusan: CON-12 penyimpanan fase break (rekomendasi PRD: satu row per phase) wajib dikunci sebelum slice dimulai.
- Prasyarat: S4. Sesudah S8 lebih baik, karena plan yang diterima adalah sumber sesi.
- Sumber: PRD Bagian 7.e.

### S10 — Dashboard lengkap (Must)
- Isi: prompt check-in hari ini, task aktif, accepted plan, aktivitas/timer, shortcut, dengan state loading/empty/error yang dibedakan dan data server terbaru.
- Prasyarat: S5, S8, S9.
- Sumber: PRD Bagian 7.i.

### S11 — Weekly / Personal Insight (Must)
- Isi: agregasi histori check-in, task, dan sesi fokus; grafik Recharts dan narasi deskriptif; ambang minimum data dengan keadaan insufficient_data yang menampilkan coverage, tanpa mengarang pola.
- Prasyarat: S5, S9 (butuh histori dari keduanya).
- Sumber: PRD Bagian 7.g.

### S12 — Profil, privasi, dan hapus akun/data (Must)
- Isi: lengkapi Settings: info privasi, hapus data dan hapus akun dengan konfirmasi.
- Gerbang keputusan: CON-20 kebijakan retensi/hapus belum final; konfirmasi sebelum implementasi.
- Prasyarat: S3.
- Sumber: PRD Bagian 7.j.

### S13 — Digital Balance Tracker (Could)
- Isi: log screen time manual, kategori, agregasi, target bila ada, edit dan soft delete. Tanpa integrasi screen time OS (Won't di PRD).
- Prasyarat: S10. Hanya dikerjakan setelah semua Must selesai.
- Sumber: PRD Bagian 7.f.

### S14 — Resource Center dan Content Management (Could)
- Isi: daftar artikel/direktori berkategori dengan verified_at dan owner, halaman Content Management tanpa akses ke data personal. Konten hanya dari data terverifikasi yang disediakan tim; kontak dan layanan kampus tidak boleh dikarang.
- Prasyarat: S10. Hanya dikerjakan setelah semua Must selesai.
- Sumber: PRD Bagian 7.h.

### S15 — Penutup: end-to-end, demo, deploy
- Isi: jalankan alur end-to-end lengkap sesuai PRD Bagian 6 (first-time user dan daily operating), perbaiki temuan, deploy ke Vercel, siapkan kebutuhan demo sesuai PRD Bagian 17.
- Prasyarat: semua slice Must selesai (S0-S12).

## Menambah Fitur di Luar Daftar Ini

Fitur baru (dari pemilik proyek atau usulan agent) tidak langsung dikerjakan. Urutannya:

1. Tentukan posisinya: masuk MoSCoW yang mana, dan slice mana yang paling dekat atau apakah perlu slice baru. Catat dulu di `PROGRESS.md` sebagai usulan.
2. Sebutkan titik tempelnya (route, komponen, operasi server, tabel/enum, state) dan slice prasyaratnya. Yang tidak bisa ditunjuk di dokumen berarti perlu keputusan pemilik proyek dulu.
3. Nilai dampaknya ke core feature. Menyentuh core berarti wajib konfirmasi, dan bila pasti merusak, wajib tawarkan alternatif (aturan di AGENTS.md).
4. Setelah disetujui, fitur masuk sebagai slice dengan kriteria selesai yang merujuk ke dokumen, baru dikerjakan.

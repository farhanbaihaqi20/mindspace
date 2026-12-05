# PRD MindSpace Campus Rhythm v1.0.2

MINDSPACE

CAMPUS RHYTHM

Find Your Rhythm, Not Just Your Deadline.

PRODUCT REQUIREMENTS DOCUMENT

PRD v1.0  |  3 Desember 2026

| Identitas | Keterangan |
| --- | --- |
| Produk | MindSpace / Campus Rhythm |
| Jenis | Wellbeing-aware productivity platform berbasis web untuk mahasiswa |
| Kompetisi | TECHCOMFEST 2027 – Web Application; Smart Lifestyle & Digital Wellbeing |
| Batas pengumpulan | 18 Desember 2026, 23.59 WIB |
| Tim | Maksimal 3 orang: PM/Lead, Designer Figma, Developer |
| Status | Draft kerja untuk desain, implementasi, pengujian, dan demo |
| Sumber | Concept Brief; Flowchart System; Workflow Produk & Operasional; Framework, Architecture & State Management |

| Prinsip produk: MindSpace adalah pendamping refleksi dan produktivitas. Sistem memberi rekomendasi, bukan perintah; pengguna tetap memegang kendali atas tugas dan jadwal. |
| --- |

Penanda [ASUMSI] berarti keputusan implementasi yang tidak ditetapkan eksplisit oleh sumber. [PERLU KEPUTUSAN] berarti tim harus mengunci keputusan. Usulan tambahan tidak otomatis masuk scope MVP.


## Kontrol Dokumen

| Versi | Tanggal | Perubahan | Status |
| --- | --- | --- | --- |
| 1.0 | 3 Desember 2026 | Penyusunan PRD lengkap berdasarkan empat dokumen sumber dan konteks kompetisi. | Draft kerja |
| 1.0.1 | 5 Desember 2026 | Jadwal roadmap Bagian 18 digeser karena tahap 1 baru dimulai 5 Desember; pilot disesuaikan. Bagian 20 tidak diubah. | Draft kerja |
| 1.0.2 | 5 Desember 2026 | Keputusan skema tahap 1–2 dikunci (CON-01 sampai CON-07, CON-13 sampai CON-15); tenggat keputusan lain dan CON-18 disesuaikan dengan roadmap baru. | Draft kerja |

| Peran | Tanggung jawab |
| --- | --- |
| PM / Lead | Scope, prioritas, aturan produk, acceptance, konflik, validasi, QA, demo/submission. |
| Designer Figma | User flow, wireframe, design system, state UI, responsivitas, aksesibilitas, handoff. |
| Developer | Next.js/Supabase, data model, RLS, services, integrasi, deployment, pengujian teknis. |

MoSCoW: Must = wajib untuk submission MVP; Should = penting tetapi bisa ditunda jika alur inti terancam; Could = opsional; Won’t = secara eksplisit di luar MVP.


## Daftar Isi

Asumsi, Batas Interpretasi, dan Konflik Antar Dokumen

1. Ringkasan Eksekutif

2. Latar Belakang & Masalah

3. Tujuan, Non-Tujuan, dan Metrik Keberhasilan

4. Persona & Aktor

5. Scope MVP – MoSCoW

6. User Journey End-to-End

7. Functional Requirements per Modul

8. State Machine & Status

9. Aturan Bisnis

10. Spesifikasi Recommendation Engine

11. Model Data

12. Kontrak API / Server Actions

13. Kebutuhan UI/UX Tingkat Tinggi

14. Requirement Non-Fungsional

15. Privasi, Etika, dan Wellbeing Safeguards

16. Rencana Pengujian

17. Rencana Demo & Pengumpulan TECHCOMFEST

18. Roadmap & Pembagian Tugas

19. Risiko & Mitigasi

20. Konflik & Keputusan Terbuka

21. Lampiran – Traceability Matrix


## Asumsi, Batas Interpretasi, dan Konflik Antar Dokumen


### A. Asumsi kerja

| ID | Asumsi | Dasar |
| --- | --- | --- |
| ASM-01 | MindSpace nama utama; Campus Rhythm identitas pendamping. | Concept Brief hlm. 1. |
| ASM-02 | Mahasiswa satu-satunya pengguna utama MVP; Content Manager opsional. | Workflow hlm. 2. |
| ASM-03 | Engine rule-based TypeScript; AI generatif bukan kebutuhan MVP. | Framework hlm. 17. |
| ASM-04 | Check-in sukarela dan field dapat dilewati. | Concept Brief hlm. 4; Flowchart hlm. 4. |
| ASM-05 | Tanggal harian mengikuti timezone profil; timestamp disimpan UTC. | Workflow hlm. 13; Framework hlm. 6. |
| ASM-06 | Tujuh hari data merupakan ambang awal insight, bukan standar ilmiah. | Framework hlm. 17. |
| ASM-07 | Satu codebase Next.js + Supabase. | Framework hlm. 3; Concept Brief hlm. 6. |
| ASM-08 | Target metrik pilot adalah target internal awal, bukan benchmark eksternal. | Target internal tim. |
| ASM-09 | Pilot 14 hari penuh tidak dapat selesai sebelum submission; pilot dimulai setelah alpha usable (7 Des) dan durasi aktual dilaporkan. | Roadmap Bagian 18. |
| ASM-10 | Tipe SQL yang tidak disebutkan sumber dipetakan ke tipe PostgreSQL lazim. | Framework hlm. 6. |


### B. Konflik yang harus dicatat

| ID | Area | Perbedaan sumber | Rekomendasi PRD | Keputusan terbuka |
| --- | --- | --- | --- | --- |
| CON-01 | Check-in | Concept Brief: mood/energy/stress/focus; Flowchart/Workflow/Framework menambah tidur/sleep_minutes. | sleep_minutes opsional; input parsial. | Final: sleep_minutes opsional, tampil di MVP. |
| CON-02 | Task | Flowchart: title/deadline/duration/difficulty; Workflow/Framework menambah description/priority/category. | Ikuti field Framework; priority default bila kosong. | Final: field Framework; wajib title, deadline_at, estimated_minutes. |
| CON-03 | No check-in | Flowchart minta data kurang; Workflow/Framework menyediakan fallback. | Planner tetap jalan dengan preference dasar; tampilkan label fallback. | Final: check-in opsional, planner pakai fallback. |
| CON-04 | Tabel | Concept: users/schedule_blocks/digital_habits; Framework: profiles/schedule_plans/schedule_items/digital_activity_logs. | Framework jadi canonical schema. | Final: skema Framework dipakai semua artefak. |
| CON-05 | Check-in history | Flowchart/Workflow mencatat perubahan; Framework audit bila perlu, tanpa tabel khusus. | MVP created_at/updated_at; history nilai lama butuh keputusan. | Final: tanpa tabel audit; created_at/updated_at. |
| CON-06 | Onboarding target | Workflow menyebut target sederhana, schema profiles tidak punya kolom target. | Jangan menambah kolom tanpa keputusan; tunda target. | Final: target onboarding ditunda. |
| CON-07 | Task deletion | Flowchart soft delete/arsip; Workflow membedakan cancelled dari archive; Framework archived_at. | cancelled = pembatalan; archived_at = soft delete. | Final: cancelled = status, archived_at = soft delete. |
| CON-08 | Engine trigger | Flowchart menyebut perubahan data; Workflow tombol Generate Plan/perubahan penting. | Perubahan menandai stale; generate tetap aksi pengguna. | Tidak auto-activate/overwrite. |
| CON-09 | Infeasible | Flowchart konflik/opsi; Framework engine/plan failed. | Partial draft boleh jika unplaced tasks eksplisit; tanpa item valid = failed. | [ASUMSI] kunci perilaku partial. |
| CON-10 | Insight threshold | Framework menyebut 7 hari sebagai awal; Workflow tidak menetapkan angka. | Ambang awal 7 hari data; tampilkan coverage. | Kalibrasi melalui pilot. |
| CON-11 | Resource report | Workflow meminta konten dapat dilaporkan; Framework tidak punya tabel report. | Aktifkan hanya jika kanal/owner dan penyimpanan diputuskan. | Report in-app masuk MVP? |
| CON-12 | Focus phase | Framework status + phase focus/break; Workflow recovery sesudah fokus. | Satu record per phase sebagai opsi awal. | [ASUMSI] tentukan satu row atau dua row. |


## 1. Ringkasan Eksekutif


### 1.1 Deskripsi produk

MindSpace / Campus Rhythm adalah wellbeing-aware productivity platform berbasis web untuk membantu mahasiswa mengatur aktivitas akademik, organisasi, pekerjaan, dan kehidupan pribadi dengan mempertimbangkan deadline, estimasi durasi, waktu tersedia, serta kondisi harian yang mereka laporkan sendiri.

Tagline: “Find Your Rhythm, Not Just Your Deadline.” Produk menghubungkan refleksi singkat, pengelolaan tugas, perencanaan adaptif, sesi fokus/pemulihan, dan insight personal dalam satu alur.


### 1.2 Masalah

Beban aktivitas: deadline bertumpuk, tugas besar, dan kegiatan lain menyulitkan prioritas serta pembagian waktu.

Kebiasaan digital: perangkat mendukung belajar/komunikasi, tetapi penggunaan hiburan dan media sosial juga mengambil waktu.

Produktivitas tanpa pemulihan: to-do list berfokus pada pekerjaan selesai, bukan apakah rencana realistis bagi kapasitas dan kebutuhan jeda.


### 1.3 Solusi: framework I-O-A-F

| Tahap | Pertanyaan | Fitur/proses | Output |
| --- | --- | --- | --- |
| Input | Bagaimana kondisi/kebutuhan hari ini? | Daily Check-in, tasks, availability, preferences, digital habits. | Data kondisi dan kebutuhan tervalidasi. |
| Organize | Apa yang perlu dikerjakan dan kapan? | Task management, deadline analysis, priority calculation, time allocation. | Daftar tugas dan batas waktu terstruktur. |
| Adapt | Bagaimana rencana disesuaikan dengan kapasitas? | Adaptive Recommendation Engine, Smart Planner, Focus & Recovery. | Draft jadwal personal untuk ditinjau. |
| Feedback | Apa yang terjadi setelah rencana dijalankan? | Task history, focus sessions, weekly insight, user feedback. | Histori dan pola deskriptif. |


### 1.4 Pengguna dan nilai unik

Target adalah mahasiswa aktif yang menghadapi beberapa deadline, membagi waktu antara kuliah/organisasi/pekerjaan/kehidupan pribadi, serta ingin mengenali kebiasaan digital dan pola produktivitas. Nilai unik MindSpace adalah rekomendasi yang menghubungkan deadline dan kepentingan dengan kapasitas yang dilaporkan pengguna, disertai alasan yang dapat diperiksa dan kendali edit/accept/reject.


### 1.5 Batasan

| Batas wellbeing: MindSpace bukan alat diagnosis, terapi, konseling, atau layanan krisis. Skor mood, energy, stress, focus, dan sleep adalah input refleksi subjektif; sistem tidak memberi label klinis atau mengklaim sebab-akibat. |
| --- |

Tidak mencakup diagnosis/penilaian klinis/prediksi gangguan mental.

Tidak menggantikan layanan profesional atau krisis.

Tidak memaksa produktivitas dengan mengorbankan istirahat.

Tidak mengintegrasikan screen time otomatis Android/iOS pada MVP.

Tidak menyediakan dashboard institusi untuk memantau individu.

Tidak membuat jadwal palsu yang melampaui waktu tersedia.

Tidak mengaktifkan rekomendasi sebelum pengguna menyetujuinya.


### 1.6 Hasil submission

| Artefak | Kriteria kesiapan |
| --- | --- |
| Web ter-hosting | URL dapat diakses dan alur inti berjalan tanpa bug fatal. |
| Repository GitHub | Source code dapat diperiksa/dijalankan/dijelaskan; tidak ada secret atau data pribadi. |
| Video demo 3–4 menit | Satu skenario end-to-end termasuk perubahan input dan rekomendasi. |


## 2. Latar Belakang & Masalah


### 2.1 Konteks

Mahasiswa menjalani aktivitas akademik bersamaan dengan organisasi, pekerjaan, komunikasi, dan kehidupan pribadi. Aktivitas tersebut menggunakan waktu dan perhatian yang sama. Produk menghubungkan beban tugas, waktu kosong, dan kondisi subjektif harian agar pengguna dapat menilai rencana sebelum menerapkannya.


### 2.2 Tiga titik masalah

| ID | Titik masalah | Deskripsi | Implikasi produk |
| --- | --- | --- | --- |
| PRB-01 | Beban aktivitas | Deadline bertumpuk, tugas besar, dan kegiatan lain membuat prioritas serta pembagian waktu sulit. | Task Management, deadline analysis, availability blocks, urgency/prioritas. |
| PRB-02 | Kebiasaan digital | Perangkat membantu belajar tetapi hiburan dan scrolling juga perlu disadari. | Digital Balance manual (opsional), agregasi netral. |
| PRB-03 | Produktivitas tanpa pemulihan | To-do list berfokus pada tugas selesai, bukan realisme rencana bagi pengguna. | Adaptive Planner, jeda, feasibility, Focus & Recovery. |


### 2.3 Data riset sebagai sinyal konteks

| Temuan Concept Brief | Angka | Denominator | Interpretasi yang diperbolehkan |
| --- | --- | --- | --- |
| Kesulitan manajemen waktu | 65% (1.700) | 2.983 responden pada bagian faktor psikososial/akademik. | Proporsi responden pada bagian itu yang melaporkan kesulitan manajemen waktu. |
| Media sosial 3–5 jam/hari | 48,3% (1.263) | 2.617 responden pada bagian sosial dan budaya. | Proporsi responden pada bagian itu yang melaporkan durasi tersebut. |

Sumber dalam Concept Brief: survei terhadap 4.365 mahasiswa sarjana di tiga perguruan tinggi negeri; data dikumpulkan pada 2022–2023 dan dipublikasikan pada 2025. Referensi yang dicantumkan: Ekawati, F. M. et al. (2025), “The health and wellbeing of undergraduate students in Indonesia: descriptive results of a survey in three public universities”, Scientific Reports, 15, 11731, DOI: 10.1038/s41598-025-90527-w.

| Batas interpretasi: Denominator berbeda karena jumlah responden yang mengisi bagian kuesioner tidak sama. Sampel tiga kampus bukan representasi otomatis seluruh mahasiswa Indonesia. Temuan memberi konteks, bukan bukti sebab-akibat atau bukti efektivitas MindSpace. |
| --- |


### 2.4 Rumusan masalah produk

Mahasiswa membutuhkan alat sederhana yang menghubungkan kondisi harian yang dilaporkan, beban tugas, dan waktu tersedia untuk menyusun rencana aktivitas yang lebih realistis serta memberi ruang bagi jeda.


### 2.5 Batas validitas

Jangan menyebut angka sebagai prevalensi seluruh mahasiswa Indonesia.

Jangan menyimpulkan media sosial menyebabkan kesulitan manajemen waktu.

Jangan memakai data tersebut untuk diagnosis/skor risiko/prediksi klinis.

Keberhasilan produk harus diuji melalui usability dan metrik penggunaan, bukan disimpulkan dari statistik latar belakang.


## 3. Tujuan, Non-Tujuan, dan Metrik Keberhasilan


### 3.1 Tujuan

Membantu pengguna mencatat kondisi harian secara sukarela sebagai input subjektif.

Mengatur tugas, deadline, durasi, kepentingan, dan waktu kosong.

Menghasilkan draft jadwal yang mempertimbangkan urgency, priority, kapasitas, jeda, dan feasibility.

Mempertahankan kendali pengguna melalui edit, accept, dan reject.

Mencatat hasil task dan focus session untuk ringkasan mingguan.


### 3.2 Non-tujuan

Diagnosis atau pengukuran gangguan kesehatan mental.

Terapi, konseling, layanan profesional, atau layanan krisis.

Pemantauan otomatis screen time.

Akses dosen/kampus/organisasi terhadap check-in individu.

Social feed, komunitas besar, leaderboard, dan dashboard institusi pada MVP.


### 3.3 Metrik dan target pilot

| Metrik | Definisi operasional | Target [ASUMSI] | Pengukuran |
| --- | --- | --- | --- |
| Activation rate | Akun baru yang menyelesaikan onboarding dan check-in pertama ÷ akun baru berhasil dibuat × 100%. | ≥70% | onboarding_completed + check-in pertama. |
| Weekly retention | Pengguna aktif minggu 2 ÷ pengguna aktif minggu 1 × 100%; aktif = minimal satu aksi bermakna (check-in/task/planner/timer). | ≥40% | Distinct user_id per minggu; bedakan view-only. |
| Planner acceptance | Draft accepted langsung atau diedit lalu accepted ÷ seluruh draft ditampilkan × 100%. | ≥50% | plan_generated/edited/accepted/rejected. |
| Task completion | Task jatuh tempo berstatus completed ÷ seluruh task jatuh tempo non-arsip pada periode × 100%. | ≥50% | Hitung cohort berdasar deadline; cancelled terpisah. |
| User satisfaction | Rata-rata skor kepuasan skala 1–5 disertai komentar. | ≥4,0/5 | Survei sukarela; laporkan n dan response rate. |
| Reliability | Core request sukses ÷ seluruh core request tercatat; jumlah bug kritis. | ≥95%; 0 blocker/P0 | Auth, check-in, task, planner, focus, insight. |

Concept Brief menyarankan pilot 30–50 mahasiswa sukarela selama 14 hari. Target persentase pada tabel merupakan sasaran internal awal, bukan benchmark eksternal dan bukan hasil yang sudah dicapai.


### 3.4 Guardrail

Jangan mewajibkan check-in demi menaikkan activation.

Analisis planner rejection bersama alasan penolakan; jangan menyalahkan pengguna.

Task completion bukan satu-satunya ukuran wellbeing.

Insight harus menunjukkan periode dan jumlah hari data.

Hasil pilot dilaporkan agregat; jawaban check-in individu tidak dibagikan.


## 4. Persona & Aktor


### 4.1 Persona utama: Mahasiswa

| Aspek | Deskripsi |
| --- | --- |
| Kebutuhan | Mengelola beberapa deadline, aktivitas kampus/kerja, slot waktu, dan jeda. |
| Tujuan | Mendapat rencana masuk akal, memahami alasan rekomendasi, mengevaluasi aktivitas tercatat. |
| Perilaku | Check-in penuh/sebagian/skip; task CRUD; input availability; edit/accept/reject plan; focus timer; insight. |
| Kekhawatiran | Privasi check-in; rekomendasi menghakimi; jadwal terlalu padat; data gagal tersimpan. |
| Hak akses | Hanya record akun sendiri; tidak melihat data user lain atau mengelola resource. |


### 4.2 Aktor dan batas akses

| Aktor | Tanggung jawab | Batas akses |
| --- | --- | --- |
| Mahasiswa/User | Check-in, task, planner, timer, digital log bila aktif, insight sendiri. | Hanya data milik akun sendiri. |
| MindSpace System | Validasi, algoritma, penyimpanan plan, agregasi histori, rekomendasi. | Mengikuti izin; tidak mengubah jadwal aktif tanpa acceptance. |
| Content Manager (opsional) | Memelihara artikel self-care dan direktori dukungan kampus. | Hanya mengelola konten; tidak membuka check-in pribadi. |
| Tim Pengembang | Konfigurasi, monitoring, keamanan, perbaikan. | Akses operasional dibatasi; data sintetis untuk demo. |


### 4.3 Matriks hak akses

| Data/aksi | Pemilik | User lain | Content Manager | Developer |
| --- | --- | --- | --- | --- |
| Profil/check-in/task/plan/session/insight | CRUD fitur sendiri | Tidak ada | Tidak ada | Operasional terbatas |
| Resource published | Read | Read | Read | Read/operasional |
| Resource draft/edit | Tidak | Tidak | Jika role aktif | Operasional terbatas |
| Delete akun/data sendiri | Dengan konfirmasi | Tidak | Tidak | Tidak tanpa prosedur |
| Dashboard institusi | Tidak tersedia | Tidak tersedia | Tidak tersedia | Tidak tersedia |


## 5. Scope MVP – MoSCoW

| Fitur/area | Prioritas | Isi scope |
| --- | --- | --- |
| Authentication & Onboarding | Must | Register/login/logout, session, profil, timezone, focus preference, active hours, resume onboarding. |
| Daily Wellbeing Check-in | Must | Satu check-in per user/local_date; mood/energy/stress/focus; sleep_minutes opsional; edit/upsert/skip. |
| Task Management | Must | CRUD/archive; todo/in_progress/completed/cancelled; deadline, durasi, difficulty, priority, category. |
| Adaptive Planning / Engine | Must | Fallback, urgency/priority, capacity, split, breaks, feasibility, reason, draft, edit/accept/reject, versioning. |
| Availability Blocks | Must | Input waktu tersedia dan validasi end > start/benturan. |
| Focus & Recovery Timer | Must | Task/general focus, start/pause/resume/stop, break phase, timestamp, recovery. |
| Weekly / Personal Insight | Must | Histori check-in/task/session, minimum data, grafik dan narasi deskriptif. |
| Dashboard | Must | Check-in prompt, task, accepted plan, activity, shortcuts, query state. |
| Profile/Privacy/Delete | Must | Edit profil, timezone, privacy info, delete data/account dengan konfirmasi. |
| Digital Balance Tracker | Could | Manual log, kategori, agregasi, target bila ada, edit/soft delete. |
| Resource Center | Could | Artikel/direktori terverifikasi, kategori, verified_at, owner. |
| Content Manager | Could | Pengelolaan resource bila waktu tersedia; tanpa akses data personal. |
| Target onboarding | Ditunda | Di luar MVP; belum ada kolom kanonis di Framework. |
| Audit nilai lama check-in | Ditunda | Di luar MVP; hanya created_at/updated_at, tanpa tabel history. |
| Integrasi screen time OS | Won’t | Di luar MVP. |
| Diagnosis/terapi/krisis | Won’t | Dilarang positioning produk. |
| Dashboard institusi/pemantauan individu | Won’t | Di luar MVP. |
| Backend terpisah/AI generatif | Won’t | Tidak dibutuhkan untuk alur inti. |

| Aturan pemotongan scope: Jika waktu mepet, potong Digital Balance, Resource Center, Content Manager, animasi, dan dashboard dekoratif. Jangan potong RLS, validasi server, feasibility, reason, accept/reject/versioning, timer timestamp, atau E2E. |
| --- |


## 6. User Journey End-to-End


### 6.1 First-time user

| Tahap | Aksi pengguna/sistem | Decision & alternatif | Sumber |
| --- | --- | --- | --- |
| Landing | Buka aplikasi; pilih Register/Login. | Sudah login? Ya → profile check; tidak → auth. | S2 p.3; S3 p.3 |
| Register | Isi nama, email, password; validasi. | Tidak valid/email terpakai → error dan tetap di auth; valid → create account/profile. | S2 p.3; S3 p.3 |
| Login | Isi kredensial, buat session. | Kredensial/session invalid → error; valid → profile check. | S2 p.3; S4 p.13 |
| Profile | Muat profil dan cek lengkap. | Lengkap → dashboard; belum → onboarding. | S2 p.2–3 |
| Onboarding | Timezone, focus preference, active hours dan preferensi. | Preferensi opsional dapat dilewati; abandonment disimpan dan dilanjutkan saat login berikutnya. | S3 p.3; S4 p.6 |
| Dashboard awal | Ajakan check-in dan tombol tambah task. | Check-in boleh dilewati; task list dan timer tetap dapat digunakan. | S3 p.2–3 |


### 6.2 Daily operating

| Tahap | Aksi | Decision & alternatif | Sumber |
| --- | --- | --- | --- |
| Dashboard | Ambil check-in, task aktif, jadwal, ringkasan. | Data server terbaru; loading/error/refetch dibedakan. | S3 p.4 |
| Check-in | Isi/update atau skip; jika ada tampilkan data terakhir. | Tidak ada check-in → fallback transparan. | S2 p.2,4; S3 p.4–5 |
| Task/availability | Tambah/perbarui task dan waktu tersedia. | Task kosong → empty state + CTA. | S2 p.2,5; S3 p.4,6 |
| Generate Plan | Validasi input, analisis prioritas, susun slot, cek feasibility. | Data inti kurang → minta data; check-in boleh fallback; tidak feasible → konflik/defisit. | S2 p.6; S3 p.7 |
| Review | Lihat reason; edit, accept, atau reject. | Edit versi baru; accept aktif; reject tidak mengubah jadwal lama. | S2 p.6; S3 p.7 |
| Execution | Timer atau update status task. | Timer tidak otomatis complete task. | S2 p.7; S3 p.8 |
| Feedback | Simpan timestamp dan perbarui histori. | Mutation gagal → pertahankan input/status dan retry. | S3 p.4–5,8 |
| Insight | Tampilkan ringkasan bila cukup data. | Data kurang → insufficient_data; tidak mengarang pola. | S2 p.9; S3 p.10 |


### 6.3 Journey acceptance

Given session tidak valid; When route privat dibuka; Then sistem mengarahkan ke Login dan tidak mengirim data privat.

Given onboarding belum lengkap; When pengguna login kembali; Then onboarding dilanjutkan.

Given check-in dilewati; When Task Management dibuka; Then task tetap dapat digunakan dan planner menjelaskan fallback.

Given draft belum diterima; When dashboard dimuat; Then draft tidak dianggap jadwal aktif.

Given draft ditolak; When planner dibuka kembali; Then accepted plan sebelumnya tetap.

Given data insight tidak cukup; When Insight dibuka; Then insufficient_data dan coverage ditampilkan.


## 7. Functional Requirements per Modul

Seluruh requirement pada bagian ini diturunkan dari langkah, diamond/keputusan, jalur alternatif, dan acceptance criteria dokumen Flowchart serta Workflow. Prioritas Must/Should/Could mengikuti MoSCoW. “Trigger otomatis” pada input berubah berarti penandaan data/planner stale; bukan penerimaan jadwal otomatis.


### 7.a Authentication & Onboarding

Tujuan: Mengelola akun, session, profil, preferensi awal, dan proteksi halaman privat.

Trigger: Pengguna membuka landing page, memilih Register/Login, atau membuka kembali aplikasi.

Prasyarat: Browser dan koneksi tersedia; email dapat digunakan; Supabase Auth dikonfigurasi.


### Langkah utama

1. Landing page menyediakan Register dan Login.

2. Untuk Register, pengguna mengisi nama, email, password; client memvalidasi sebelum request.

3. Server memvalidasi ulang; Supabase Auth membuat akun; profil dibuat dengan id yang sama dengan auth.users.id.

4. Untuk Login, sistem memeriksa kredensial dan membuat session.

5. Sistem memuat profil dan memeriksa onboarding_completed.

6. Jika belum lengkap, tampilkan onboarding: timezone, focus_preference, dan active_hours (target sederhana ditunda dari MVP).

7. Preferensi opsional dapat dilewati; simpan status onboarding agar dapat dilanjutkan saat login berikutnya.

8. Simpan preferensi minimum dan arahkan ke dashboard.


### Aturan bisnis

Route privat wajib memeriksa session di server.

Satu profil per auth user; profiles.id = auth.users.id.

Jangan membocorkan apakah email terdaftar bila provider dapat memberi pesan generik.

Timezone wajib memiliki default yang jelas; nilai final harus tersimpan pada profil.

Preferensi opsional tidak boleh memblokir akses task/timer.


### Alternatif / error

Email telah dipakai → pesan yang aman dan tautan Login.

Password tidak memenuhi aturan → validasi spesifik.

Session tidak valid/kedaluwarsa → unauthenticated/login ulang.

Onboarding ditinggalkan → tandai belum lengkap dan lanjutkan saat login berikutnya.

Supabase/profile gagal → jangan berpura-pura akun siap; tampilkan error dan mekanisme retry yang aman.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-AUTH-01 | Register memvalidasi nama, email, dan password pada client serta server. | Must | Given Form Register dibuka; When Submit data yang tidak valid; Then request ditolak, field error ditampilkan, dan akun tidak dibuat. |
| FR-AUTH-02 | Membuat akun Supabase Auth dan satu profiles row dengan id yang sama. | Must | Given Data registrasi valid; When Register berhasil; Then account tersedia dan tepat satu profile memiliki id = auth.users.id. |
| FR-AUTH-03 | Login membuat session valid melalui Supabase Auth. | Must | Given Akun terdaftar; When Kredensial valid dikirim; Then session tersedia dan pengguna diarahkan sesuai status onboarding. |
| FR-AUTH-04 | Melindungi seluruh route privat berdasarkan session di server. | Must | Given Belum ada session valid; When Pengguna membuka route privat; Then request dialihkan ke Login dan data privat tidak dirender. |
| FR-AUTH-05 | Memeriksa kelengkapan profil dan melanjutkan onboarding. | Must | Given Session valid; When onboarding_completed=false; Then pengguna masuk onboarding; jika true langsung ke dashboard. |
| FR-AUTH-06 | Menyimpan timezone, focus preference, dan active hours. | Must | Given Pengguna mengisi onboarding; When Simpan onboarding; Then profil memuat preferensi yang tervalidasi. |
| FR-AUTH-07 | Mengizinkan preferensi opsional dilewati dan onboarding dilanjutkan. | Must | Given Pengguna berada di onboarding; When Lewati field opsional atau meninggalkan proses; Then akun tetap dapat login; onboarding belum lengkap dilanjutkan saat login berikutnya. |
| FR-AUTH-08 | Menyediakan logout dan menangani session expiry. | Must | Given Session aktif; When Logout atau session expired; Then session diakhiri/dinyatakan invalid dan route privat tidak dapat diakses. |


### 7.b Daily Wellbeing Check-in

Tujuan: Menyediakan refleksi harian subjektif sebagai input opsional planner, bukan asesmen klinis.

Trigger: Pengguna menekan Daily Check-in atau memperbarui jawaban hari ini.

Prasyarat: Session valid; timezone profil diketahui; local_date dihitung di server menggunakan timezone tersebut.


### Langkah utama

1. Sistem mencari check-in berdasarkan user_id dan local_date.

2. Jika sudah ada, tampilkan data terakhir; pengguna dapat memilih memperbarui atau tidak.

3. Jika belum ada atau pengguna memilih perbarui, tampilkan mood, energy, stress, focus, dan sleep_minutes.

4. Pengguna meninjau jawaban sebelum submit.

5. Client memvalidasi rentang; server memvalidasi ulang.

6. Buat atau update record yang sama; perbarui updated_at.

7. Catat event perubahan bila audit history diaktifkan.

8. Tandai input planner berubah/stale dan perbarui ringkasan dashboard.


### Aturan bisnis

Unique(user_id, local_date) menjamin satu record utama per hari lokal.

mood mengikuti enum very_low/low/neutral/good/very_good; energy/stress/focus integer 1–5; sleep_minutes opsional.

Pengguna dapat tidak mengisi check-in dan tetap menggunakan tasks/timer.

Input kosong tidak boleh diisi nilai rekaan.

Data parsial boleh disimpan; engine wajib menggunakan fallback hanya pada field yang dibutuhkan atau menyatakan personalisasi tidak tersedia.

Bahasa label netral dan non-diagnostik.


### Alternatif / error

Record sudah ada → tampilkan data lama; update hanya bila diminta.

Submit gagal → pertahankan input form dan izinkan retry.

Timezone berubah → tanggal lokal mengikuti nilai profil pada saat request.

Data parsial → planner menyatakan personalisasi wellbeing terbatas; tidak mengarang jawaban.

Audit jawaban lama tidak dapat dijamin tanpa keputusan implementasi tabel/event history.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-CHK-01 | Mencari check-in berdasarkan user_id dan tanggal lokal. | Must | Given Pengguna terautentikasi; When Buka check-in hari ini; Then data check-in hari itu ditampilkan atau form kosong disiapkan. |
| FR-CHK-02 | Mencegah check-in ganda pada user_id dan local_date yang sama. | Must | Given Belum/ sudah ada check-in; When Submit create/upsert untuk tanggal yang sama; Then hanya ada satu record utama dan record lama diperbarui. |
| FR-CHK-03 | Menyediakan field mood, energy, stress, focus, dan sleep_minutes opsional. | Must | Given Form check-in terbuka; When Pengguna mengisi sebagian/semua field; Then form menerima field opsional yang kosong dan tidak mengarang nilainya. |
| FR-CHK-04 | Memvalidasi enum mood dan skala energy/stress/focus. | Must | Given Form telah diisi; When Ada nilai di luar domain; Then submit ditolak dan pesan field ditampilkan. |
| FR-CHK-05 | Menyediakan review sebelum penyimpanan. | Must | Given Pengguna telah mengisi form; When Lanjut ke review; Then ringkasan jawaban ditampilkan sebelum submit. |
| FR-CHK-06 | Menyimpan atau memperbarui record dan timestamp. | Must | Given Input valid; When Pengguna konfirmasi submit; Then record tersimpan dan updated_at berubah; tidak membuat duplikat. |
| FR-CHK-07 | Mempertahankan input saat server gagal. | Must | Given Submit sedang berjalan; When Server mengembalikan error; Then form menampilkan error dan nilai input tetap tersedia untuk retry. |
| FR-CHK-08 | Menandai planner perlu dihitung ulang setelah input berubah. | Must | Given Check-in berhasil diubah; When Planner dibuka; Then sistem menggunakan input terbaru pada generation selanjutnya dan memberi status stale pada rekomendasi lama bila relevan. |
| FR-CHK-09 | Menampilkan ringkasan tanpa bahasa diagnosis. | Must | Given Check-in tersimpan; When Ringkasan ditampilkan; Then ringkasan hanya mengulang nilai/label reflektif tanpa kesimpulan klinis. |


### 7.c Task Management

Tujuan: Mengelola siklus tugas dari pembuatan hingga selesai, dibatalkan, atau diarsipkan.

Trigger: Pengguna membuka Task Management atau membuat/mengubah tugas dari planner.

Prasyarat: Session valid; user_id berasal dari session, bukan payload klien.


### Langkah utama

1. Pengguna memilih aksi tambah, edit, hapus/arsip, atau lihat.

2. Form task memuat title, description, deadline_at, estimated_minutes, difficulty, category, dan priority.

3. Validasi judul, deadline, durasi, dan enum.

4. Task baru disimpan dengan status todo.

5. Edit memperbarui field dan updated_at.

6. Mulai tugas mengubah status menjadi in_progress.

7. Selesaikan tugas mengubah status menjadi completed dan mengisi completed_at.

8. Batalkan tugas mengubah status menjadi cancelled.

9. Hapus/arsip meminta konfirmasi lalu mengisi archived_at.

10. Daftar task dan ringkasan/planner ditandai perlu diperbarui.


### Aturan bisnis

Task selalu milik user_id yang sedang login.

estimated_minutes harus > 0; availability block harus end > start.

difficulty: easy/medium/hard; priority: low/normal/high/urgent; category: academic/organization/personal/other.

Overdue diturunkan bila deadline terlewati dan status todo atau in_progress; bukan status database.

completed dan cancelled tidak dihitung overdue.

Task completed tidak otomatis dibuka kembali; fitur reopen belum menjadi requirement MVP.

Task cancellation berbeda dengan archive/soft delete.


### Alternatif / error

Data invalid → tampilkan field errors dan jangan simpan.

Deadline sudah lewat → izinkan input tetapi tampilkan label overdue dan opsi edit deadline.

Task bukan milik user/tidak ditemukan → 404/403 generik tanpa membocorkan record.

Konfirmasi hapus dibatalkan → tidak ada perubahan.

Task completed tidak dapat diselesaikan ulang; tidak ada transisi reopen kecuali diputuskan kemudian.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-TSK-01 | Menyediakan daftar dan detail task milik pengguna. | Must | Given Session valid; When Buka task list/detail; Then hanya task milik user yang ditampilkan. |
| FR-TSK-02 | Membuat task dengan field inti dan status awal todo. | Must | Given Session valid; When Submit task valid; Then task dibuat dengan user_id aktif dan status todo. |
| FR-TSK-03 | Memvalidasi title, deadline, estimated_minutes, difficulty, category, dan priority. | Must | Given Form task dikirim; When Ada field wajib kosong atau enum/rentang invalid; Then task tidak tersimpan dan field errors dikembalikan. |
| FR-TSK-04 | Memperbarui task dan timestamp. | Must | Given Task milik user ditemukan; When Pengguna menyimpan perubahan; Then field berubah dan updated_at diperbarui. |
| FR-TSK-05 | Mengubah todo menjadi in_progress. | Must | Given Task berstatus todo; When Pengguna mulai task; Then status menjadi in_progress. |
| FR-TSK-06 | Menyelesaikan task dan mengisi completed_at. | Must | Given Task belum cancelled; When Pengguna menandai selesai; Then status completed dan completed_at terisi. |
| FR-TSK-07 | Membatalkan task melalui status cancelled. | Must | Given Task aktif milik user; When Pengguna memilih cancel; Then status menjadi cancelled dan task tidak lagi overdue. |
| FR-TSK-08 | Mengarsipkan task melalui konfirmasi dan archived_at. | Must | Given Task milik user; When Pengguna konfirmasi archive; Then archived_at terisi; task tidak muncul di daftar aktif. |
| FR-TSK-09 | Menghitung overdue sebagai kondisi turunan. | Must | Given Task memiliki deadline/status; When Waktu sekarang melewati deadline; Then label overdue muncul hanya untuk todo/in_progress. |
| FR-TSK-10 | Memperbarui data planner setelah task berubah. | Must | Given Create/edit/status/archive berhasil; When Planner dibuka atau direfresh; Then planner membaca data task terbaru dan draft lama ditandai stale bila sesuai. |


### 7.d Adaptive Planning / Recommendation Engine

Tujuan: Mengubah task, ketersediaan, preferensi, dan check-in (bila tersedia) menjadi draft jadwal yang feasible dan dapat dijelaskan.

Trigger: Pengguna memilih Generate Plan atau data penting berubah dan pengguna meminta generate ulang.

Prasyarat: Session valid; ada task aktif; availability atau preferensi dasar tersedia; waktu menggunakan timezone profil.


### Langkah utama

1. Ambil check-in terbaru, task aktif, availability_blocks, serta preferensi profil.

2. Validasi kecukupan/validitas. Jika check-in tidak tersedia/lama/parsial, pakai fallback eksplisit dan tampilkan keterbatasan. Jika task/availability inti tidak cukup, minta input.

3. Hitung urgency berdasarkan jarak deadline dan priority berdasarkan priority eksplisit/kepentingan.

4. Perkirakan kapasitas fokus secara konservatif dari energy/focus; stress tinggi menawarkan break atau pemecahan tugas, tidak melarang task berat.

5. Buat kandidat slot pada availability; tempatkan task menurut skor/urutan dengan menghormati durasi, deadline, dan tanpa overlap.

6. Pecah task panjang menjadi blok; sisipkan jeda mengikuti preference/heuristik.

7. Feasibility checker menguji slot, total durasi, overlap, batas waktu, dan deadline.

8. Jika tidak feasible, tampilkan konflik/defisit dan opsi penyesuaian; jangan memadatkan semua task secara palsu.

9. Buat reason untuk setiap item atau konflik. Simpan output feasible/partial sebagai plan draft dengan input_snapshot dan versi.

10. Pengguna dapat edit, accept, atau reject. Edit menghasilkan versi draft baru. Accept mengaktifkan versi dan men-supersede accepted plan lama; reject mempertahankan plan aktif lama.


### Aturan bisnis

Draft tidak mengubah jadwal aktif sebelum accept.

Reason wajib untuk setiap schedule item/rekomendasi; konflik juga diberi penjelasan.

Engine run state terpisah dari schedule_plans.status. READY bukan accepted.

Plan version unik per user/plan_date atau scope versi yang dipilih.

Setiap item mengacu pada task atau item_type aktivitas; task_id boleh null untuk break/general focus.

Tidak boleh ada dua item pada slot sama kecuali aturan concurrency dinyatakan eksplisit; MVP menolak overlap.

Check-in tidak wajib untuk task management/planner; fallback diberi label.

No feasible slot → plan failed atau hasil partial yang konflik/unplaced task-nya eksplisit [PERLU KEPUTUSAN].

Input berubah setelah generate → draft lama tidak otomatis berubah; tandai stale/re-generate saat pengguna meminta.


### Alternatif / error

Data inti kurang/invalid → minta data yang belum tersedia dan jangan menghasilkan jadwal fiktif.

Tidak ada slot cukup → tampilkan defisit menit dan opsi memperpanjang availability, mengurangi blok, atau memindah deadline.

Deadline tak terjangkau → tandai task berisiko; sarankan penjadwalan ulang/diskusi, bukan menjanjikan selesai.

Check-in lama → tampilkan tanggal check-in yang digunakan dan peringatan.

Engine error → simpan accepted plan sebelumnya, tampilkan retry.

Reject → jadwal lama tidak ditimpa.

Edit invalid/overlap → pertahankan draft dan tampilkan konflik validasi.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-PLN-01 | Mengumpulkan check-in, task aktif, availability, dan preferensi. | Must | Given Task aktif dan availability tersedia; When Generate Plan ditekan; Then engine membuat snapshot input yang digunakan. |
| FR-PLN-02 | Memvalidasi input dan membedakan data wajib dengan opsional. | Must | Given Snapshot terkumpul; When Ada input inti kurang/invalid; Then engine meminta data inti; jika hanya check-in kosong, fallback diberi label. |
| FR-PLN-03 | Menghitung urgency berbasis deadline. | Must | Given Task dan deadline valid; When Engine menganalisis task; Then task dengan deadline lebih dekat menerima urgency lebih tinggi sesuai rumus yang terdokumentasi. |
| FR-PLN-04 | Menghitung priority berbasis kepentingan/priority pengguna. | Must | Given Task aktif tersedia; When Engine mengurutkan task; Then priority low/normal/high/urgent memengaruhi skor secara konsisten. |
| FR-PLN-05 | Menyesuaikan kapasitas dengan energy/focus yang dilaporkan. | Must | Given Data check-in tersedia; When Engine menyusun slot; Then durasi/blok/cocoknya jenis task mempertimbangkan energy/focus tanpa mengklaim kondisi klinis. |
| FR-PLN-06 | Menawarkan jeda atau pemecahan saat stress tinggi. | Must | Given Stress tersedia atau fallback; When Engine menyusun jadwal; Then jeda/split dapat ditawarkan; task berat tidak otomatis dilarang. |
| FR-PLN-07 | Menyusun slot berdasarkan availability, durasi, dan deadline. | Must | Given Availability dan task valid; When Scheduler dijalankan; Then slot berada dalam waktu tersedia dan memenuhi durasi atau ditandai konflik. |
| FR-PLN-08 | Memecah tugas panjang dan menyisipkan break. | Must | Given Task panjang atau jeda dibutuhkan; When Scheduler dijalankan; Then item fokus dan break terpisah dengan reason masing-masing. |
| FR-PLN-09 | Memeriksa feasibility dan overlap. | Must | Given Kandidat slot tersedia; When Feasibility checker dijalankan; Then sistem mendeteksi defisit, deadline unreachable, dan overlap; tidak menyajikan jadwal palsu. |
| FR-PLN-10 | Membuat reason untuk setiap item/konflik. | Must | Given Item atau konflik dihasilkan; When Draft ditampilkan; Then setiap item/rekomendasi memiliki alasan non-kosong yang dapat dibaca. |
| FR-PLN-11 | Menyimpan hasil sebagai draft versioned plan. | Must | Given Engine menghasilkan kandidat; When Hasil disimpan; Then plan berstatus draft dengan version, input_snapshot, generated_at. |
| FR-PLN-12 | Mengizinkan pengguna mengedit draft dan menyimpan versi baru. | Must | Given Plan berstatus draft; When Pengguna mengedit susunan/durasi; Then versi baru dibuat; draft sebelumnya tidak ditimpa tanpa jejak. |
| FR-PLN-13 | Menerima draft menjadi jadwal aktif. | Must | Given Plan draft milik user; When Pengguna accept; Then status menjadi accepted dan plan aktif sebelumnya menjadi superseded. |
| FR-PLN-14 | Menolak draft tanpa menimpa jadwal aktif. | Must | Given Plan draft milik user; When Pengguna reject; Then status menjadi rejected dan jadwal accepted sebelumnya tetap aktif. |
| FR-PLN-15 | Menangani check-in lama dan error engine secara transparan. | Must | Given Check-in stale atau engine gagal; When Generate dijalankan; Then peringatan/check-in date atau error retry ditampilkan dan active plan tetap utuh. |


### 7.e Focus & Recovery Timer

Tujuan: Menjalankan sesi fokus dan jeda dengan durasi aktual berbasis timestamp, bukan countdown browser semata.

Trigger: Pengguna membuka Focus Timer dari task atau sesi umum.

Prasyarat: Session valid; planned focus duration dan break duration dipilih; task terkait opsional.


### Langkah utama

1. Pilih task atau general focus.

2. Atur durasi fokus dan jeda.

3. Jika belum siap, tetap di konfigurasi; Start membuat focus_session status running, phase focus, started_at.

4. Pause menyimpan timestamp/akumulasi; Resume melanjutkan sisa waktu.

5. Saat waktu fokus habis, tandai sesi focus completed dan simpan ended_at/actual_seconds.

6. Tawarkan recovery break; jalankan timer dengan phase break.

7. Setelah break selesai, tutup sesi atau kembali ke ringkasan.

8. Stop meminta konfirmasi; bila dikonfirmasi simpan cancelled dan durasi parsial.

9. Saat reload/tab kembali, hitung elapsed dari timestamp dan minta pengguna melanjutkan atau mengakhiri sebagai interrupted.


### Aturan bisnis

Gunakan status ready/running/paused/completed/cancelled/interrupted dan phase focus/break terpisah.

Jangan membuat status break_running.

Timer tidak boleh bergantung hanya pada setInterval.

Pause time tidak dihitung sebagai actual focus seconds.

Task tidak otomatis completed ketika timer selesai.

MVP membatasi satu sesi running per user kecuali concurrency ditetapkan [PERLU KEPUTUSAN].

Finish/stop bersifat idempotent; mencegah double completion.


### Alternatif / error

Pengguna belum siap → timer belum dimulai.

Stop ditekan → dialog konfirmasi; batal berarti tidak ada perubahan.

Tab ditutup/reload → recovery dari timestamp dan konfirmasi interrupted/continue.

Koneksi putus → penyimpanan offline sementara hanya bila strategi sinkronisasi diimplementasikan; bukan prasyarat core MVP.

Sesi lain masih running → tawarkan lanjutkan atau hentikan sesi aktif.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-FOC-01 | Memilih task atau general focus. | Must | Given Session valid; When Membuka setup timer; Then task opsional dapat dipilih atau sesi umum dimulai. |
| FR-FOC-02 | Mengatur durasi focus dan break. | Must | Given Timer setup terbuka; When Pengguna memasukkan durasi; Then nilai positif tervalidasi dan digunakan pada sesi. |
| FR-FOC-03 | Memulai focus session dengan started_at dan phase focus. | Must | Given Setup valid dan siap; When Start ditekan; Then record running dibuat dengan timestamp. |
| FR-FOC-04 | Pause dan resume tanpa menggandakan waktu. | Must | Given Session running/paused; When Pause lalu Resume; Then paused time tidak menambah actual focus seconds. |
| FR-FOC-05 | Menghitung elapsed berdasarkan timestamp saat tab tidak aktif. | Must | Given Session sedang running; When Tab tidak aktif/reload lalu kembali; Then waktu aktual dihitung konsisten dari timestamp persisted. |
| FR-FOC-06 | Menyelesaikan sesi normal dan menyimpan actual_seconds. | Must | Given Sesi mencapai waktu habis; When Timer selesai; Then status completed, ended_at dan actual_seconds tersimpan. |
| FR-FOC-07 | Meminta konfirmasi saat stop dan menyimpan sesi parsial. | Must | Given Sesi aktif; When Pengguna memilih Stop; Then tanpa konfirmasi tidak ada perubahan; konfirmasi menyimpan cancelled dengan durasi parsial. |
| FR-FOC-08 | Menawarkan recovery break menggunakan phase break. | Must | Given Focus selesai normal; When Sistem menawarkan jeda dan pengguna memulai; Then phase break dicatat dan durasi jeda dihitung. |
| FR-FOC-09 | Tidak otomatis menyelesaikan task setelah timer. | Must | Given Sesi fokus terkait task selesai; When Timer menutup sesi; Then task status tetap sampai pengguna mengonfirmasi update. |
| FR-FOC-10 | Mencegah dua sesi running dan double finish. | Must | Given Sudah ada sesi running atau finish dipanggil dua kali; When Start/finish dipanggil; Then guard memblokir sesi kedua dan finish idempotent. |


### 7.f Digital Balance Tracker (Opsional)

Tujuan: Mencatat durasi aktivitas digital secara manual dan memberi ringkasan kategori tanpa penilaian moral.

Trigger: Pengguna memilih Digital Balance dan menambahkan log screen time harian.

Prasyarat: Session valid; tanggal lokal, kategori, dan durasi tersedia.


### Langkah utama

1. Pilih local_date dan kategori.

2. Kategori: academic, social_media, entertainment, communication, other.

3. Masukkan duration_minutes.

4. Validasi durasi tidak negatif dan satuan konsisten dalam menit.

5. Simpan record baru; beberapa record per hari/kategori diperbolehkan.

6. Agregasikan per kategori/per hari.

7. Bandingkan dengan target personal bila tersedia.

8. Jika target terlampaui, tampilkan saran lembut; jika target tidak ada, tampilkan ringkasan tanpa label gagal/berhasil.

9. Edit atau soft-delete log; update insight.


### Aturan bisnis

Manual input saja untuk MVP; tidak mengakses usage API perangkat.

Simpan durasi dalam menit.

deleted_at membuat log tidak ikut agregasi.

Status edited direpresentasikan oleh updated_at; tidak perlu enum edited.

Target bersifat opsional.

Bahasa netral dan tidak menghakimi penggunaan perangkat.


### Alternatif / error

Durasi invalid → input ulang.

Duplikat log → izinkan banyak record dan agregasikan; jangan overwrite.

Target belum diset → tanpa perbandingan berhasil/gagal.

Log dihapus → soft delete dan tidak ikut laporan.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-DIG-01 | Membuat log tanggal, kategori, dan duration_minutes. | Could | Given Session valid; When Input dikirim; Then log milik user tersimpan dengan durasi integer dalam menit. |
| FR-DIG-02 | Memvalidasi kategori dan durasi non-negatif. | Could | Given Form digital log dikirim; When Kategori tidak dikenal atau durasi negatif; Then log ditolak dengan field error. |
| FR-DIG-03 | Mengizinkan beberapa log pada hari/kategori sama dan mengagregasikannya. | Could | Given Ada lebih dari satu log aktif; When Ringkasan dibuka; Then total kategori merupakan penjumlahan tanpa overwrite. |
| FR-DIG-04 | Membandingkan dengan target personal hanya bila target tersedia. | Could | Given Target terdefinisi; When Agregasi dibuat; Then target terlampaui menghasilkan saran lembut; tanpa target hanya ringkasan. |
| FR-DIG-05 | Mendukung edit dan soft-delete log. | Could | Given Log milik user; When Update/delete dilakukan; Then updated_at berubah atau deleted_at terisi dan log tidak lagi dihitung. |
| FR-DIG-06 | Memperbarui insight setelah perubahan log. | Could | Given Log disimpan/diubah/dihapus; When Insight dibuka; Then agregasi memakai record aktif terbaru. |


### 7.g Weekly / Personal Insight

Tujuan: Mengolah histori check-in, task, focus session, dan digital activity (bila diaktifkan) menjadi ringkasan deskriptif.

Trigger: Pengguna membuka halaman Insight atau sistem menyiapkan ringkasan mingguan.

Prasyarat: Session valid; rentang periode valid; data diambil berdasarkan timezone profil.


### Langkah utama

1. Tentukan period_start/period_end dalam kalender lokal pengguna.

2. Ambil check-in, task, focus_sessions, dan digital logs aktif (jika modul digunakan).

3. Validasi data ganda, nilai kosong, timestamp, dan anomali.

4. Periksa kecukupan data sebelum menghitung pola.

5. Jika cukup, hitung metrik ringkas: rata-rata, perubahan, distribusi, task progress, dan durasi fokus sesuai data yang tersedia.

6. Susun narasi pola deskriptif, periode, dan jumlah hari data.

7. Simpan insight report dan tampilkan grafik/ringkasan.

8. Jika data tidak cukup, simpan/tampilkan insufficient_data serta kebutuhan data; jangan membuat pola.


### Aturan bisnis

Semua rentang dihitung menurut timezone profil.

Setiap insight menampilkan periode, jumlah hari/cakupan data, dan metrik sumber.

Minimum 7 hari data berbeda [ASUMSI] sebagai ambang awal; konfigurabel.

Insight bukan diagnosis, prediksi klinis, atau kesimpulan kausal.

Insight hanya dapat dibaca pemilik akun.

Anomali tidak dipakai sebelum validasi.

Jika data sumber berubah, report dapat ditandai stale.


### Alternatif / error

Data tidak cukup → tampilkan pesan kumpulkan data.

Data anomali → abaikan/tandai metrik terdampak dan jangan menyajikan sebagai fakta.

Timezone berubah → gunakan timezone profil saat request dan labeli periode yang dipakai.

Generate gagal → status failed dan retry; jangan menampilkan data setengah jadi.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-INS-01 | Menentukan periode laporan berdasarkan timezone profil. | Must | Given Session valid dan periode dipilih; When Generate/read insight; Then batas tanggal mengikuti kalender lokal profil. |
| FR-INS-02 | Mengambil histori dari modul yang tersedia. | Must | Given Periode valid; When Insight diminta; Then sumber check-in/task/focus/digital yang aktif terambil sesuai ownership. |
| FR-INS-03 | Memvalidasi dan membersihkan histori. | Must | Given Data historis ada; When Sebelum agregasi; Then duplikasi/anomali/kosong ditangani dan tidak dipakai tanpa validasi. |
| FR-INS-04 | Memeriksa kecukupan data dan memberi status insufficient_data. | Must | Given Periode valid; When Data di bawah minimum; Then laporan menyatakan insufficient_data dan tidak mengarang tren. |
| FR-INS-05 | Menghasilkan metrik deskriptif dengan periode dan cakupan. | Must | Given Data memenuhi ambang; When Generate report; Then metrics_json/insights_json memuat periode dan jumlah hari data. |
| FR-INS-06 | Menyajikan grafik historis check-in, task, dan focus sesuai ketersediaan. | Must | Given Report ready; When Halaman Insight dibuka; Then visualisasi cocok dengan data yang tersedia dan ada empty state bila seri kosong. |
| FR-INS-07 | Menjaga bahasa insight deskriptif/non-diagnostik. | Must | Given Insight disusun; When Narasi ditampilkan; Then tidak terdapat diagnosis, label klinis, atau klaim sebab-akibat. |
| FR-INS-08 | Membatasi report kepada pemilik akun dan menandai stale setelah perubahan sumber. | Must | Given Report diminta/data berubah; When User lain meminta atau histori berubah; Then user lain ditolak; report pemilik ditandai stale atau dibuat ulang. |


### 7.h Resource Center (Opsional)

Tujuan: Menyajikan artikel edukasi dan direktori dukungan yang sumber serta tanggal verifikasinya dapat ditelusuri.

Trigger: Pengguna membuka Resource Center.

Prasyarat: Konten tersedia, mempunyai sumber/owner, verified_at, official_url jika relevan, serta status.


### Langkah utama

1. Tampilkan kategori self-care, produktivitas, dukungan kampus, dan bantuan darurat.

2. Pengguna memilih kategori dan membuka detail artikel/layanan.

3. Tampilkan owner/verifikator, sumber/tautan resmi, verified_at, dan cara mengakses.

4. Periksa status dan kelayakan verifikasi sebelum konten ditampilkan.

5. Konten yang perlu verifikasi disembunyikan dari daftar utama atau diberi status needs_review.

6. Pengguna dapat membuka tautan resmi; tombol laporan review hanya aktif bila mekanisme pencatatan disetujui.


### Aturan bisnis

Resource yang tampil harus berstatus published dan belum perlu verifikasi ulang.

Jangan mengarang nomor kontak atau layanan kampus.

Resource tidak menggantikan bantuan profesional/krisis.

Content Manager hanya mengelola resource; tidak memiliki akses check-in pribadi.

Tanggal verifikasi harus ditampilkan pada direktori dukungan.


### Alternatif / error

Konten kedaluwarsa → sembunyikan atau needs_review.

Tautan eksternal tidak tersedia → tampilkan alternatif terverifikasi; jika tidak ada, nyatakan belum tersedia.

Tidak ada resource kampus → jangan tampilkan nomor/kontak rekaan.

Laporan pengguna tidak dapat disimpan bila tidak tersedia kanal/report model; tandai sebagai keputusan implementasi.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-RES-01 | Menampilkan kategori resource yang ditentukan. | Could | Given Resource published tersedia; When Pengguna membuka Resource Center; Then kategori self-care/productivity/campus support/emergency ditampilkan. |
| FR-RES-02 | Menampilkan detail, sumber/owner, verified_at, dan cara akses. | Could | Given Resource published dan valid; When Pengguna membuka detail; Then informasi verifikasi dan akses tampil. |
| FR-RES-03 | Menyembunyikan atau menandai konten yang perlu verifikasi. | Could | Given Resource expired/needs_review; When Daftar resource dimuat; Then konten tidak diperlakukan sebagai informasi terbaru. |
| FR-RES-04 | Tidak mengarang kontak bantuan dan tidak mengklaim layanan profesional. | Could | Given Tidak ada kontak terverifikasi; When Kategori bantuan dibuka; Then UI menyatakan informasi belum tersedia atau menampilkan resource tervalidasi. |
| FR-RES-05 | Membatasi Content Manager pada pengelolaan konten. | Could | Given Role Content Manager diaktifkan; When Membuka admin/content; Then resource dapat dikelola tetapi check-in personal tidak dapat dibaca. |


### 7.i Dashboard

Tujuan: Menjadi pintu masuk harian yang merangkum data server terbaru dan mengarahkan pengguna ke aksi berikutnya.

Trigger: Pengguna login atau kembali ke dashboard.

Prasyarat: Session valid; profil dan timezone tersedia; data domain dapat kosong untuk pengguna baru.


### Langkah utama

1. Ambil profil, check-in hari ini, task aktif, accepted schedule plan, serta ringkasan focus/activity yang tersedia.

2. Tampilkan prompt check-in jika belum ada; pengguna boleh membuka atau melewati.

3. Tampilkan tombol tambah task dan empty state bila task tidak tersedia.

4. Tampilkan jadwal aktif; draft yang belum diterima ditampilkan terpisah sebagai draft/review bila ada.

5. Tampilkan ringkasan aktivitas dan tautan menuju timer/insight.

6. Setelah mutation, refresh/invalidate data terkait dan tampilkan status refetching tanpa menghilangkan data lama.


### Aturan bisnis

Database adalah source of truth; dashboard tidak menyimpan salinan domain state di Zustand.

Data dashboard harus mencerminkan data server terbaru setelah mutation berhasil.

Dashboard tidak boleh menganggap draft sebagai plan aktif.

Prompt check-in tidak mengunci akses task list atau timer.

Empty/loading/error/success/refetching dibedakan per widget bila memungkinkan.


### Alternatif / error

Tidak ada check-in → prompt/skip.

Tidak ada task → ajakan tambah task.

Tidak ada accepted plan → CTA generate plan; tidak menampilkan draft sebagai aktif.

Fetch gagal → pesan error dan retry; data lama dapat dipertahankan saat refetch.

Session expired → arahkan ke Login.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-DASH-01 | Mengambil ringkasan server: profil, check-in, task, plan, dan aktivitas. | Must | Given Session valid; When Dashboard dimuat; Then data ditampilkan berdasarkan akun pengguna dan data server terbaru. |
| FR-DASH-02 | Menampilkan prompt check-in yang dapat dilewati. | Must | Given Belum ada check-in pada local_date; When Dashboard dibuka; Then prompt terlihat dan tombol skip tidak menghalangi fitur lain. |
| FR-DASH-03 | Menampilkan empty state task dan CTA tambah task. | Must | Given Tidak ada task aktif; When Dashboard dibuka; Then empty state dan aksi tambah task tampil. |
| FR-DASH-04 | Memisahkan draft dari accepted plan. | Must | Given Tersedia draft yang belum accepted; When Dashboard dimuat; Then draft tidak disajikan sebagai jadwal aktif. |
| FR-DASH-05 | Memperbarui ringkasan setelah perubahan domain. | Must | Given Task/check-in/session mutation berhasil; When Dashboard direfresh/invalidasi; Then data baru tampil setelah server mengonfirmasi. |
| FR-DASH-06 | Menyajikan loading, empty, error, success, dan refetching. | Must | Given Query dijalankan; When Request dalam tiap state; Then UI menampilkan state yang sesuai dan retry untuk error. |


### 7.j Pengaturan Profil, Privasi, dan Hapus Akun/Data

Tujuan: Memungkinkan pengguna memelihara profil, timezone/preferensi, memahami pemrosesan data, dan meminta penghapusan dengan konfirmasi.

Trigger: Pengguna membuka Settings/Profile/Privacy atau memilih Delete Account/Data.

Prasyarat: Session valid; profil milik pengguna tersedia; kebijakan retensi/backup telah ditetapkan sebelum fitur penghapusan dirilis.


### Langkah utama

1. Tampilkan display_name, timezone, focus_preference, active_hours dan onboarding status.

2. Pengguna dapat memperbarui field profil yang didukung.

3. Tampilkan penjelasan data yang dikumpulkan, tujuan penggunaan, batas akses, dan sifat opsional check-in/analytics.

4. Tampilkan pilihan penghapusan data/akun dengan ringkasan konsekuensi.

5. Minta konfirmasi eksplisit dan autentikasi ulang bila disyaratkan.

6. Server memastikan kepemilikan dan menjalankan penghapusan/anonimisasi sesuai kebijakan retensi.

7. Konfirmasi hasil hanya setelah server mengembalikan sukses.


### Aturan bisnis

Profil terhubung ke auth.users.id.

User hanya mengubah profil sendiri.

Penghapusan tidak boleh dipicu dari satu klik tanpa konfirmasi eksplisit.

Sumber menyebut hapus/anonimkan sesuai kebijakan retensi; rincian backup, periode retensi, dan hard delete perlu keputusan.

Data wellbeing tidak dibuka untuk institusi.

Privasi dan consent untuk wellbeing dijelaskan secara terpisah; consent analitik tidak boleh menjadi syarat semua fitur.


### Alternatif / error

Update profil gagal → pertahankan input dan retry.

Konfirmasi delete dibatalkan → tidak ada perubahan.

Delete service gagal/parsial → tampilkan status aman dan jangan klaim seluruh data sudah terhapus.

Session expired saat delete → login ulang dan konfirmasi ulang.


### Requirement dan acceptance criteria

| ID | Requirement | Prioritas | Acceptance criteria (Given / When / Then) |
| --- | --- | --- | --- |
| FR-SET-01 | Menampilkan dan memperbarui field profil yang didukung. | Must | Given Session valid; When Pengguna menyimpan profil valid; Then profiles row milik user diperbarui. |
| FR-SET-02 | Menampilkan penjelasan privasi dan tujuan pengumpulan data. | Must | Given Pengguna membuka Privacy; When Halaman dimuat; Then informasi data, tujuan, RLS, dan sifat opsional check-in dapat dibaca. |
| FR-SET-03 | Meminta konfirmasi eksplisit sebelum penghapusan. | Must | Given Pengguna memilih delete; When Dialog ditampilkan; Then tidak ada operasi delete sebelum pengguna mengonfirmasi. |
| FR-SET-04 | Menjalankan penghapusan/anonimisasi sesuai kebijakan dan ownership. | Must | Given Konfirmasi eksplisit; session valid; When Delete dikirim; Then hanya data akun pemilik diproses dan hasil server dikembalikan. |
| FR-SET-05 | Menyediakan informasi retensi/backup yang telah disepakati. | Must | Given Kebijakan retensi tersedia; When Halaman privasi dibuka; Then periode dan cakupan penghapusan dinyatakan; tidak ada janji yang belum didukung. |
| FR-SET-06 | Menangani delete gagal secara transparan. | Must | Given Delete diproses; When Server gagal; Then UI tidak mengklaim penghapusan sukses dan memberi jalur retry/support. |


## 8. State Machine & Status

Status domain menggunakan ejaan huruf kecil snake_case persis seperti Framework & States. UI flags tidak boleh diperlakukan sebagai status database. State turunan dihitung, tidak disimpan duplikat.


### 8.1 Application state

| State | Makna | Transisi/guard |
| --- | --- | --- |
| initializing | Aplikasi memeriksa konfigurasi dan session. | → unauthenticated / authenticated / error. |
| unauthenticated | Tidak ada session valid. | → authenticated setelah login berhasil. |
| authenticated | Session valid; profil sedang dimuat. | → onboarding_required / ready. |
| onboarding_required | Profil belum lengkap. | → ready setelah preferensi minimum tersimpan. |
| ready | Halaman privat siap digunakan. | → session_expired / unauthenticated. |
| session_expired | Session tidak lagi valid. | → unauthenticated dan login ulang. |
| error | Konfigurasi atau pemeriksaan session gagal. | → retry atau halaman error. |


### 8.2 Check-in form/domain state

| Lapisan | State/nilai | Transisi/guard |
| --- | --- | --- |
| Form UI | not_started | → in_progress saat form dibuka. |
| Form UI | in_progress | → reviewing setelah pengguna meninjau; dapat kembali edit. |
| Form UI | reviewing | → submitting bila konfirmasi submit. |
| Form UI | submitting | → success atau error dari respons server. |
| Form UI | success / error | success setelah server mengonfirmasi; error mempertahankan input dan retry. |
| Domain record | present / absent | Record ada untuk user_id + local_date berarti present; tidak ada berarti absent. |
| Audit event | created / updated | Event historis opsional; schema audit terpisah perlu keputusan. |


### 8.3 Task status machine

| Current status | Aksi | Next status | Guard |
| --- | --- | --- | --- |
| todo | Start | in_progress | Task milik user; belum diarsip/cancelled. |
| todo | Complete | completed | Task belum cancelled; isi completed_at. |
| todo | Cancel | cancelled | Task milik user. |
| in_progress | Complete | completed | Isi completed_at. |
| in_progress | Cancel | cancelled | Task milik user. |
| completed | — | completed | Terminal untuk MVP; reopen belum ditetapkan. |
| cancelled | — | cancelled | Terminal untuk MVP. |

overdue adalah derived label jika deadline_at telah lewat dan status todo atau in_progress. Label hilang jika task completed atau cancelled. Jangan memasukkan overdue ke enum status.


### 8.4 Recommendation Engine run states

| State | Makna | Transisi/guard |
| --- | --- | --- |
| idle | Belum ada proses. | Trigger generate → collecting_data. |
| collecting_data | Mengambil check-in/task/availability/preference. | Berhasil mengambil → validating_data; error retrieval → failed. |
| validating_data | Validasi kelengkapan dan rentang. | Valid → analyzing; invalid/missing core → failed atau kembali meminta input. |
| analyzing | Menghitung urgency, priority, kapasitas. | → scheduling. |
| scheduling | Menyusun kandidat slot, blok fokus, jeda. | → checking_feasibility. |
| checking_feasibility | Memeriksa slot, durasi, deadline, overlap. | Feasible/partial terjelaskan → generating_explanation; no valid plan → failed. |
| generating_explanation | Menyusun alasan per item/konflik dan menyimpan draft. | Berhasil → ready; save error → failed. |
| ready | Draft tersedia bagi pengguna. | Engine run berakhir; plan tetap draft sampai user accept. |
| failed | Run gagal atau tidak menghasilkan plan valid. | Retry setelah input/permasalahan diperbaiki → collecting_data. |


### 8.5 Schedule plan status

| Status | Makna | Transisi/guard |
| --- | --- | --- |
| draft | Plan dihasilkan, belum diterima. | → accepted / rejected / superseded; hanya pemilik dapat mengambil keputusan. |
| accepted | Plan menjadi jadwal aktif. | → superseded saat versi baru diterima. |
| rejected | Pengguna menolak draft. | Terminal; generate draft baru bila perlu. |
| superseded | Plan lama digantikan versi yang lebih baru. | Terminal/read-only. |
| failed | Plan tidak dapat dihasilkan. | Generate ulang setelah input diperbaiki. |

| Pemisahan state: Engine state ready berarti draft siap. Hanya aksi pengguna accept yang mengubah schedule_plans.status menjadi accepted. |
| --- |


### 8.6 Schedule item status

| Status | Makna | Guard/transisi operasional |
| --- | --- | --- |
| pending | Item menunggu waktu mulai. | Mulai → in_progress; skip → skipped; edit slot → rescheduled. |
| in_progress | Item sedang dikerjakan. | Selesai → completed; dilewati → skipped; dipindah → rescheduled. |
| completed | Aktivitas selesai. | Terminal untuk item versi tersebut. |
| skipped | Pengguna melewati item. | Terminal untuk item versi tersebut; jadwal ulang membuat item baru/relasi baru. |
| rescheduled | Item dipindahkan ke slot lain. | Simpan referensi versi/slot tujuan; item asal tidak dihapus dari audit versi. |


### 8.7 Focus session status dan phase

| Field | Nilai | Transisi/guard |
| --- | --- | --- |
| status | ready | Dibuat/siap; belum ada waktu aktual. |
| status | running | Start; started_at wajib. → paused/completed/cancelled/interrupted. |
| status | paused | Pause; waktu paused tidak dihitung dalam actual focus. → running/completed/cancelled/interrupted. |
| status | completed | Normal completion; ended_at dan actual_seconds terisi. Terminal. |
| status | cancelled | Stop dikonfirmasi; simpan durasi parsial bila ada. Terminal. |
| status | interrupted | Recovery setelah tab ditutup/reload tidak normal; pengguna memutuskan lanjut/akhiri sesuai kebijakan. |
| phase | focus / break | Memisahkan jenis fase; bukan status. Jangan menciptakan break_running. |

Sumber mendefinisikan phase focus/break dan status session, tetapi belum menetapkan apakah fase break dicatat sebagai row session terpisah atau bagian dari satu session. [PERLU KEPUTUSAN]; rekomendasi struktur minimal dijelaskan pada bagian 20.


### 8.8 Digital log, insight report, resource status

| Entitas | Status/nilai | Transisi/guard |
| --- | --- | --- |
| digital_activity_logs | active | Record tersimpan dan dipakai agregasi. |
| digital_activity_logs | edited | Bukan enum status; direpresentasikan oleh updated_at setelah edit. |
| digital_activity_logs | deleted | Soft delete: deleted_at terisi; tidak ikut agregasi. |
| insight_reports | queued | Menunggu pemrosesan → generating. |
| insight_reports | generating | Data sedang diolah → ready / insufficient_data / failed. |
| insight_reports | ready | Laporan tersedia; berubah menjadi stale bila sumber berubah. |
| insight_reports | insufficient_data | Data belum memadai; generate ulang saat data bertambah. |
| insight_reports | failed | Pembuatan gagal; retry setelah perbaikan. |
| insight_reports | stale | Laporan perlu dibuat ulang karena data berubah. |
| resources | draft | Belum ditayangkan. |
| resources | published | Tampil kepada pengguna jika terverifikasi. |
| resources | archived | Tidak tampil di daftar utama. |
| resources | needs_review | Opsional; perlu verifikasi ulang sebelum ditampilkan. |


## 9. Aturan Bisnis

| ID | Area | Aturan |
| --- | --- | --- |
| BR-01 | Tanggal/timezone | Timestamp disimpan UTC. `local_date` dan batas periode dihitung di server menggunakan `profiles.timezone`. |
| BR-02 | Check-in | Satu record utama per user_id dan local_date; update memperbarui record yang sama. |
| BR-03 | Check-in opsional | Task list dan timer tetap dapat digunakan tanpa check-in; planner memberi label fallback/personalization limited. |
| BR-04 | Overdue | Derived dari deadline_at < waktu kini dan status todo/in_progress; bukan enum atau input manual. |
| BR-05 | Task lifecycle | todo → in_progress → completed/cancelled; completed/cancelled tidak overdue. |
| BR-06 | Archive | Task delete memakai soft archive melalui archived_at; cancelled memiliki arti pembatalan tugas. |
| BR-07 | Planner draft | Generate menyimpan draft; jadwal aktif tidak berubah sampai pengguna accept. |
| BR-08 | Planner version | Accept versi baru men-supersede accepted plan lama pada scope yang sama; versi lama read-only. |
| BR-09 | Recommendation reason | Setiap schedule item yang disarankan dan konflik memiliki reason yang dapat ditampilkan. |
| BR-10 | Feasibility | Tidak membuat jadwal palsu; konflik, defisit waktu, deadline tak terjangkau, dan item tidak terjadwal harus dijelaskan. |
| BR-11 | Stress | Stres tinggi menawarkan jeda/pemecahan tugas, bukan melarang tugas berat. |
| BR-12 | Timer | Elapsed dihitung dari timestamp yang disimpan; setInterval hanya untuk visual ticking. |
| BR-13 | Timer task | Focus session tidak otomatis mengubah task menjadi completed. |
| BR-14 | Insight | Bahasa deskriptif, menyertakan periode/coverage, bukan diagnosis atau klaim kausal. |
| BR-15 | Privacy | RLS membatasi akses record individu; tidak ada akses institusi ke check-in pribadi. |
| BR-16 | Resource | Kontak bantuan hanya setelah verifikasi; cantumkan owner/sumber dan verified_at. |
| BR-17 | Delete | Penghapusan akun/data memerlukan konfirmasi; perilaku retensi/backup harus dijelaskan. |
| BR-18 | Demo | Gunakan data sintetis; jangan menampilkan data asli peserta pilot. |
| BR-19 | Mutation | UI baru menyatakan sukses setelah server mengonfirmasi; retry harus idempotent bila operasi berpotensi ganda. |
| BR-20 | Concurrency | Accept plan memeriksa status di server; stale updated_at/version dapat digunakan untuk mendeteksi konflik dua tab. |


## 10. Spesifikasi Recommendation Engine


### 10.1 Tujuan dan prinsip

Engine adalah service TypeScript di server yang membuat draft jadwal berdasarkan tugas, deadline, kepentingan, estimasi durasi, waktu tersedia, preferensi, dan kondisi subjektif check-in bila ada. Engine bukan AI generatif dan tidak memberi diagnosis. Setiap output harus dapat ditelusuri ke snapshot input dan alasan rekomendasi.


### 10.2 Input

| Input | Sumber/field | Peran dan validasi |
| --- | --- | --- |
| Task | tasks.title, deadline_at, estimated_minutes, difficulty, priority, category, status | Hanya task aktif todo/in_progress yang tidak diarsip. Durasi >0; deadline timestamp valid. |
| Availability | availability_blocks.starts_at, ends_at, label, source | Slot harus end > start; diurutkan menurut waktu; benturan antar blok dibersihkan/ditolak. |
| Check-in | daily_checkins.local_date, mood, energy, stress, focus, sleep_minutes | Opsional; hanya nilai valid; tampilkan tanggal check-in dan fallback saat kosong/lama/parsial. |
| Preferences | profiles.timezone, focus_preference, active_hours | Timezone menentukan tanggal lokal; active_hours/focus preference jadi batas/heuristik bila tersedia. |
| Accepted plan | schedule_plans.status=accepted | Menjadi konteks lama; draft baru tidak menimpa sampai accepted. |
| Engine configuration | [ASUMSI] thresholds, break interval, min/max block | Konfigurasi internal berversi; jangan dibuat editable untuk user jika belum dirancang. |


### 10.3 Urutan pemrosesan

1. Collect data: ambil seluruh input dan bentuk `input_snapshot`.

2. Validate: validasi ownership, kelengkapan task dan availability, timestamp/timezone, enum dan durasi.

3. Fallback: jika check-in tidak ada, gunakan default preference/time tanpa mengklaim wellbeing personalization; jika check-in lama, beri label.

4. Analyze: hitung urgency dan priority, lalu skor urutan task.

5. Adapt capacity: cocokkan ukuran blok dan jenis task dengan energy/focus; stress hanya memengaruhi jeda/splitting suggestion.

6. Schedule: susun kandidat pada availability, hormati deadline, durasi, jeda, dan larangan overlap.

7. Feasibility: tandai task tidak tertampung, defisit menit, deadline unreachable, dan conflict slot.

8. Explain: buat reason untuk tiap rekomendasi, jeda, split, dan konflik.

9. Persist draft: simpan version, status draft, snapshot, generated_at, schedule_items.

10. User decision: edit, accept, reject; engine tidak boleh mengaktifkan otomatis.


### 10.4 Skor urgensi dan prioritas – heuristik transparan

| [ASUMSI – formula MVP yang diusulkan] Dokumen sumber meminta perhitungan urgensi dan prioritas tetapi tidak menetapkan formula numerik. Formula berikut adalah baseline yang harus dikunci PM dan diuji pada kasus uji; jangan mengklaimnya sebagai formula dalam dokumen sumber. |
| --- |

| Komponen | Heuristik usulan | Rasional |
| --- | --- | --- |
| Urgency U | Deadline lewat atau ≤24 jam: 100; 24–48 jam: 85; 2–3 hari: 70; 3–7 hari: 50; >7 hari: 25. [ASUMSI] | Mengurutkan kedekatan tenggat; deadline lewat tetap menandai risiko. |
| Priority P | urgent=100; high=80; normal=50; low=25. [ASUMSI] | Mengubah enum prioritas pengguna menjadi bobot yang konsisten. |
| Base score S | S = 0,60 × U + 0,40 × P. [ASUMSI] | Urgensi sedikit lebih dominan; seluruh skala 0–100. |
| Difficulty | easy/medium/hard tidak menaikkan prioritas dengan sendirinya; digunakan dalam saran ukuran blok. [ASUMSI] | Tugas sulit tidak otomatis dianggap lebih penting. |
| Tie-break | Jika skor sama: deadline terdekat; lalu task created_at tertua. [ASUMSI] | Hasil deterministik dan mudah dijelaskan. |

Contoh penjelasan: “Tugas A berada di urutan atas karena deadline hari ini dan prioritas high.” Hindari menampilkan angka skor sebagai ukuran kemampuan atau kualitas diri pengguna.


### 10.5 Penyesuaian kapasitas dan wellbeing

| Kondisi input | Perilaku engine yang diizinkan | Perilaku yang dilarang |
| --- | --- | --- |
| energy/focus tinggi | Dapat menawarkan blok lebih panjang atau task yang membutuhkan fokus lebih intens, sesuai slot. | Menganggap pengguna pasti mampu menyelesaikan semua task. |
| energy/focus rendah | Tawarkan blok lebih pendek, langkah awal, atau task singkat; pertahankan task berat dalam daftar bila deadline/prioritas tinggi. | Menghapus/melarang task berat secara otomatis. |
| stress tinggi | Tawarkan jeda tambahan atau pemecahan tugas besar; tampilkan alasan. | Melarang task berat atau menyimpulkan kondisi mental klinis. |
| Check-in tidak ada | Gunakan preference/time availability dan tandai “rekomendasi tidak memakai check-in hari ini”. | Mengarang skor energy/focus/stress. |
| Check-in lama | Gunakan sebagai input historis dengan tanggal terlihat atau fallback tanpa wellbeing personalization. | Menyatakan data lama mewakili kondisi saat ini. |
| sleep_minutes kosong | Abaikan field tersebut pada perhitungan; tidak memengaruhi validitas core planner. | Mengisi durasi tidur otomatis. |


### 10.6 Ukuran blok dan jeda

[ASUMSI] Untuk implementasi pilot, engine dapat membatasi satu blok fokus awal pada 25–50 menit dan menawarkan jeda 5–10 menit setelah blok, dengan konfigurasi yang dapat disetel. Nilai ini bukan rekomendasi klinis, tidak dipaksakan, dan harus mengikuti `focus_preference` bila ada. Durasi minimum/ maksimum serta aturan pemecahan perlu diuji dengan mahasiswa.

Jika estimasi task melebihi batas satu blok, engine dapat membagi menjadi beberapa schedule_items yang merujuk task sama. Total durasi blok fokus harus tetap konsisten dengan estimated_minutes; pembagian tidak boleh menghapus sisa pekerjaan.


### 10.7 Feasibility checker

| Pemeriksaan | Kondisi gagal | Hasil yang harus ditampilkan |
| --- | --- | --- |
| Availability coverage | Kandidat berada di luar availability_blocks. | Blok tidak dibuat di luar slot; tampilkan waktu yang tidak tersedia. |
| Capacity deficit | Total durasi task + break melebihi kapasitas slot. | Defisit menit dan daftar task yang tidak terjadwal. |
| Deadline reachability | Slot paling awal yang feasible berakhir setelah deadline. | Task berisiko; tunjukkan deadline dan opsi penyesuaian. |
| Overlap | Dua item menggunakan interval bertabrakan. | Tolak kandidat/hasil edit; tampilkan slot konflik. |
| Duration integrity | Total blok fokus kurang/lebih dari durasi alokasi tanpa penjelasan. | Tolak atau buat sisa/unplaced task eksplisit. |
| Empty valid plan | Tidak ada task yang dapat ditempatkan secara valid. | Engine run failed atau hasil konflik tanpa mengklaim jadwal feasible [PERLU KEPUTUSAN]. |


### 10.8 Contoh input-output

Contoh berikut meniru skenario Concept Brief dan merupakan ilustrasi, bukan data pengguna sebenarnya.

| Input | Nilai ilustrasi |
| --- | --- |
| Timezone | Asia/Jakarta |
| Availability | 08.00–09.30 WIB |
| Check-in | energy 2/5; focus 2/5; stress 4/5; mood dan sleep tidak wajib diisi |
| Task A | Kuis; deadline hari ini; 25 menit; difficulty medium; priority high |
| Task B | Laporan; deadline besok; 60 menit; difficulty hard; priority normal |
| Task C | Presentasi; deadline 3 hari lagi; 45 menit; difficulty medium; priority normal |

| Waktu | Item rekomendasi | Reason yang ditampilkan |
| --- | --- | --- |
| 08.00–08.25 | Kuis (task A) | Urgensi tinggi karena deadline hari ini dan durasi pendek. |
| 08.25–08.35 | Break | Jeda singkat setelah blok fokus; stress yang dilaporkan tinggi membuat opsi pemulihan ditawarkan. |
| 08.35–09.05 | Kerangka laporan (task B, bagian 1) | Task panjang dipecah menjadi langkah awal agar blok lebih mudah ditinjau. |
| 09.05–09.15 | Break | Jeda untuk memisahkan blok kerja. |
| 09.15–09.30 | Presentasi (task C, bagian awal) atau unplaced | Slot tersisa 15 menit; bila durasi minimum tidak terpenuhi, jangan memaksakan blok dan tunjukkan sisa kebutuhan 45 menit. |

Feasibility: total task 130 menit + jeda 20 menit = 150 menit, sedangkan slot tersedia 90 menit. Sistem harus menyatakan defisit sedikitnya 60 menit (atau lebih jika ada batas blok/minimum slot), dan tidak boleh memberi label seluruh pekerjaan terjadwal.


### 10.9 Kasus uji minimal engine

| ID | Input/skenario | Expected result yang dapat diuji |
| --- | --- | --- |
| ENG-T01 | Deadline task A 12 jam lagi; task B 5 hari lagi; priority sama. | A mendapat urgency lebih tinggi dan dijelaskan karena deadline lebih dekat. |
| ENG-T02 | Deadline sama; task A priority urgent, task B low. | A mendapat base score lebih tinggi sesuai formula P; output deterministik. |
| ENG-T03 | Energy 1/5, focus 2/5, stress 4/5; ada task hard high-priority. | Task tetap dipertimbangkan; engine menawarkan blok/splitting/break, bukan melarang task. |
| ENG-T04 | Tidak ada check-in; task dan availability valid. | Engine menghasilkan draft berdasarkan task/preference dengan label no-check-in fallback. |
| ENG-T05 | Task total 180 menit; availability 90 menit. | Feasibility menemukan defisit, menyebut task tidak tertampung, tidak membuat jadwal palsu. |
| ENG-T06 | Dua candidate slot overlap. | Checker menolak overlap dan menampilkan konflik. |
| ENG-T07 | Accepted plan lama; draft baru ditolak. | Accepted plan tetap aktif; draft menjadi rejected. |
| ENG-T08 | Check-in lama dan check-in terbaru tersedia/berbeda. | Engine menggunakan record terbaru menurut local_date dan menyatakan tanggal input yang dipakai. |


## 11. Model Data

Model data inti mengikuti Framework & States. Semua tabel domain menggunakan UUID primary key kecuali profiles.id yang sama dengan auth.users.id. Kolom tambahan yang diperlukan untuk implementasi tetapi tidak ditetapkan secara eksplisit ditandai [ASUMSI].


### 11.1 ERD tekstual

| Relasi inti: auth.users 1—1 profiles; auth.users 1—N daily_checkins, tasks, availability_blocks, schedule_plans, focus_sessions, digital_activity_logs, insight_reports. schedule_plans 1—N schedule_items; tasks 1—N schedule_items (task_id nullable); tasks 1—N focus_sessions (task_id nullable); schedule_items 1—N focus_sessions melalui plan_item_id nullable. resources berdiri sebagai katalog konten dan tidak berelasi ke check-in pengguna. |
| --- |


### 11.2 Tabel dan kolom

| Tabel | Kolom dan tipe PostgreSQL yang direkomendasikan | Constraint/index/relasi |
| --- | --- | --- |
| profiles | id uuid PK; display_name text; timezone text; focus_preference integer (menit per blok fokus); active_hours jsonb; onboarding_completed boolean. | id FK auth.users(id) ON DELETE CASCADE. [ASUMSI] timezone valid IANA; active_hours jsonb terstruktur dengan timezone; bentuk JSON didefinisikan developer di schema sebelum UI onboarding dikodekan. |
| daily_checkins | id uuid PK; user_id uuid; local_date date; mood text/enum; energy smallint; stress smallint; focus smallint; sleep_minutes integer nullable; created_at timestamptz; updated_at timestamptz. | FK user_id→auth.users; UNIQUE(user_id,local_date); CHECK energy/stress/focus BETWEEN 1 AND 5; sleep_minutes IS NULL OR >=0; index(user_id,local_date). |
| tasks | id uuid PK; user_id uuid; title text; description text nullable; deadline_at timestamptz; estimated_minutes integer; difficulty text/enum; priority text/enum; category text/enum; status text/enum; completed_at timestamptz nullable; archived_at timestamptz nullable; created_at/updated_at timestamptz (audit dasar; tanpa tabel history). | FK user_id; CHECK title non-empty; estimated_minutes>0; completed_at wajib saat completed (constraint/service); index(user_id,status,deadline_at); index(user_id,archived_at); priority default normal bila kosong. |
| availability_blocks | id uuid PK; user_id uuid; starts_at timestamptz; ends_at timestamptz; label text nullable; source text nullable. | FK user_id; CHECK ends_at>starts_at; index(user_id,starts_at,ends_at). |
| schedule_plans | id uuid PK; user_id uuid; plan_date date; version integer; status text/enum; input_snapshot jsonb; generated_at timestamptz; accepted_at timestamptz nullable. | FK user_id; UNIQUE(user_id,plan_date,version) [ASUMSI]; index(user_id,plan_date,status). input_snapshot menyimpan input yang dipakai engine. |
| schedule_items | id uuid PK; plan_id uuid; task_id uuid nullable; starts_at timestamptz; ends_at timestamptz; item_type text; status text/enum; reason text. | FK plan_id→schedule_plans; FK task_id→tasks; CHECK ends_at>starts_at; reason NOT NULL/non-empty untuk rekomendasi; index(plan_id,starts_at). Ownership lewat parent plan. |
| focus_sessions | id uuid PK; user_id uuid; task_id uuid nullable; plan_item_id uuid nullable; status text/enum; phase text/enum; started_at timestamptz nullable; ended_at timestamptz nullable; planned_seconds integer; actual_seconds integer; paused_seconds integer. | FK user_id/tasks/schedule_items; CHECK durations >=0; phase focus/break; index(user_id,status,started_at). [ASUMSI] partial unique running session per user bila diputuskan. |
| digital_activity_logs | id uuid PK; user_id uuid; local_date date; category text/enum; duration_minutes integer; note text nullable; deleted_at timestamptz nullable; created_at/updated_at timestamptz [ASUMSI audit]. | FK user_id; CHECK duration_minutes>=0; index(user_id,local_date); deleted_at null untuk log aktif. Status edited direpresentasikan updated_at; deleted direpresentasikan deleted_at. |
| insight_reports | id uuid PK; user_id uuid; period_start date; period_end date; status text/enum; metrics_json jsonb; insights_json jsonb; generated_at timestamptz. | FK user_id; CHECK period_end>=period_start; index(user_id,period_start,period_end,status). [ASUMSI] simpan generated_at saat report siap. |
| resources | id uuid PK; title text; category text; body text; official_url text nullable; verified_at timestamptz nullable; status text/enum; owner_label text. | [ASUMSI] created_at/updated_at; status draft/published/archived/needs_review; index(status,category,verified_at). Owner/verifikator dicatat pada owner_label. |


### 11.3 Enum dan nilai domain

| Field | Nilai |
| --- | --- |
| mood | very_low, low, neutral, good, very_good (enum final; UI menampilkan label). |
| energy / stress / focus | Integer 1–5; arah skala harus dijelaskan konsisten di UI. |
| difficulty | easy, medium, hard. |
| priority | low, normal, high, urgent. |
| task.category | academic, organization, personal, other. |
| tasks.status | todo, in_progress, completed, cancelled. |
| schedule_plans.status | draft, accepted, rejected, superseded, failed. |
| schedule_items.status | pending, in_progress, completed, skipped, rescheduled. |
| schedule_items.item_type | [ASUMSI] focus, break, general; pastikan mencakup aktivitas tanpa task. |
| focus_sessions.status | ready, running, paused, completed, cancelled, interrupted. |
| focus_sessions.phase | focus, break. |
| digital_activity_logs.category | academic, social_media, entertainment, communication, other. |
| insight_reports.status | queued, generating, ready, insufficient_data, failed, stale. |
| resources.status | draft, published, archived, needs_review (needs_review opsional). |
| availability_blocks.source | [PERLU KEPUTUSAN] nilai yang didukung tidak ditetapkan; dapat berupa manual/preference/import bila nanti ada. |


### 11.4 Index utama

daily_checkins: UNIQUE(user_id, local_date) dan index user_id + local_date.

tasks: composite index (user_id, status, deadline_at); partial/list index untuk archived_at IS NULL.

availability_blocks: (user_id, starts_at, ends_at).

schedule_plans: (user_id, plan_date, status) dan unique version scope.

schedule_items: (plan_id, starts_at); overlap diperiksa di service/transaction.

focus_sessions: (user_id, status, started_at).

digital_activity_logs: (user_id, local_date) dengan filter deleted_at IS NULL.

insight_reports: (user_id, period_start, period_end, status).

resources: (status, category, verified_at).


### 11.5 RLS per tabel

| Tabel | SELECT | INSERT | UPDATE | DELETE/arsip |
| --- | --- | --- | --- | --- |
| profiles | id = auth.uid() | id = auth.uid() | id = auth.uid() | Hanya pemilik melalui alur delete account. |
| daily_checkins | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid() | Delete hanya lewat policy/flow eksplisit bila didukung. |
| tasks | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid() | Soft delete via archived_at untuk record sendiri. |
| availability_blocks | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid() | Record milik sendiri. |
| schedule_plans | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid(); service memvalidasi status/version | Tidak hard delete dari client; retention sesuai policy. |
| schedule_items | Via parent schedule_plans.user_id = auth.uid() | Via parent plan milik user | Via parent plan milik user | Tidak hard delete dari client; preserve version history. |
| focus_sessions | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid() | Tidak hard delete dari client; retention policy. |
| digital_activity_logs | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid() | Soft delete own row via deleted_at. |
| insight_reports | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid() | Pemilik sesuai delete/retention policy. |
| resources | status = published bagi user umum/mahasiswa. | Role pengelola melalui server-side authorization. | Role pengelola melalui server-side authorization. | Archive melalui role pengelola; bukan mahasiswa. |

Catatan keamanan RLS: `auth.uid()` harus dievaluasi di database untuk setiap operasi. schedule_items tidak memiliki user_id pada model sumber, sehingga kepemilikan dibuktikan melalui join ke schedule_plans. Service-role key tidak boleh tersedia di browser. Kebijakan admin/content manager belum ditetapkan sumber; gunakan role claim yang tervalidasi server jika fitur opsional ini diaktifkan.


### 11.6 Hal yang belum dimodelkan oleh sumber

Tabel audit check-in untuk menyimpan jawaban sebelum update.

Kolom target sederhana pada profil untuk Digital Balance atau target onboarding.

Tabel feedback/report resource jika tombol lapor konten diwajibkan.

Kolom version/updated_at pada schedule_plans atau optimistic concurrency token.

Format JSON terstruktur untuk active_hours, focus_preference, dan input_snapshot.


## 12. Kontrak API / Server Actions

Nama operasi berasal dari rancangan Framework & States. Kontrak ini bukan endpoint yang telah dibuat. Gunakan Server Actions untuk mutasi UI dan Route Handlers untuk integrasi HTTP atau kebutuhan eksternal. Semua payload divalidasi Zod pada boundary server dan session/ownership diperiksa di server.

| Domain / operasi | Input utama | Output sukses | Error utama |
| --- | --- | --- | --- |
| Auth: register | display_name, email, password | Auth result + Profile DTO | VALIDATION_ERROR, AUTH_EMAIL_IN_USE, AUTH_PROVIDER_ERROR |
| Auth: login | email, password | Session/Auth result | AUTH_INVALID_CREDENTIALS, AUTH_PROVIDER_ERROR |
| Auth: logout | session context | {success:true} | UNAUTHENTICATED, AUTH_PROVIDER_ERROR |
| Profile: getProfile | session | Profile DTO | UNAUTHENTICATED, NOT_FOUND |
| Profile: updateProfile | display_name, timezone, focus_preference, active_hours | Profile DTO | VALIDATION_ERROR, FORBIDDEN, CONFLICT |
| Check-in: getDailyCheckin | local_date | DailyCheckin DTO atau null | UNAUTHENTICATED, VALIDATION_ERROR |
| Check-in: upsertDailyCheckin | local_date, mood, energy, stress, focus, sleep_minutes | DailyCheckin DTO | VALIDATION_ERROR, CONFLICT, FORBIDDEN |
| Tasks: listTasks | filters/status/date (opsional) | Task DTO[] | UNAUTHENTICATED, VALIDATION_ERROR |
| Tasks: createTask | title, description, deadline_at, estimated_minutes, difficulty, category, priority | Task DTO | VALIDATION_ERROR, FORBIDDEN |
| Tasks: updateTask | task_id + field yang diubah + updated_at/version bila dipakai | Task DTO | VALIDATION_ERROR, NOT_FOUND, FORBIDDEN, CONFLICT |
| Tasks: archiveTask | task_id, confirm | Task DTO/status result | VALIDATION_ERROR, NOT_FOUND, FORBIDDEN |
| Planner: generatePlan | plan_date, availability reference/input, preferences | Plan DTO + schedule items + reasons + feasibility | VALIDATION_ERROR, INSUFFICIENT_INPUT, ENGINE_FAILED, CONFLICT |
| Planner: acceptPlan | plan_id, version | Accepted Plan DTO | INVALID_STATE, NOT_FOUND, FORBIDDEN, CONFLICT |
| Planner: rejectPlan | plan_id, version | Rejected Plan DTO | INVALID_STATE, NOT_FOUND, FORBIDDEN, CONFLICT |
| Focus: startSession | task_id?, plan_item_id?, planned_seconds, phase=focus | FocusSession DTO | VALIDATION_ERROR, ACTIVE_SESSION_EXISTS, FORBIDDEN |
| Focus: pauseSession | session_id | FocusSession DTO | INVALID_STATE, NOT_FOUND, FORBIDDEN |
| Focus: resumeSession | session_id | FocusSession DTO | INVALID_STATE, NOT_FOUND, FORBIDDEN |
| Focus: finishSession | session_id, action completed/cancelled/interrupted, timestamp context | FocusSession DTO | INVALID_STATE, NOT_FOUND, FORBIDDEN, CONFLICT |
| Digital: createDigitalLog | local_date, category, duration_minutes, note? | DigitalLog DTO | VALIDATION_ERROR, FORBIDDEN |
| Digital: updateDigitalLog | log_id, category?, duration_minutes?, note? | DigitalLog DTO | VALIDATION_ERROR, NOT_FOUND, FORBIDDEN |
| Digital: deleteDigitalLog | log_id | {success:true} | NOT_FOUND, FORBIDDEN |
| Insight: getWeeklyInsight | period_start, period_end | InsightReport DTO | VALIDATION_ERROR, INSUFFICIENT_DATA, FORBIDDEN |
| Insight: generateInsight | period_start, period_end | InsightReport DTO | VALIDATION_ERROR, INSUFFICIENT_DATA, ENGINE_FAILED |
| Resources: listResources | category? | Published Resource DTO[] | VALIDATION_ERROR |
| Resources: getResource | resource_id | Resource DTO | NOT_FOUND, RESOURCE_NEEDS_REVIEW |
| Settings: deleteAccountData | confirmation token/flag + session revalidation | Deletion result and scope | VALIDATION_ERROR, UNAUTHENTICATED, FORBIDDEN, DELETE_FAILED |


### 12.1 Format respons

Sukses: `{ data: T, meta?: { request_id?: string } }`. Error: `{ code: "VALIDATION_ERROR", message: "Periksa kembali input", fieldErrors?: { title: "Judul wajib diisi" } }`. Jangan kirim stack trace, service credentials, SQL details, atau informasi rahasia ke browser. Bentuk wrapper di atas adalah [ASUMSI] standardisasi envelope; contoh error VALIDATION_ERROR mengikuti Framework.


### 12.2 Error code catalogue

| Code | HTTP semantik (Route Handler) | Kapan digunakan |
| --- | --- | --- |
| VALIDATION_ERROR | 400 | Payload tidak sesuai Zod/domain constraint. |
| UNAUTHENTICATED | 401 | Tidak ada session valid. |
| FORBIDDEN | 403 | Pengguna tidak memiliki hak atas record/aksi. |
| NOT_FOUND | 404 | Record tidak ditemukan atau disembunyikan untuk mencegah IDOR. |
| CONFLICT | 409 | Version/status berubah, unique constraint, atau concurrent update. |
| INVALID_STATE | 409 | Transisi domain tidak diizinkan. |
| INSUFFICIENT_INPUT | 422 | Engine tidak memiliki data inti untuk menyusun plan. |
| INSUFFICIENT_DATA | 422 (atau 200 dengan status domain) | Insight belum memenuhi ambang; pilih satu pola konsisten. |
| ACTIVE_SESSION_EXISTS | 409 | Session running lain masih ada. |
| ENGINE_FAILED | 500 | Engine gagal atau tidak dapat menghasilkan plan valid. |
| DELETE_FAILED | 500 | Penghapusan gagal/parsial; tidak boleh mengklaim sukses. |
| AUTH_INVALID_CREDENTIALS | 401 | Kredensial login tidak valid. |
| AUTH_EMAIL_IN_USE | 409 | Email telah digunakan bila provider mengembalikan detail aman. |
| RESOURCE_NEEDS_REVIEW | 404/409 | Resource tidak boleh tampil karena perlu verifikasi ulang. |


### 12.3 Aturan implementasi kontrak

Semua operasi domain memeriksa session dan ownership di sisi server, bukan percaya user_id dari klien.

Semua mutation yang mengubah data mengembalikan row/DTO terbaru dan timestamp.

Accept plan dan finish session harus idempotent/concurrency-safe.

Validasi frontend meningkatkan UX, tetapi validasi server tetap otoritatif.

Server Components boleh mengambil data awal; TanStack Query digunakan selektif untuk cache/refetch; jangan duplikasi server state dalam Zustand.


## 13. Kebutuhan UI/UX Tingkat Tinggi


### 13.1 Daftar halaman

| Route/halaman | Tujuan | Komponen utama |
| --- | --- | --- |
| Landing / | Menjelaskan manfaat, batas produk, CTA register/login. | Hero, ringkasan I-O-A-F, CTA, privacy note. |
| /login | Autentikasi pengguna lama. | Email/password, validation, error, loading. |
| /register | Pembuatan akun. | Display name, email, password, terms/consent explanation. |
| /onboarding | Preferensi awal. | Timezone, focus preference, active hours; optional skip. |
| /dashboard | Ringkasan harian. | Check-in prompt, task overview, accepted plan, activity summary, quick actions. |
| /checkin | Refleksi harian. | Mood/energy/stress/focus/sleep inputs, review, save/update, history cue. |
| /tasks | Daftar/detail/form task. | Task list, filter/sort, create/edit dialog, status action, archive confirmation. |
| /planner | Generate/review/edit plan. | Input summary, plan timeline, schedule item, reason, feasibility conflict, accept/reject/edit. |
| /focus | Timer fokus/jeda. | Task selection, duration, timer, pause/resume/stop confirmation, phase, session summary. |
| /insights | Laporan personal. | Period selector, data coverage, charts, descriptive insight, insufficient data. |
| /digital-balance (Could) | Manual screen-time log. | Category, date, minutes, target and category totals. |
| /resources (Could) | Artikel/direktori dukungan. | Categories, detail, verified date, official URL, needs review. |
| /settings | Profil, privasi, hapus data/akun. | Profile form, privacy explainer, deletion confirmation. |
| /content (Could/admin) | Pengelolaan konten resource. | Resource editor, status, verified_at, owner/verifier. |


### 13.2 Komponen dan pola interaksi

Global shell: navigasi desktop dan mobile, identitas MindSpace, timezone/date indicator, account menu.

Form components: label eksplisit, helper text, validation inline, required/optional distinction, review before important submit.

Planner components: timeline/block card, reason text, conflict summary, state badge draft/accepted, edit/accept/reject actions.

Focus components: large remaining-time display, phase label focus/break, pause/resume/stop controls, clear confirmation.

Insight components: chart with textual summary, period selector, days-of-data coverage, insufficient-data card.

Feedback components: skeleton, inline error/retry, empty state, success confirmation, refetch indicator.


### 13.3 State UI yang wajib dirancang

| State | Perilaku UI | Contoh |
| --- | --- | --- |
| idle | Belum ada operasi/query. | Form siap, tombol aktif. |
| pending/loading | Request awal berlangsung; gunakan skeleton/spinner yang terikat area. | Dashboard awal, generate plan, load insight. |
| success | Server mengonfirmasi data/aksi. | Task tersimpan; plan diterima. |
| empty | Request berhasil tetapi data kosong. | Belum ada task/check-in/log/report. |
| error | Request gagal; pertahankan input bila mutation. | Validation/server error; retry. |
| refetching | Data lama tetap terlihat dengan indikator pembaruan. | Refresh dashboard setelah update task. |
| disabled | Aksi belum memenuhi guard. | Accept hanya untuk plan draft; Resume hanya untuk paused. |
| confirming | Dialog konfirmasi sebelum destructive/irreversible action. | Archive task, stop timer, delete account. |


### 13.4 Responsif dan aksesibilitas

Mobile-first; dashboard dan planner harus dapat digunakan pada layar sempit tanpa horizontal overflow.

Semua field memiliki label programatik; placeholder bukan pengganti label.

Seluruh alur utama dapat dioperasikan dengan keyboard dan fokus terlihat.

Kontras teks/komponen memenuhi WCAG 2.1 AA sebagai target [ASUMSI] untuk pemeriksaan desain dan implementasi.

Grafik Recharts memiliki judul, legenda, satuan, dan ringkasan teks; informasi tidak hanya disampaikan melalui warna.

Error dikaitkan dengan field dan diumumkan secara aksesibel; jangan mengandalkan toast yang hilang cepat.

Timer memiliki representasi teks, phase, dan kontrol yang jelas; tidak mengandalkan animasi saja.


### 13.5 Tone of voice

| Gunakan | Hindari |
| --- | --- |
| “Kamu melaporkan energi lebih rendah hari ini; coba pertimbangkan blok yang lebih singkat.” | “Kamu tidak produktif.” |
| “Jadwal belum muat dalam waktu tersedia. Ada 60 menit pekerjaan yang belum tertampung.” | “Kamu gagal mengatur waktu.” |
| “Data minggu ini belum cukup untuk menampilkan pola.” | “Kondisi mentalmu memburuk.” |
| “Stres yang kamu laporkan tinggi; sistem menawarkan jeda tambahan.” | “Kamu tidak boleh mengerjakan tugas berat.” |


## 14. Requirement Non-Fungsional

| ID | Area | Requirement | Target/verification |
| --- | --- | --- | --- |
| NFR-SEC-01 | Authentication | Semua halaman privat memeriksa session di server. | Test unauthenticated route access; tidak ada flash data privat. |
| NFR-SEC-02 | Authorization/RLS | RLS aktif pada seluruh tabel user-owned; akses lewat auth.uid(). | RLS test dua user; user A tidak dapat SELECT/UPDATE user B. |
| NFR-SEC-03 | Secrets | Supabase service role dan secret lain hanya server-side. | Scan repository/env; browser bundle tidak memuat secret. |
| NFR-SEC-04 | Validation | Zod/client+server validation untuk semua mutation; server otoritatif. | Payload invalid ditolak di server. |
| NFR-SEC-05 | Concurrency | Accept plan, finish session, check-in upsert aman dari double submit/concurrent update. | Idempotency/unique/version tests. |
| NFR-PRV-01 | Data minimization | Hanya data yang diperlukan untuk fitur; penjelasan tujuan dan consent. | Privacy review terhadap setiap field. |
| NFR-PRV-02 | Isolation | Tidak ada akses institusi terhadap data individual. | Tidak ada role/endpoint institution dashboard pada MVP. |
| NFR-PRV-03 | Deletion | Penghapusan dengan konfirmasi dan informasi retensi/backup. | Test delete account/data dan relasi dependent. |
| NFR-PERF-01 | Page performance | [ASUMSI] p75 LCP ≤2,5 detik pada koneksi/perangkat uji yang dinyatakan. | Lighthouse/field metrics pada halaman inti; laporkan lingkungan. |
| NFR-PERF-02 | API latency | [ASUMSI] p95 read <1,5 detik; mutation <2 detik di staging, engine case standar <3 detik. | Instrumentasi request; jangan hitung waktu jaringan peserta sebagai engine time. |
| NFR-REL-01 | Reliability | Core request success rate ≥95% selama pilot [ASUMSI]. | Catat total sukses/gagal auth, check-in, task, planner, timer, insight. |
| NFR-REL-02 | Recovery | Retry tidak membuat duplikat; timer pulih dari timestamp. | Uji double click, reload, tab inactive, transient error. |
| NFR-ACC-01 | Accessibility | [ASUMSI] Target WCAG 2.1 AA untuk form, keyboard, fokus, kontras. | Manual keyboard check + automated scan. |
| NFR-COMP-01 | Browser | [ASUMSI] Uji Chrome/Edge desktop terbaru dan mobile Chrome/Safari yang tersedia. | Smoke test versi/perangkat yang dicatat. |
| NFR-OBS-01 | Observability | Log error terstruktur tanpa isi check-in/task pribadi yang tidak perlu. | Error code, request_id, operation, timestamp; redact PII. |
| NFR-OBS-02 | Auditability | Plan menyimpan input_snapshot dan reason; operasi domain memiliki timestamp. | Review record created_at/updated_at/generated_at/accepted_at. |
| NFR-UX-01 | UX feedback | Loading/empty/error/success/refetching state konsisten. | Test seluruh page state dan retry. |
| NFR-DATA-01 | Data consistency | Timestamp UTC; tanggal harian mengikuti timezone profil. | Test perubahan timezone dan batas tengah malam. |

Target numerik performa dan browser di atas tidak dinyatakan dalam dokumen sumber; semuanya [ASUMSI] untuk membuat DoD dapat diuji. PM/Developer harus mengunci kondisi pengujian dan menyesuaikan target dengan infrastruktur Vercel/Supabase yang digunakan.


## 15. Privasi, Etika, dan Wellbeing Safeguards

| ID | Safeguard | Kewajiban produk |
| --- | --- | --- |
| SAFE-01 | Data minimization | Kumpulkan hanya nama tampilan, email autentikasi, timezone/preferensi, jawaban check-in sukarela, task, slot tersedia, sesi fokus, dan data opsional yang dipakai. Jangan kumpulkan data sensitif lain tanpa keputusan. |
| SAFE-02 | Consent | Jelaskan tujuan penggunaan check-in dan data digital. Consent analitik terpisah dan tidak menjadi syarat seluruh fitur. |
| SAFE-03 | Optional wellbeing input | Pengguna dapat skip seluruh/sebagian check-in; fitur task/timer tetap berjalan. |
| SAFE-04 | No clinical claims | Tidak ada diagnosis, assessment klinis, prediksi gangguan, skor risiko, atau klaim terapi. |
| SAFE-05 | No crisis service | Bukan kanal krisis. Resource resmi hanya jika diverifikasi; jangan memberi kontak yang belum dicek. |
| SAFE-06 | Institution access | Dosen, kampus, organisasi, dan peserta lain tidak dapat mengakses check-in individu. Agregasi institusional tidak masuk MVP. |
| SAFE-07 | RLS | Setiap tabel user-owned dibatasi auth.uid(); uji menggunakan dua akun yang berbeda. |
| SAFE-08 | Retention/deletion | Sediakan alur hapus akun/data; nyatakan cakupan penghapusan dan retensi backup sesuai kebijakan yang benar-benar diterapkan. |
| SAFE-09 | Resource verification | Kontak/tautan menampilkan owner atau verifikator, sumber, verified_at; konten lama disembunyikan/needs_review. |
| SAFE-10 | Non-judgment | Kategori digital tidak diberi label moral; insight menjelaskan pola secara deskriptif. |
| SAFE-11 | Synthetic demo | Gunakan akun dan data sintetis; tidak merekam data peserta pilot di video publik. |
| SAFE-12 | Developer access | Akses operasional dibatasi dan tidak dipakai untuk melihat data pribadi peserta tanpa alasan dan prosedur yang sah. |


### 15.1 Tanggal verifikasi resource

Setiap direktori dukungan wajib memiliki `verified_at` dan `owner_label`/penanggung jawab. Bila tanggal verifikasi melewati masa validasi internal, status menjadi needs_review atau archived. [ASUMSI] Tetapkan interval verifikasi sebagai keputusan operasional per jenis resource; jangan menggunakan tanggal otomatis atau klaim “terbaru” tanpa verifikasi aktual.


### 15.2 Consent dan data untuk demo

Sebelum pilot, tampilkan pemberitahuan partisipasi sukarela dan tujuan pengumpulan.

Jangan minta peserta membagikan isi check-in ke PM, dosen, organisasi, atau peserta lain.

Analisis metrik pilot dilakukan secara agregat dan laporkan jumlah responden.

Video demo publik memakai data Rani/skenario sintetis, bukan akun pribadi yang berisi data nyata.

Jangan menampilkan nomor telepon bantuan yang belum diverifikasi pada demo.


## 16. Rencana Pengujian


### 16.1 Definition of Done per area

| Area | Definition of Done / checklist |
| --- | --- |
| Authentication | Register, login, logout, session expiry, route protection, profile creation no duplicate, onboarding resume, safe error handling. |
| Check-in | Range validation, one row per local date, update/upsert, partial/skip, timezone correctness, retry retains form, planner invalidation. |
| Tasks | Create/read/update/archive, status transitions, completed_at, overdue derived, ownership tests, validation, empty/error. |
| Planner | Input validation, no-checkin fallback, deadline/priority, capacity logic, slot constraints, breaks/split, infeasible case, reasons, draft/accept/reject/edit/versioning, old active plan preserved. |
| Focus timer | Start/pause/resume/stop, confirm stop, focus/break phase, tab inactive, reload recovery, accurate elapsed, idempotent finish, task not auto-completed. |
| Digital balance (if included) | Duration/category validation, multiple logs, aggregate, target optional, edit/delete, no moralizing copy. |
| Insight | Timezone period, threshold/coverage, insufficient_data, descriptive wording, graph text alternative, ownership, stale report handling. |
| Resource (if included) | Published/verified gate, verified_at, owner/source, stale resource handling, no invented contact, role isolation. |
| Security | RLS tested with two users; user A cannot read/update user B; service key server-only; private route guard. |
| UX/accessibility | Responsive mobile/desktop, keyboard/form labels, contrast, loading/empty/error/success/refetch states. |
| Demo/release | Synthetic account/data, reset process, hosted URL, repository review, video playback and permission test. |


### 16.2 Prioritas pengujian end-to-end

| ID | Skenario | Langkah dan expected result |
| --- | --- | --- |
| E2E-01 | First-time account | Buat akun baru → profile dibuat satu kali → onboarding timezone/focus/active hours → dashboard. Verifikasi route privat tertutup sebelum autentikasi. |
| E2E-02 | Check-in rendah energy/stress tinggi | Isi energy rendah, stress tinggi, focus sesuai skenario → review → submit → satu record per local_date; tidak ada output diagnosis. |
| E2E-03 | Task lifecycle | Tambah 3 task dengan deadline/durasi/difficulty/prioritas → edit task → start → complete satu task → cancel satu task → archive task lain; cek overdue derived. |
| E2E-04 | Engine feasible + reason | Generate plan dengan availability cukup → tampilkan urgency/priority, item, jeda, setiap reason → draft tidak aktif sebelum accept. |
| E2E-05 | Engine adaptation + infeasible | Ubah energy/focus dan generate versi baru → rekomendasi dapat berubah; kurangi availability hingga defisit → tampilkan konflik/unplaced task tanpa jadwal palsu. |
| E2E-06 | Accept/reject + timer | Accept plan dan verifikasi old plan superseded; buat draft lain lalu reject dan old plan tetap; start timer, pause/resume, reload tab, finish, task tidak auto-complete. |
| E2E-07 | Insight sufficient/insufficient | Akun dengan data cukup mendapat report periode/cakupan/grafik deskriptif; akun/data kurang menerima insufficient_data, bukan tren buatan. |


### 16.3 RLS test dengan dua user

| Uji | Aksi | Hasil yang diwajibkan |
| --- | --- | --- |
| RLS-01 | User A SELECT daily_checkins/tasks/plans milik B. | Tidak ada row B yang terbaca. |
| RLS-02 | User A UPDATE/DELETE row milik B dengan ID diketahui. | Ditolak/tidak ada perubahan; UI tidak mengungkap data B. |
| RLS-03 | User A memanggil acceptPlan dengan plan_id milik B. | FORBIDDEN/NOT_FOUND; status plan B tidak berubah. |
| RLS-04 | User A membaca schedule_items yang parent plan milik B. | Ditolak melalui ownership parent plan. |
| RLS-05 | Mahasiswa membaca resources. | Hanya published dan layak verifikasi yang tampil. |
| RLS-06 | Content Manager membuka daily_checkins. | Tidak dapat SELECT record wellbeing. |


### 16.4 Usability test

Rekrut mahasiswa sukarela. Target 5–8 partisipan awal [ASUMSI] cukup untuk menemukan hambatan antarmuka pada pengujian formatif, bukan sampel representatif. Sediakan skenario dan akun demo; jangan meminta peserta mengungkap data wellbeing nyata.

Menyelesaikan register/onboarding.

Menemukan check-in dan memahami bahwa field opsional.

Membuat task dengan deadline/durasi/prioritas.

Membuat availability dan generate plan.

Menjelaskan kembali satu reason dan satu konflik pada planner.

Menerima atau menolak draft.

Memulai, pause, resume, dan menghentikan focus session.

Menemukan insight dan memahami cakupan datanya.

Catat task success/failure, waktu penyelesaian, titik kebingungan, pertanyaan peserta, serta feedback. Jangan mengukur “perbaikan kesehatan mental” atau menarik kesimpulan klinis.


### 16.5 Pilot 14 hari

| Komponen | Rencana |
| --- | --- |
| Peserta | 30–50 mahasiswa sukarela dari beberapa program studi/angkatan (usulan Concept Brief; realisasi disesuaikan kapasitas). |
| Durasi | Target 14 hari, tetapi tidak dapat selesai sebelum 18 Desember 2026. Jendela awal [ASUMSI]: mulai setelah alpha usable (7 Des) untuk check-in dan task; planner, timer, dan insight masuk pilot sejak staging (13 Des). Durasi aktual dilaporkan apa adanya. |
| Aktivitas | Onboarding, daily check-in opsional, task input, planner, focus timer, weekly insight. |
| Data | Activation, weekly return, planner decisions, task completion, satisfaction, bug, dan komentar. Data wellbeing individu tidak dikirim ke institusi/tim evaluator. |
| Evaluasi | Ringkas hasil agregat, nyatakan jumlah peserta aktual, attrition, data missing, dan keterbatasan. |
| Kondisi fallback | Jangan mengklaim pilot 14 hari selesai sebelum deadline. Laporkan durasi dan jumlah peserta aktual, lalu lanjutkan pilot 14 hari setelah submission. |


## 17. Rencana Demo & Pengumpulan TECHCOMFEST


### 17.1 Storyline video demo (3–4 menit)

| Waktu | Adegan | Hal yang harus terbukti |
| --- | --- | --- |
| 00:00–00:25 | Masalah: mahasiswa punya tiga deadline, energi rendah, dan stres tinggi. | Perkenalkan masalah dan positioning, bukan klaim klinis. |
| 00:25–00:55 | Input: check-in dan tiga task beserta deadline, durasi, kepentingan, availability. | Data tervalidasi dan pengguna mengendalikan input. |
| 00:55–01:45 | Generate plan: timeline, urutan, split, jeda, reasons, feasibility. | Engine nyata; draft belum aktif; konflik/defisit jika ada. |
| 01:45–02:20 | Adaptasi: ubah energy/focus dan generate versi baru. | Perubahan input mengubah rekomendasi secara masuk akal; versi baru tersimpan. |
| 02:20–02:55 | Review: edit/accept; timer mulai, pause/resume atau finish. | Kendali pengguna, timestamp, task tidak auto-complete. |
| 02:55–03:30 | Weekly Insight. | Grafik dan kalimat deskriptif dengan periode/cakupan; insufficient-data case boleh ditunjukkan bila waktu memungkinkan. |
| 03:30–03:50 | Penutup: diferensiasi, batas produk, stack dan repository. | MindSpace sebagai wellbeing-aware productivity platform, bukan diagnosis/terapi. |


### 17.2 Checklist kepatuhan rulebook

| Ketentuan | Tindakan/checklist |
| --- | --- |
| Tim maksimal 3 orang | Konfirmasi nama/afiliasi anggota dan role PM/Lead, Designer, Developer. |
| Framework diperbolehkan | Next.js/React/TypeScript/Tailwind/shadcn/Supabase digunakan sebagai framework/libraries. |
| Template dilarang | Jangan mengambil template website siap pakai atau template proyek yang dilarang; dokumentasikan asal komponen yang digunakan. |
| Website builder dilarang | Jangan membangun submission menggunakan Wix/WordPress atau website builder. |
| AI boleh; tim bertanggung jawab | Tim memahami flow, kode, data model, engine, keamanan, dan sanggup menjelaskan setiap bagian yang dibantu AI. Review dan test seluruh kode. |
| Tema/subtema | Hubungkan alur ke Smart Lifestyle & Digital Wellbeing secara nyata, bukan hanya visual. |
| Data demo | Data sintetis, credentials demo terpisah, tidak ada data pribadi peserta. |
| Repository | Tidak ada `.env`, service key, access token, data pengguna, atau credential; README instruksi setup. |


### 17.3 Checklist submission

Video demo di Google Drive: selesai, permission “anyone with link” atau sesuai mekanisme resmi panitia; test link dengan akun lain.

Website: HTTPS/hosting aktif; halaman publik dan demo account dapat digunakan; tidak ada link broken.

GitHub repository: akses sesuai ketentuan; README, env example tanpa secret, seed data sintetis, dan instruksi run.

Uji fresh browser/incognito untuk login, planner, timer, dan insight.

Uji mobile dan desktop; test semua tautan sebelum submit.

Catat tanggal/jam pengumpulan dan lakukan submission lebih awal dari 18 Desember 2026 pukul 23.59 WIB.


### 17.4 Pemetaan ke kriteria penilaian

| Kriteria | Bobot | Bukti yang perlu ditampilkan |
| --- | --- | --- |
| Kesesuaian tema | 25% | Check-in opsional, planner dengan jeda, digital wellbeing, insight deskriptif, safeguard. |
| Fungsionalitas dan kinerja web | 30% | Auth, task, engine, feasibility, accept/reject/versioning, focus timer, insight yang benar-benar bekerja. |
| UI/UX dan estetika | 25% | Desain konsisten, hierarki jelas, responsive, aksesibilitas, empty/loading/error. |
| Demo video | 20% | Satu alur end-to-end, perubahan input, alasan rekomendasi, batasan interpretasi. |


## 18. Roadmap & Pembagian Tugas (3–18 Desember 2026)

Roadmap disusun sebagai sprint pendek dengan urutan risiko tertinggi terlebih dahulu. Satu developer menjadi bottleneck utama; PM dan designer harus menyiapkan keputusan, acceptance, dan handoff sebelum implementasi masing-masing fitur dimulai.

| Periode | Milestone/aktivitas | PM / Lead | Designer Figma | Developer |
| --- | --- | --- | --- | --- |
| 5 Des | Kickoff, kunci keputusan tahap 1–2, backlog, repo dan environment. | Lock MoSCoW dan keputusan CON yang menahan skema/form tahap 1–2; go/no-go pilot; siapkan demo scenario dan QA matrix. | Finalisasi user flow dan wireframe halaman inti (auth, onboarding, check-in, task, dashboard). | Setup Next.js, TypeScript, Supabase, env, deployment skeleton. |
| 6–7 Des | Foundation dan alpha. | Review acceptance auth/onboarding/check-in/task; siapkan akun dan data sintetis. | Handoff design tokens, form, dashboard, planner states. | Auth, profiles, RLS awal, onboarding, check-in, task CRUD; alpha usable pada 7 Des. |
| 8–10 Des | Engine dan timer. | Review formula, skenario engine, feasibility expected results; kunci keputusan planner dan timer. | Planner timeline/reason/conflict, focus timer states. | Availability, rule-based engine, draft/version/accept/reject, timer timestamp. |
| 11–12 Des | Integrasi dashboard dan insight. | Validasi data/rumus insight, privacy copy, prioritaskan bug. | Insight chart, responsive polish, empty/error/refetch states. | Integrasi dashboard, weekly insight, tests, stale/refetch. |
| 13 Des | Feature freeze core + staging. | Go/no-go untuk fitur opsional; uji alur utama. | Perbaiki isu critical UX. | Staging deploy, RLS test dua user, fix blocker; tag alpha/beta. |
| 14–15 Des | Stabilisasi dan pilot/usability. | Koordinasi partisipan sukarela, informed participation, catat feedback. | Observasi usability, iterasi hanya pada hambatan kritis. | Fix bug core, performance, timer recovery, API errors. |
| 16 Des | Regression dan hardening. | Audit traceability, privacy, demo script, keputusan final. | UI polish dan responsive pass. | Regression E2E, security/RLS, remove secrets, backup/reset demo data. |
| 17 Des | Demo rehearsal dan submission candidate. | Rehearsal, cek narasi/claim, submit links review. | Final visual QA video capture. | Deploy production candidate, audit GitHub/README, smoke test links. |
| 18 Des | Final submission (deadline 23.59 WIB). | Kirim artefak (sebaiknya sebelum sore), verifikasi link dan bukti submission. | Pastikan visual video/landing konsisten. | Monitor hosting, freeze code kecuali fix kritis; verifikasi link. |


### 18.1 Prioritas pemotongan scope jika terlambat

| Urutan pemotongan | Keputusan |
| --- | --- |
| 1 | Hapus animasi, transisi dekoratif, ilustrasi tambahan, dan micro-interaction non-esensial. |
| 2 | Tunda Digital Balance Tracker (Could). |
| 3 | Tunda Resource Center dan Content Manager bila verifikasi konten/role belum siap. |
| 4 | Tunda target onboarding sederhana yang belum punya model data canonical. |
| 5 | Tampilkan insight minimal dengan data coverage dan empty state; jangan menambah visualisasi dekoratif yang tidak mendukung keputusan. |
| Jangan dipotong | RLS, server validation, auth, task, planner feasibility/reason/draft/accept/reject/versioning, timer timestamp, privacy/delete flow, 7 E2E tests inti, synthetic demo data. |

| Risiko jadwal pilot: Pilot 14 hari penuh tidak mungkin selesai sebelum 18 Desember karena alpha baru usable pada 7 Desember. Pilot hanya dapat diklaim sesuai durasi dan jumlah peserta aktual; sisanya dilanjutkan setelah submission. Jangan merekayasa durasi atau hasil. |
| --- |


## 19. Risiko & Mitigasi

| ID | Risiko | Dampak | Mitigasi/trigger tindakan |
| --- | --- | --- | --- |
| R-01 | Scope terlalu luas untuk satu developer. | Core flow tidak selesai dan testing terpangkas. | Terapkan Must-only; Digital Balance/Resource/Content Manager jadi Could dan dipotong lebih dahulu. |
| R-02 | Engine membuat jadwal yang terlihat rapi tetapi tidak feasible. | Kegagalan diferensiasi dan hilang kepercayaan. | Automated tests untuk capacity, overlap, deadline, reason; tampilkan unplaced task dan defisit. |
| R-03 | Formula engine terlalu subjektif/tidak tervalidasi. | Rekomendasi terasa arbitrer. | Publikasikan reason, uji 5+ kasus, simpan snapshot, lakukan tuning berdasar feedback tanpa menyembunyikan formula. |
| R-04 | Check-in dianggap penilaian mental. | Risiko etika dan salah interpretasi. | Copy non-diagnostik, skip/partial, no clinical score/claim, privacy note. |
| R-05 | Kebocoran data antar-user karena RLS salah. | Paparan data personal. | RLS setiap tabel, test dua user, audit schedule_items melalui parent, service key server-only. |
| R-06 | Timezone membuat check-in/insight masuk tanggal yang salah. | Duplikasi harian dan laporan keliru. | Server timezone profile; UTC timestamp; test batas tengah malam dan timezone berubah. |
| R-07 | Timer tidak akurat saat tab idle/reload. | Histori fokus salah. | Timestamp-based calculation, pause accounting, recovery flow, idempotent finish. |
| R-08 | Pilot 14 hari tidak cukup waktu setelah alpha. | Klaim pilot tidak jujur/hasil tidak lengkap. | Mulai pilot hanya setelah alpha layak; laporkan durasi aktual; lanjutkan pasca-submission bila perlu. |
| R-09 | Kontak resource kedaluwarsa atau salah. | Pengguna diarahkan ke layanan tidak tepat. | Jangan publish tanpa owner, sumber, verified_at; sembunyikan needs_review; tidak mengarang nomor. |
| R-10 | AI-generated code tidak dipahami anggota. | Kesulitan menjawab verifikasi dan risiko bug/security. | Review setiap PR, walkthrough arsitektur, unit tests, batasi AI pada kode yang dapat dijelaskan. |
| R-11 | Hosting/Auth/DB mengalami gangguan menjelang submit. | Web tidak dapat diperiksa juri. | Staging lebih awal, smoke test, synthetic demo mode, siapkan rencana rollback dan buffer submission. |
| R-12 | Scope deletion/retention tidak jelas. | Janji privasi tidak sesuai perilaku aktual. | Tetapkan cascade, backup retention, dan copy kebijakan; uji delete end-to-end sebelum rilis. |
| R-13 | Insight menyimpulkan sebab-akibat dari korelasi. | Informasi menyesatkan. | Template bahasa deskriptif, tunjukkan sample coverage, review copy oleh PM. |
| R-14 | Dua tab mengubah/accept plan bersamaan. | Plan aktif atau status tidak konsisten. | Transaction/guard status di server, version check, unique scope key. |
| R-15 | Designer/developer handoff terlambat. | UI dibuat ulang atau berbeda dengan flow. | Freeze flow awal 5 Des, component contract, handoff per halaman dengan state. |
| R-16 | Target metrik dianggap hasil faktual. | Klaim kompetisi tidak akurat. | Label target [ASUMSI], laporkan n, denominator, tanggal, dan hasil aktual terpisah. |


## 20. Konflik & Keputusan Terbuka

Bagian ini mempertahankan inkonsistensi dokumen sebagai keputusan eksplisit. Rekomendasi kolom terakhir merupakan keputusan kerja yang disarankan, bukan klaim bahwa sumber sudah sepakat.

| ID | Pertanyaan/konflik | Rekomendasi keputusan MVP | Pemilik & tenggat |
| --- | --- | --- | --- |
| CON-01 | Apakah sleep_minutes termasuk check-in? Concept Brief menonjolkan 4 skor, Flowchart/Workflow/Framework memasukkan sleep. | Sertakan sebagai field opsional; tidak menghalangi submit dan tidak wajib untuk engine. | PM; final 5 Des (disetujui tim) |
| CON-02 | Task field flowchart lebih ringkas daripada workflow/framework. | Gunakan struktur Framework: title, description, deadline_at, estimated_minutes, difficulty, priority, category, status. Wajib: title, deadline_at, estimated_minutes; priority default normal bila kosong. | PM+Dev; final 5 Des (disetujui tim) |
| CON-03 | Apakah check-in wajib untuk planner? Flowchart meminta data cukup; Workflow dan Framework membolehkan fallback. | Task/availability wajib; check-in opsional dengan fallback jelas dan label personalisasi terbatas. | PM; final 5 Des (disetujui tim) |
| CON-04 | Nama tabel Concept Brief berbeda dari Framework. | Gunakan profiles, daily_checkins, tasks, availability_blocks, schedule_plans, schedule_items, focus_sessions, digital_activity_logs, insight_reports, resources. | Dev; final 5 Des (disetujui tim) |
| CON-05 | Histori jawaban check-in harus dicatat, tetapi Framework tidak menyediakan tabel audit. | MVP menggunakan created_at/updated_at pada record utama; riwayat nilai lama hanya jika audit event/table disetujui. | PM+Dev; final 5 Des (disetujui tim) |
| CON-06 | Workflow menyebut simple target pada onboarding; profiles tidak memiliki target field. | Tunda target onboarding dan jangan menyimpan nilai target di kolom arbitrer. Bila target digital diperlukan, tambahkan lewat keputusan schema. | PM+Dev; final 5 Des (disetujui tim) |
| CON-07 | Delete task: flowchart soft delete; Workflow memisahkan cancelled dan archive. | cancelled adalah status bisnis; archive memakai archived_at. | PM; final 5 Des (disetujui tim) |
| CON-08 | Flowchart trigger engine saat data berubah; Workflow tombol Generate Plan/perubahan penting. | Perubahan menandai planner stale; generate eksplisit; jadwal aktif hanya berubah pada accept. | PM+Dev; 8 Des |
| CON-09 | Apa yang disimpan ketika sebagian task feasible dan sebagian tidak? | [ASUMSI] Simpan partial draft hanya jika item feasible dan seluruh unplaced/conflict tasks ditandai; jika tidak ada item valid gunakan failed. | PM+Dev; 8 Des |
| CON-10 | Minimum data insight tidak ditentukan workflow. Framework menawarkan 7 hari sebagai threshold awal. | Mulai dari 7 hari data berbeda dalam periode 7 hari [ASUMSI]; tampilkan jumlah hari data dan konfigurasi minimum. | PM; 11 Des |
| CON-11 | Workflow menyebut pengguna dapat melaporkan konten resource; schema tidak punya report table. | Tunda tombol report bila kanal pelaporan dan model penyimpanannya belum disepakati. | PM+Dev; 11 Des |
| CON-12 | Focus phase break tidak jelas disimpan sebagai sesi terpisah atau dalam satu focus_session. | [ASUMSI] Satu row per phase (focus/break) dengan task_id/plan_item_id opsional; pastikan actual_seconds tidak mencampur focus dan break. | Dev+PM; 8 Des |
| CON-13 | Tipe focus_preference dan active_hours tidak didefinisikan. | focus_preference integer (menit per blok fokus); active_hours JSON terstruktur dengan timezone. Developer menetapkan bentuk JSON sebelum UI onboarding dikodekan. | Dev+Designer; final 5 Des (disetujui tim) |
| CON-14 | Mood dapat berupa enum atau integer skala 1–5. | Pakai enum mood yang dicantumkan Framework; UI menampilkan label. | PM+Dev; final 5 Des (disetujui tim) |
| CON-15 | Priority field disebut “kepentingan” pada Concept Brief, enum priority pada Framework. | Gunakan enum low/normal/high/urgent; label UI “Tingkat kepentingan”. | PM+Designer; final 5 Des (disetujui tim) |
| CON-16 | Schedule item item_type tidak memiliki enum nilai yang pasti. | [ASUMSI] focus, break, general; review apakah task_id nullable sudah cukup untuk semua tipe. | Dev; 8 Des |
| CON-17 | Interval verifikasi resource tidak ditetapkan. | Jangan publish resource sebelum owner, sumber, dan verified_at ada; interval validasi ditetapkan berdasarkan owner/jenis konten. | PM; sebelum Resource rilis |
| CON-18 | Jadwal pilot 14 hari dan deadline kompetisi sangat rapat. | Alpha usable maksimal 7 Des; pilot dimulai setelah alpha dan durasi aktual dilaporkan; bila belum memadai, lanjutkan pasca-submission. | PM; 7 Des go/no-go |
| CON-19 | Apakah perlu Content Manager pada MVP? | Tidak untuk MVP inti; data resource dapat seeded/static dengan verifikasi manual jika Resource Center benar-benar masuk. | PM+Dev; 11 Des |
| CON-20 | Kebijakan backup/retention dan arti delete account belum ditentukan. | Tulis kebijakan konkret berdasarkan konfigurasi Supabase/backups; jangan berjanji data hilang dari backup sebelum waktunya. | PM+Dev; sebelum production |


### 20.1 Daftar keputusan yang wajib dikunci sebelum implementasi terkait

5 Desember (final, disetujui tim): CON-01, CON-02, CON-03, CON-04, CON-05, CON-06, CON-07, CON-13, CON-14, CON-15.

8 Desember: CON-08, CON-09, CON-12, CON-16. 11 Desember: CON-10, CON-11, CON-19.

Sebelum production: CON-17, CON-20; sebelum pilot: consent, data minimization, synthetic demo data.

7 Desember: keputusan go/no-go pilot berdasarkan alpha yang benar-benar usable (CON-18).


## 21. Lampiran – Traceability Matrix

Status seluruh requirement pada dokumen ini adalah “Specified – belum diverifikasi implementasi” karena PRD merupakan spesifikasi, bukan bukti fitur telah dibangun. Sumber halaman merujuk nomor halaman PDF masing-masing. Flowchart terdiri dari Master Flowchart dan delapan flowchart modul (total 9).

| ID requirement | Modul | Sumber dokumen + halaman/flowchart | Prioritas | Status |
| --- | --- | --- | --- | --- |
| FR-AUTH-01 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-AUTH-02 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-AUTH-03 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-AUTH-04 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-AUTH-05 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-AUTH-06 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-AUTH-07 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-AUTH-08 | Authentication & Onboarding | Flowchart p.3; Workflow p.3; Framework p.8,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-01 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-02 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-03 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-04 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-05 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-06 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-07 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-08 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-CHK-09 | Daily Wellbeing Check-in | Flowchart p.4; Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-01 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-02 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-03 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-04 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-05 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-06 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-07 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-08 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-09 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-TSK-10 | Task Management | Flowchart p.5; Workflow p.6; Framework p.6,10,13 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-01 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-02 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-03 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-04 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-05 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-06 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-07 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-08 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-09 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-10 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-11 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-12 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-13 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-14 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-PLN-15 | Adaptive Planning / Engine | Flowchart p.6; Workflow p.7; Concept Brief p.5; Framework p.11,13–14 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-01 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-02 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-03 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-04 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-05 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-06 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-07 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-08 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-09 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-FOC-10 | Focus & Recovery Timer | Flowchart p.7; Workflow p.8; Framework p.12–13 | Must | Specified – belum diverifikasi implementasi |
| FR-DIG-01 | Digital Balance Tracker | Flowchart p.8; Workflow p.9; Framework p.6,12 | Could | Specified – belum diverifikasi implementasi |
| FR-DIG-02 | Digital Balance Tracker | Flowchart p.8; Workflow p.9; Framework p.6,12 | Could | Specified – belum diverifikasi implementasi |
| FR-DIG-03 | Digital Balance Tracker | Flowchart p.8; Workflow p.9; Framework p.6,12 | Could | Specified – belum diverifikasi implementasi |
| FR-DIG-04 | Digital Balance Tracker | Flowchart p.8; Workflow p.9; Framework p.6,12 | Could | Specified – belum diverifikasi implementasi |
| FR-DIG-05 | Digital Balance Tracker | Flowchart p.8; Workflow p.9; Framework p.6,12 | Could | Specified – belum diverifikasi implementasi |
| FR-DIG-06 | Digital Balance Tracker | Flowchart p.8; Workflow p.9; Framework p.6,12 | Could | Specified – belum diverifikasi implementasi |
| FR-INS-01 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-INS-02 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-INS-03 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-INS-04 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-INS-05 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-INS-06 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-INS-07 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-INS-08 | Weekly / Personal Insight | Flowchart p.9; Workflow p.10; Framework p.12,16–17 | Must | Specified – belum diverifikasi implementasi |
| FR-RES-01 | Resource Center | Flowchart p.10; Workflow p.11; Framework p.12,15 | Could | Specified – belum diverifikasi implementasi |
| FR-RES-02 | Resource Center | Flowchart p.10; Workflow p.11; Framework p.12,15 | Could | Specified – belum diverifikasi implementasi |
| FR-RES-03 | Resource Center | Flowchart p.10; Workflow p.11; Framework p.12,15 | Could | Specified – belum diverifikasi implementasi |
| FR-RES-04 | Resource Center | Flowchart p.10; Workflow p.11; Framework p.12,15 | Could | Specified – belum diverifikasi implementasi |
| FR-RES-05 | Resource Center | Flowchart p.10; Workflow p.11; Framework p.12,15 | Could | Specified – belum diverifikasi implementasi |
| FR-DASH-01 | Dashboard | Master Flowchart p.2; Workflow p.4; Framework p.9 | Must | Specified – belum diverifikasi implementasi |
| FR-DASH-02 | Dashboard | Master Flowchart p.2; Workflow p.4; Framework p.9 | Must | Specified – belum diverifikasi implementasi |
| FR-DASH-03 | Dashboard | Master Flowchart p.2; Workflow p.4; Framework p.9 | Must | Specified – belum diverifikasi implementasi |
| FR-DASH-04 | Dashboard | Master Flowchart p.2; Workflow p.4; Framework p.9 | Must | Specified – belum diverifikasi implementasi |
| FR-DASH-05 | Dashboard | Master Flowchart p.2; Workflow p.4; Framework p.9 | Must | Specified – belum diverifikasi implementasi |
| FR-DASH-06 | Dashboard | Master Flowchart p.2; Workflow p.4; Framework p.9 | Must | Specified – belum diverifikasi implementasi |
| FR-SET-01 | Profile / Privacy / Delete | Workflow p.2,13; Framework p.6,13,15; Concept Brief p.6 | Must | Specified – belum diverifikasi implementasi |
| FR-SET-02 | Profile / Privacy / Delete | Workflow p.2,13; Framework p.6,13,15; Concept Brief p.6 | Must | Specified – belum diverifikasi implementasi |
| FR-SET-03 | Profile / Privacy / Delete | Workflow p.2,13; Framework p.6,13,15; Concept Brief p.6 | Must | Specified – belum diverifikasi implementasi |
| FR-SET-04 | Profile / Privacy / Delete | Workflow p.2,13; Framework p.6,13,15; Concept Brief p.6 | Must | Specified – belum diverifikasi implementasi |
| FR-SET-05 | Profile / Privacy / Delete | Workflow p.2,13; Framework p.6,13,15; Concept Brief p.6 | Must | Specified – belum diverifikasi implementasi |
| FR-SET-06 | Profile / Privacy / Delete | Workflow p.2,13; Framework p.6,13,15; Concept Brief p.6 | Must | Specified – belum diverifikasi implementasi |
| NFR-SEC-01 | Non-functional requirements | Framework p.8,13–15 | Must | Specified – belum diverifikasi implementasi |
| NFR-SEC-02 | Non-functional requirements | Framework p.3,13,15–16 | Must | Specified – belum diverifikasi implementasi |
| NFR-SEC-03 | Non-functional requirements | Framework p.3,15 | Must | Specified – belum diverifikasi implementasi |
| NFR-SEC-04 | Non-functional requirements | Framework p.13–14 | Must | Specified – belum diverifikasi implementasi |
| NFR-SEC-05 | Non-functional requirements | Framework p.13 | Must | Specified – belum diverifikasi implementasi |
| NFR-PRV-01 | Non-functional requirements | Concept Brief p.6; Framework p.15 | Must | Specified – belum diverifikasi implementasi |
| NFR-PRV-02 | Non-functional requirements | Workflow p.2; Framework p.15 | Must | Specified – belum diverifikasi implementasi |
| NFR-PRV-03 | Non-functional requirements | Concept Brief p.6; Framework p.13,15 | Must | Specified – belum diverifikasi implementasi |
| NFR-PERF-01 | Non-functional requirements | [ASUMSI PRD] – tidak ditetapkan sumber | Should | Specified – belum diverifikasi implementasi |
| NFR-PERF-02 | Non-functional requirements | [ASUMSI PRD] – tidak ditetapkan sumber | Should | Specified – belum diverifikasi implementasi |
| NFR-REL-01 | Non-functional requirements | Concept Brief p.7; Workflow p.12 | Must | Specified – belum diverifikasi implementasi |
| NFR-REL-02 | Non-functional requirements | Framework p.9,13,16 | Must | Specified – belum diverifikasi implementasi |
| NFR-ACC-01 | Non-functional requirements | Framework p.16; [target WCAG adalah asumsi PRD] | Must | Specified – belum diverifikasi implementasi |
| NFR-COMP-01 | Non-functional requirements | [ASUMSI PRD] – tidak ditetapkan sumber | Should | Specified – belum diverifikasi implementasi |
| NFR-OBS-01 | Non-functional requirements | Framework p.9,14–15 | Must | Specified – belum diverifikasi implementasi |
| NFR-OBS-02 | Non-functional requirements | Framework p.6,11,13–14 | Must | Specified – belum diverifikasi implementasi |
| NFR-UX-01 | Non-functional requirements | Framework p.9; Workflow p.3–12 | Must | Specified – belum diverifikasi implementasi |
| NFR-DATA-01 | Non-functional requirements | Workflow p.5,13; Framework p.6 | Must | Specified – belum diverifikasi implementasi |
| BR-01 | Business Rules | Workflow p.13; Framework p.6 | Must | Specified – belum diverifikasi implementasi |
| BR-02 | Business Rules | Workflow p.5; Framework p.6,10 | Must | Specified – belum diverifikasi implementasi |
| BR-03 | Business Rules | Workflow p.6; Framework p.10 | Must | Specified – belum diverifikasi implementasi |
| BR-04 | Business Rules | Workflow p.7; Framework p.11 | Must | Specified – belum diverifikasi implementasi |
| BR-05 | Business Rules | Workflow p.8; Framework p.12 | Must | Specified – belum diverifikasi implementasi |
| BR-06 | Business Rules | Workflow p.7; Framework p.11 | Must | Specified – belum diverifikasi implementasi |
| BR-07 | Business Rules | Workflow p.7; Framework p.11 | Must | Specified – belum diverifikasi implementasi |
| BR-08 | Business Rules | Workflow p.7; Framework p.11 | Must | Specified – belum diverifikasi implementasi |
| BR-09 | Business Rules | Workflow p.7; Framework p.11 | Must | Specified – belum diverifikasi implementasi |
| BR-10 | Business Rules | Concept Brief p.5; Workflow p.7 | Must | Specified – belum diverifikasi implementasi |
| BR-11 | Business Rules | Workflow p.13; Concept Brief p.5 | Must | Specified – belum diverifikasi implementasi |
| BR-12 | Business Rules | Workflow p.8; Framework p.12 | Must | Specified – belum diverifikasi implementasi |
| BR-13 | Business Rules | Workflow p.10; Framework p.12 | Must | Specified – belum diverifikasi implementasi |
| BR-14 | Business Rules | Framework p.15; Workflow p.2 | Must | Specified – belum diverifikasi implementasi |
| BR-15 | Business Rules | Workflow p.11; Framework p.15 | Must | Specified – belum diverifikasi implementasi |
| BR-16 | Business Rules | Concept Brief p.6; Framework p.15 | Must | Specified – belum diverifikasi implementasi |
| BR-17 | Business Rules | Framework p.13; Concept Brief p.6 | Must | Specified – belum diverifikasi implementasi |
| BR-18 | Business Rules | Framework p.9 | Must | Specified – belum diverifikasi implementasi |
| BR-19 | Business Rules | Framework p.13 | Must | Specified – belum diverifikasi implementasi |
| BR-20 | Business Rules | Framework p.13 | Must | Specified – belum diverifikasi implementasi |


### 21.1 Checklist cakupan 9 flowchart (master + 8 modul)

| No. / flowchart | Decision/diamond dan jalur alternatif | Padanan requirement | Cakupan |
| --- | --- | --- | --- |
| 1. Master End-to-end (p.2) | Session valid? → login/register; profil baru/lengkap? → onboarding/skip; check-in hari ini ada? → isi/perbarui atau lanjut; task tersedia? → tambah atau lanjut; jadwal diterima? → accept atau edit/reject; periode laporan selesai? → generate weekly report atau kembali. | FR-AUTH-01..08; FR-CHK-01..09; FR-TSK-01..10; FR-PLN-01..15; FR-FOC-01..10; FR-INS-01..08; FR-DASH-01..06; BR-01..20. | Covered |
| 2. Authentication & Onboarding (p.3) | Sudah login?; pilih Register/Login; data registrasi valid?; kredensial valid?; profil lengkap?; cabang onboarding dan simpan preferensi. | FR-AUTH-01..08; FR-SET-01..02. | Covered |
| 3. Daily Wellbeing Check-in (p.4) | Check-in hari ini sudah ada?; perbarui jawaban?; input valid?; tampilkan data terakhir; save/update; riwayat; planner marked stale. | FR-CHK-01..09; BR-01..03. | Covered |
| 4. Task Management Lifecycle (p.5) | Pilih aksi tambah/edit/hapus/lihat; validasi data task?; konfirmasi hapus?; ubah status atau tanpa perubahan; soft delete/archive; update list/planner. | FR-TSK-01..10; BR-04..06. | Covered |
| 5. Adaptive Recommendation Engine (p.6) | Data cukup dan valid?; cabang minta data; jadwal memenuhi batas waktu?; konflik dan penyesuaian; pengguna menerima? edit/accept/reject; jadwal lama dipertahankan. | FR-PLN-01..15; BR-07..11,20. | Covered |
| 6. Focus & Recovery Timer (p.7) | Pilih task/general; set durasi; siap mulai?; aksi pause/stop/waktu habis; konfirmasi berhenti; selesai/dibatalkan; recovery break; jeda selesai. | FR-FOC-01..10; BR-12..13. | Covered |
| 7. Digital Balance Tracker (p.8) | Durasi dan kategori valid?; simpan/agregasi; target terlampaui?; saran lembut atau ringkasan; update insight. | FR-DIG-01..06; FR-INS-02,08; BR-14. | Covered – modul Could |
| 8. Personal Wellbeing Insight (p.9) | Data cukup untuk periode ini?; insufficient-data branch atau hitung tren/pola/report/grafik. | FR-INS-01..08; BR-14. | Covered |
| 9. Campus Support & Resource Center (p.10) | Pilih kategori self-care/productivity/campus support/emergency; informasi valid dan terbaru?; perlu verifikasi atau tampilkan detail/kontak. | FR-RES-01..05; SAFE-05,SAFE-09; BR-16. | Covered – modul Could |


### 21.2 Checklist acceptance criteria seluruh workflow

| Workflow sumber | Acceptance criteria sumber | Padanan PRD | Cakupan |
| --- | --- | --- | --- |
| First-time User (Workflow p.3) | Route privat tidak dapat dibuka sebelum auth; profile tidak ganda; preferensi opsional dapat dilewati. | FR-AUTH-01..08; NFR-SEC-01. | Covered |
| Daily Operating (p.4) | Dashboard terbaru; draft belum accepted bukan jadwal aktif; semua perubahan task/session memiliki timestamp. | FR-DASH-01..06; FR-PLN-11..15; FR-TSK-02..10; FR-FOC-03..10; NFR-OBS-02. | Covered |
| Check-in (p.5) | Unique key; nilai dalam rentang; update tanpa kehilangan data lama jika audit dipakai. | FR-CHK-01..09; CON-05; NFR-DATA-01. | Covered; audit history perlu keputusan |
| Task Management (p.6) | Task terikat user_id; completed memiliki completed_at; overdue turunan. | FR-TSK-01..10; BR-04..06; NFR-SEC-02. | Covered |
| Adaptive Planning (p.7) | Draft tidak overwrite active; item mengacu task/tipenya; tidak overlap; setiap rekomendasi memiliki reason. | FR-PLN-01..15; ENG-T01..T08; BR-07..10. | Covered |
| Focus & Recovery (p.8) | Timer akurat saat tab inactive; pause/resume tidak menggandakan waktu; timer tidak auto-complete task. | FR-FOC-01..10; BR-12..13. | Covered |
| Digital Balance (p.9) | Satuan menit; edit/soft-delete; kategori netral. | FR-DIG-01..06. | Covered – modul Could |
| Weekly Insight (p.10) | Periode/cakupan; deskriptif bukan diagnosis/causal; owner-only. | FR-INS-01..08; SAFE-04; NFR-SEC-02. | Covered |
| Resource Center (p.11) | Kontak punya owner/verifikator dan tanggal update; tidak mengganti bantuan profesional; konten dapat dilaporkan. | FR-RES-01..05; SAFE-05,SAFE-09; CON-11. | Covered; report action menunggu keputusan |
| Workflow testing/pilot (p.12) | Partisipasi sukarela; data pribadi tidak dibagikan; hasil agregat; metrik usage tercatat. | Section 3 metrics; Section 15 safeguards; Section 16 usability/pilot. | Covered |
| Business Rules (p.13) | Timezone, unique check-in, derived overdue, draft planner, reason, timestamp timer, descriptive insight, RLS, verified resources. | BR-01..20; Section 8/9/10/11/14/15. | Covered |


## Daftar Sumber Utama

| Kode | Dokumen | Versi/tanggal | Bagian yang menjadi acuan |
| --- | --- | --- | --- |
| S1 | MindSpace_Campus_Rhythm_Concept_Brief.pdf | 8 November 2026; 8 halaman | Konsep, masalah/data riset, fitur, engine, implementasi, pilot, roadmap, kompetisi. |
| S2 | MindSpace_Flowchart_System.pdf | 9 November 2026; 10 halaman | Master flowchart dan 8 flowchart modul. |
| S3 | MindSpace_Workflow_Product.pdf | 9 November 2026; 13 halaman | Aktor, workflow end-to-end dan per fitur, acceptance criteria, business rules, pilot. |
| S4 | MindSpace_Framework_and_States.pdf | 9 November 2026; 17 halaman | Architecture, model data, state machine, guards, API contract, privacy/security, DoD. |

Referensi riset yang dikutip di S1: Ekawati, F. M. et al. (2025). “The health and wellbeing of undergraduate students in Indonesia: descriptive results of a survey in three public universities.” Scientific Reports, 15, 11731. DOI: 10.1038/s41598-025-90527-w. Angka riset dalam PRD mengikuti ringkasan yang tercantum di Concept Brief; denominator dan keterbatasannya dipertahankan.

| Status dokumen: PRD v1.0 siap digunakan sebagai baseline perencanaan dan implementasi. Sebelum coding modul terkait, tim wajib menyelesaikan keputusan CON yang masih terbuka, terutama partial infeasible plan, timer phase storage, nilai source availability_blocks, dan kebijakan deletion/retention. |
| --- |

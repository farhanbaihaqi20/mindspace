# Framework, Architecture & State Management MindSpace v1.0

MINDSPACE / CAMPUS RHYTHM



Framework, Architecture & State
Management
Rancangan framework teknis, model data, kepemilikan state, state machine, dan aturan
transisi untuk implementasi MindSpace.



           DOKUMEN 03 | FRAMEWORK & STATES



                    Find Your Rhythm, Not Just Your Deadline.

              Wellbeing-aware productivity platform untuk membantu mahasiswa memahami kondisi diri, mengatur
                                   aktivitas, dan membangun keseimbangan hidup digital.




Isi dokumen
■   Framework produk Input - Organize - Adapt - Feedback.
■   Arsitektur Next.js, Supabase, database, dan struktur modul.
■   Entity model dan rancangan tabel inti.
■   Katalog lengkap application, UI, server, dan domain states.
■   Transisi state, guard, validasi, keamanan, dan pengujian.


Dokumen kerja untuk menyamakan pemahaman tim sebelum desain UI, implementasi, pengujian, dan demo kompetisi. Statusnya
adalah rancangan teknis awal; detail dapat disesuaikan setelah validasi pengguna.



VERSI 1.0 | 9 NOVEMBER 2026
MINDSPACE / CAMPUS RHYTHM                                                                                         FRAMEWORK & STATES




1. Framework produk: I-O-A-F
Gunakan framework Input - Organize - Adapt - Feedback sebagai kerangka produk. Framework ini memastikan
setiap fitur saling terhubung dan mempunyai fungsi yang jelas.

 Tahap              Pertanyaan yang dijawab            Fitur / proses                                       Output

 INPUT              Bagaimana kondisi dan kebutuhan    Daily Check-in, Tasks, Availability, Preferences,    Data kondisi dan kebutuhan
                    pengguna hari ini?                 Digital Habits.                                      yang tervalidasi.

 ORGANIZE           Apa yang perlu dikerjakan dan      Task management, deadline analysis, priority         Daftar tugas dan batas
                    kapan?                             calculation, time allocation.                        waktu yang terstruktur.

 ADAPT              Bagaimana rencana disesuaikan      Adaptive Recommendation Engine, Smart                Draft jadwal personal yang
                    dengan kapasitas pengguna?         Planner, Focus & Recovery.                           bisa ditinjau pengguna.

 FEEDBACK           Apa yang terjadi setelah rencana   Task history, focus sessions, weekly insight, user   Histori, pola deskriptif, dan
                    dijalankan?                        feedback.                                            masukan untuk siklus
                                                                                                            berikutnya.




  Prinsip arsitektur produk
  Check-in, task, dan availability adalah input; recommendation engine adalah pemroses; planner adalah hasil;
  task completion dan feedback menjadi data evaluasi. Jangan membuat modul berjalan sendiri-sendiri.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                          2
    MINDSPACE / CAMPUS RHYTHM                                                                                             FRAMEWORK & STATES




2. Technology framework yang direkomendasikan
    Layer                   Teknologi                                       Tanggung jawab

    Frontend                Next.js App Router + React + TypeScript         Routing, halaman, komponen, form, server rendering.

    Styling                 Tailwind CSS + shadcn/ui                        Design system, responsive layout, komponen aksesibel.

    Client UI state         Zustand (selektif)                              State lintas-komponen seperti sidebar, filter global, atau draft UI
                                                                            sementara.

    Server/remote state     TanStack Query atau pola fetch server Next.js   Loading, cache, refetch, mutation, retry. Pilih pendekatan
                                                                            konsisten per modul.

    Backend                 Next.js Server Actions + Route Handlers         Business logic, validasi server, API, otorisasi.

    Auth & database         Supabase Auth + PostgreSQL                      Identitas pengguna, persistensi data, relasi, Row Level Security.

    Visualization           Recharts                                        Grafik mood, aktivitas, task progress, dan weekly trends.

    Validation              Zod                                             Validasi payload dan form di boundary aplikasi.

    Hosting                 Vercel + Supabase                               Deployment aplikasi dan layanan database/auth.




Rekomendasi keputusan teknis
■    Gunakan satu codebase Next.js untuk MVP; jangan menambah FastAPI kecuali ada kebutuhan nyata yang tidak
     nyaman dikerjakan di Next.js.
■    Gunakan TypeScript untuk recommendation engine agar domain type dapat dipakai lintas frontend dan
     backend.
■    Gunakan Supabase Row Level Security untuk membatasi setiap record berdasarkan auth.uid().
■    Pilih satu pola server state: server components untuk data awal dan TanStack Query untuk interaksi client yang
     membutuhkan cache/refetch, atau pola yang lebih sederhana bila tim belum perlu Query.




    TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                           3
MINDSPACE / CAMPUS RHYTHM                                                                                                                           FRAMEWORK & STATES




3. Arsitektur aplikasi dan batas modul
                                                           MindSpace Technical Architecture
                                                    Student Browser




                                              Next.js UI / React Components



                                                         UI interaction    HTTP / Server render



                                        Local UI State / Zustand           Next.js App Router




                                                                           Application Services




                     Auth & Profile Service         Task Service            Wellbeing Service             Recommendation Engine   Insight Service




                                                                          Supabase Data Access



                                                                               Auth           Query / Mutation



                                                               Supabase Auth              PostgreSQL + RLS




Modul                               Batas tanggung jawab

Auth/Profile                        Session, profil, onboarding, timezone, preferensi.

Wellbeing                           Check-in harian dan histori jawaban.

Tasks                               CRUD tugas, status, deadline, validasi.

Planner                             Orkestrasi input, algoritma, draft, accept/reject, versi jadwal.

Focus                               Timer, pause/resume, sesi, durasi aktual.

Digital Balance                     Log kategori digital dan agregasi durasi.

Insights                            Agregasi histori dan insight deskriptif.

Resources                           Konten edukasi dan direktori bantuan terverifikasi.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                                                       4
MINDSPACE / CAMPUS RHYTHM                                                                                      FRAMEWORK & STATES




4. Struktur folder yang disarankan
Struktur berikut memisahkan route, komponen, domain service, dan akses data. Nama folder dapat diubah
mengikuti konvensi tim, tetapi batas tanggung jawab sebaiknya tetap dijaga.


  Contoh struktur proyek
  src/
   app/
     (auth)/login/ (auth)/register/
     (app)/dashboard/ (app)/checkin/ (app)/tasks/
     (app)/planner/ (app)/focus/ (app)/insights/
     api/ layout.tsx globals.css
   components/
     ui/ layout/ dashboard/ forms/ charts/
   features/
     auth/ wellbeing/ tasks/ planner/ focus/
     digital-balance/ insights/ resources/
   lib/
     supabase/ validation/ date-time/ utils/
   server/
     services/ repositories/ actions/
   types/ hooks/ store/ config/


Pola per fitur
 Bagian                         Isi

 components                     UI khusus fitur; tidak mengandung query database langsung.

 hooks                          Hook untuk state/form/query yang digunakan UI.

 schemas                        Zod schemas untuk validasi input.

 types                          Entity dan DTO TypeScript.

 services                       Business rules dan use cases.

 repositories                   Operasi query/mutation database.

 actions / route handlers       Boundary server yang memeriksa session, authorization, input, dan memanggil service.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                  5
MINDSPACE / CAMPUS RHYTHM                                                                                                        FRAMEWORK & STATES




5. Model data dan relasi inti
Rancangan database minimal untuk MVP. Gunakan UUID sebagai primary key, created_at/updated_at untuk audit
dasar, dan user_id sebagai pemilik record. Timestamp disimpan dalam UTC; tanggal aktivitas dihitung
menggunakan timezone profil.

Tabel                      Kolom penting                                                               Catatan / relasi

profiles                   id, display_name, timezone, focus_preference, active_hours,                 id sama dengan auth.users.id.
                           onboarding_completed

daily_checkins             id, user_id, local_date, mood, energy, stress, focus, sleep_minutes,        Unique(user_id, local_date). Satu record utama per
                           created_at, updated_at                                                      hari.

tasks                      id, user_id, title, description, deadline_at, estimated_minutes,            Index user_id + status + deadline_at.
                           difficulty, priority, category, status, completed_at, archived_at

availability_blocks        id, user_id, starts_at, ends_at, label, source                              Slot waktu yang tersedia; validasi end > start.

schedule_plans             id, user_id, plan_date, version, status, input_snapshot, generated_at,      Simpan snapshot input agar alasan rekomendasi
                           accepted_at                                                                 dapat ditelusuri.

schedule_items             id, plan_id, task_id, starts_at, ends_at, item_type, status, reason         FK ke plan; task_id opsional untuk break/general
                                                                                                       focus.

focus_sessions             id, user_id, task_id, plan_item_id, status, phase, started_at, ended_at,    Simpan sesi aktual; task_id opsional.
                           planned_seconds, actual_seconds, paused_seconds

digital_activity_logs      id, user_id, local_date, category, duration_minutes, note, deleted_at       Banyak log per hari diperbolehkan; agregasi saat
                                                                                                       query.

insight_reports            id, user_id, period_start, period_end, status, metrics_json,                Simpan hasil dan cakupan data.
                           insights_json, generated_at

resources                  id, title, category, body, official_url, verified_at, status, owner_label   Konten yang ditampilkan harus terverifikasi.




Enum dan nilai domain
 Field                            Nilai yang disarankan

 mood                             very_low, low, neutral, good, very_good (atau skala integer 1-5 dengan label UI).

 energy / stress / focus          Integer 1-5; tentukan arah skala secara konsisten dan jelaskan di UI.

 difficulty                       easy, medium, hard.

 priority                         low, normal, high, urgent.

 category task                    academic, organization, personal, other.

 digital category                 academic, social_media, entertainment, communication, other.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                                           6
MINDSPACE / CAMPUS RHYTHM                                                                                           FRAMEWORK & STATES




6. Peta kepemilikan state
State sebaiknya disimpan di tempat yang paling dekat dengan tanggung jawabnya. Jangan menyimpan data server
di Zustand hanya karena mudah diakses dari semua komponen.

 Jenis state            Contoh                                               Lokasi kepemilikan

 Component-local UI     Modal terbuka, field form, tab aktif, tooltip.       React useState / useReducer.

 Shared UI state        Sidebar, filter global, preferensi tampilan lintas   Zustand bila benar-benar dibutuhkan.
                        halaman.

 Server state           Profil, tasks, check-ins, plans, insights.           Database sebagai source of truth; fetch via Server
                                                                             Components / TanStack Query.

 Mutation state         Saving task, generating plan, deleting log.          Server Action / TanStack mutation state; jangan duplikasi
                                                                             manual.

 Domain state           task.status, plan.status, focus_session.status.      Persist di PostgreSQL; transisi lewat service/use case.

 Derived state          is_overdue, check-in due, weekly totals.             Hitung dari data + waktu; jangan simpan bila dapat
                                                                             diturunkan.

 Timer runtime state    Countdown saat tab aktif.                            Client state; kebenaran waktu dari timestamp
                                                                             server/persisted.




  Rule of thumb
  Database menyimpan fakta bisnis. TanStack Query/server fetch mengelola salinan data server di UI. Zustand
  mengelola state UI lintas komponen. React local state mengelola interaksi lokal. Derived state dihitung, bukan
  diduplikasi.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                           7
MINDSPACE / CAMPUS RHYTHM                                                                                    FRAMEWORK & STATES




7. Application state & UI state
Application state
State                        Makna                                          Transisi utama

initializing                 Aplikasi memeriksa konfigurasi dan session.    -> unauthenticated / authenticated / error

unauthenticated              Tidak ada session valid.                       -> authenticated setelah login

authenticated                Session valid, profil sedang dimuat.           -> onboarding_required / ready

onboarding_required          Profil belum lengkap.                          -> ready setelah preferensi minimum tersimpan

ready                        Halaman privat siap digunakan.                 -> session_expired / unauthenticated

session_expired              Session tidak lagi valid.                      -> unauthenticated dan login ulang

error                        Konfigurasi atau pemeriksaan session gagal.    -> retry / tampilkan halaman error


UI state
State / flag                Contoh pemakaian                               Catatan

isOpen                      Modal task, drawer, dropdown.                  State lokal komponen.

isEditing                   Task form mode edit.                           Dapat diturunkan dari selectedTaskId.

isSubmitting                Check-in atau task sedang dikirim.             Disable tombol submit dan cegah double submit.

isConfirming                Dialog konfirmasi hapus / stop timer.          Jangan mengubah data sampai confirm.

selectedTab                 Tab aktif dashboard atau insight.              URL state bila perlu dapat dibagikan.

filters / sort              Filter kategori task, urutan deadline.         Lokal atau Zustand jika lintas komponen.

toast / notification        Pesan sukses atau error.                       Transient UI state.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                8
    MINDSPACE / CAMPUS RHYTHM                                                                          FRAMEWORK & STATES




8. Server state dan mutation state
Untuk setiap operasi server, UI perlu membedakan loading awal, fetching ulang, submit, sukses, kosong, dan error.
Jangan hanya memakai satu boolean isLoading untuk seluruh proses.

    Query state               Makna                                    Perilaku UI

    idle                      Query belum dimulai.                     Tidak menampilkan hasil.

    pending                   Permintaan pertama berjalan.             Skeleton atau loading placeholder.

    success                   Data berhasil diperoleh.                 Tampilkan data atau empty state.

    error                     Permintaan gagal.                        Tampilkan pesan dan tombol retry.

    refetching                Data lama sedang diperbarui.             Pertahankan data lama, tampilkan indikator kecil.


Mutation state
    Mutation state              Makna                                    Contoh

    idle                        Belum ada aksi.                          Form siap.

    pending                     Request mutation sedang berjalan.        Tombol disabled, spinner.

    success                     Server mengonfirmasi berhasil.           Tutup modal, refresh data, toast sukses.

    error                       Server mengembalikan error.              Pertahankan input dan tampilkan pesan.


Aturan teknis
■    Validasi input dilakukan di frontend untuk UX dan di server untuk keamanan.
■    Jangan menganggap perubahan berhasil sebelum server mengonfirmasi.
■    Gunakan optimistic update hanya jika rollback saat error sudah ditangani.
■    Invalidasi query yang berkaitan setelah mutation: misalnya task berubah -> task list dan planner summary perlu
     diperbarui.




    TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                         9
MINDSPACE / CAMPUS RHYTHM                                                                                          FRAMEWORK & STATES




9. Domain state: check-in dan task
Daily check-in
State persisten yang disarankan: satu record utama dengan status implisit tersimpan (record ada = submitted).
Status form adalah UI state, bukan domain status.

 Jenis                    State                                 Keterangan

 Form UI                  not_started                           Form belum dibuka.

 Form UI                  in_progress                           Pengguna sedang mengisi.

 Form UI                  reviewing                             Pengguna meninjau jawaban.

 Form UI                  submitting                            Submit berjalan.

 Form UI                  success / error                       Server berhasil atau gagal menyimpan.

 Domain record            present / absent                      Ada atau belum ada check-in untuk tanggal lokal.

 Audit event              created / updated                     Peristiwa record dibuat atau diubah; simpan bila perlu histori perubahan.


Task state machine

                                                      Task Lifecycle
                                                                    TODO



                                                                   Start



                                                    IN_PROGRESS                 Cancel



                                                     Complete          Cancel



                                              COMPLETED                    CANCELLED



Catatan: OVERDUE bukan status tersendiri. Tampilkan sebagai label turunan jika deadline sudah lewat dan status masih TODO atau
IN_PROGRESS. Label hilang ketika tugas selesai atau dibatalkan.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                         10
MINDSPACE / CAMPUS RHYTHM                                                                                                                                 FRAMEWORK & STATES




10. Domain state: planner & recommendation engine
Recommendation engine lifecycle
                                                          Recommendation Engine Run States
                                                                                            IDLE



                                                                                              Trigger



                                                                                   COLLECTING_DATA




                                                                                   VALIDATING_DATA



                                                                                         Valid



                                                                                ANALYZING




                                                                          SCHEDULING                    Invalid / missing




                                                                  CHECKING_FEASIBILITY



                                                                     Feasible       No valid plan



                                                          GENERATING_EXPLANATION                    FAILED




                                                                  READY




Schedule plan status
 Status                    Makna                                                                                            Transisi

 draft                     Plan dihasilkan tetapi belum diterima.                                                           -> accepted / rejected / superseded

 accepted                  Pengguna menerima plan dan menjadikannya aktif.                                                  -> superseded saat versi baru diterima

 rejected                  Pengguna menolak draft.                                                                          Terminal; generate draft baru jika dibutuhkan.

 superseded                Plan lama digantikan versi baru.                                                                 Terminal / read-only.

 failed                    Plan tidak dapat dihasilkan.                                                                     Generate ulang setelah input diperbaiki.


Schedule item status
 State                        Makna

 pending                      Item menunggu waktu mulai.

 in_progress                  Item sedang dikerjakan.

 completed                    Aktivitas selesai.

 skipped                      Pengguna melewati item.

 rescheduled                  Item dipindah ke slot lain; simpan referensi versi/slot baru.

Pisahkan status proses engine dari status keputusan pengguna. Engine berstatus READY ketika draft siap; plan berstatus ACCEPTED
hanya setelah pengguna menyetujuinya.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                                                               11
MINDSPACE / CAMPUS RHYTHM                                                                                           FRAMEWORK & STATES




11. Domain state: focus session, digital log, insight,
resource
Focus session
 State                     Makna                                              Aturan

 ready                     Sesi disiapkan.                                    Belum ada waktu fokus terakumulasi.

 running                   Timer fokus berjalan.                              Simpan started_at; hitung elapsed dari timestamp.

 paused                    Pengguna pause.                                    Simpan waktu pause/akumulasi; jangan terus menghitung.

 completed                 Sesi fokus selesai normal.                         Isi ended_at dan actual_seconds.

 cancelled                 Pengguna membatalkan.                              Simpan durasi parsial bila ada.

 interrupted               Sesi terputus tidak normal.                        Diputuskan saat recovery setelah reload/tab ditutup.

Gunakan field phase terpisah: focus atau break. Jangan membuat break_running sebagai status baru jika status sesi dan phase
sudah cukup.

Digital activity log
 State                      Makna

 active                     Catatan tersimpan dan dipakai dalam agregasi.

 edited                     Catatan berubah; dapat direpresentasikan melalui updated_at, bukan status tersendiri.

 deleted                    Catatan di-soft-delete dan tidak ikut agregasi.


Insight report
 State                           Makna

 queued                          Menunggu pemrosesan.

 generating                      Data sedang diolah.

 ready                           Laporan tersedia.

 insufficient_data               Data belum memadai untuk insight yang ditentukan.

 failed                          Pembuatan laporan gagal.

 stale                           Laporan perlu dibuat ulang karena data sumber berubah.


Resource content
 State                           Makna

 draft                           Belum ditayangkan.

 published                       Tampil kepada pengguna.

 archived                        Tidak tampil di daftar utama, tetapi dapat disimpan untuk arsip.

 needs_review (opsional)         Konten perlu verifikasi ulang.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                       12
    MINDSPACE / CAMPUS RHYTHM                                                                                                FRAMEWORK & STATES




12. State transition rules & guards
    Entitas / operasi          Guard yang wajib diperiksa                                            Jika gagal

    Login                      Kredensial valid; session dibuat oleh auth provider.                  Tampilkan error tanpa membocorkan apakah
                                                                                                     email terdaftar bila tidak perlu.

    Create task                User authenticated; title tidak kosong; estimated_minutes > 0;        Tolak request dan kembalikan error field.
                               deadline valid.

    Update task                Record dimiliki user; status transition diperbolehkan.                403/404; jangan membocorkan record user lain.

    Complete task              Task belum cancelled; user pemilik.                                   Tampilkan pesan dan refresh state.

    Submit check-in            Unique(user_id, local_date); skala nilai dalam rentang.               Upsert/update atau tampilkan error validasi.

    Generate plan              Data tugas dan availability cukup; check-in terbaru diketahui atau    Tampilkan data yang kurang; jangan membuat
                               fallback dipilih.                                                     jadwal fiktif.

    Accept plan                Plan berstatus draft dan dimiliki user.                               Tolak jika sudah rejected/superseded.

    Start timer                Tidak ada sesi running lain untuk user, kecuali concurrent session    Minta sesi aktif dilanjutkan/dihentikan.
                               memang diizinkan.

    Complete session           Session running/paused; waktu konsisten.                              Idempotent update; cegah double completion.

    Read insight               User pemilik; periode valid; data cukup.                              Tampilkan insufficient_data atau forbidden.

    Delete account/data        Konfirmasi pengguna; hapus/anonimkan data sesuai kebijakan retensi.   Jangan menghapus tanpa konfirmasi eksplisit.




Idempotency & concurrency
■    Gunakan unique constraint untuk check-in harian dan kunci yang relevan pada plan version.
■    Operasi accept plan harus memeriksa status saat ini di server, bukan mempercayai state browser.
■    Operasi complete/stop timer dibuat idempotent agar klik ganda tidak membuat dua record sesi.
■    Jika dua tab mengubah data yang sama, gunakan updated_at/version untuk mendeteksi konflik bila diperlukan.




    TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                                  13
MINDSPACE / CAMPUS RHYTHM                                                                                              FRAMEWORK & STATES




13. API / Server action contract yang disarankan
Nama di bawah merupakan rancangan kontrak, bukan endpoint yang sudah dibuat. Pilih Server Actions untuk
mutasi form yang dekat dengan UI dan Route Handlers untuk integrasi HTTP atau endpoint yang perlu dipanggil
pihak lain.

Domain               Operasi                                  Input utama                                        Output

Auth/Profile         getProfile / updateProfile               display_name, timezone, preferences                Profile DTO

Check-in             getDailyCheckin / upsertDailyCheckin     local_date, mood, energy, stress, focus,           DailyCheckin DTO
                                                              sleep_minutes

Tasks                listTasks / createTask / updateTask /    title, deadline, duration, difficulty, category,   Task DTO / list
                     archiveTask                              status

Planner              generatePlan / acceptPlan / rejectPlan   plan_date, availability, preferences               Plan DTO + explanations

Focus                startSession / pauseSession /            task_id, planned_seconds, session_id               FocusSession DTO
                     resumeSession / finishSession

Digital              createDigitalLog / updateDigitalLog /    local_date, category, duration_minutes             DigitalLog DTO
                     deleteDigitalLog

Insight              getWeeklyInsight / generateInsight       period_start, period_end                           InsightReport DTO

Resources            listResources / getResource              category, resource_id                              Resource DTO


Format respons error

  Contoh pola error
  { code: "VALIDATION_ERROR", message: "Periksa kembali input", fieldErrors: { title: "Judul wajib diisi" } }

  Gunakan kode yang stabil, pesan ramah pengguna, dan jangan mengirim stack trace atau informasi rahasia ke
  browser.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                             14
MINDSPACE / CAMPUS RHYTHM                                                                                                 FRAMEWORK & STATES




14. Privacy, security, dan wellbeing safeguards
Area                        Aturan implementasi

Authentication              Gunakan Supabase Auth; proteksi route privat dengan validasi session di server.

Authorization               Row Level Security: user hanya dapat SELECT/INSERT/UPDATE/DELETE record miliknya sendiri.

Data minimization           Kumpulkan hanya data yang diperlukan untuk fitur; jelaskan tujuan pengumpulan.

Consent                     Berikan penjelasan dan pilihan yang jelas untuk penggunaan data wellbeing; jangan jadikan persetujuan analitik sebagai
                            syarat semua fitur.

Institution access          Jangan beri dosen/organisasi akses ke mood, stres, atau check-in individu. Agregasi institusional memerlukan
                            persetujuan dan perlindungan re-identification.

Insight language            Gunakan bahasa deskriptif; jangan diagnosis, memberi label klinis, atau menyatakan sebab-akibat dari korelasi.

Support resources           Tampilkan kontak bantuan hanya setelah diverifikasi; cantumkan sumber dan tanggal verifikasi.

Retention & deletion        Sediakan cara menghapus akun/data dan jelaskan retensi/backup sesuai kebijakan produk.

Demo data                   Gunakan data sintetis untuk demo publik; jangan tampilkan data asli peserta.




 Prinsip wellbeing
 MindSpace adalah alat refleksi dan manajemen aktivitas, bukan alat diagnosis, terapi, atau layanan krisis. Jika
 pengguna membutuhkan bantuan profesional, arahkan ke layanan resmi yang terverifikasi.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                                15
    MINDSPACE / CAMPUS RHYTHM                                                                                                        FRAMEWORK & STATES




    15. Definition of Done & test checklist
    Area                     Checklist minimum sebelum dianggap selesai

    Authentication           Register, login, logout, session expiry, route protection, error handling.

    Check-in                 Validation skala, unique per local date, edit/update, timezone, retry.

    Tasks                    Create/read/update/archive, status transitions, overdue derived, ownership checks.

    Planner                  Input valid, deadline prioritization, slot constraints, infeasible case, explanation, accept/reject, versioning.

    Timer                    Start/pause/resume/stop, tab inactive, reload recovery, duration accuracy, idempotent finish.

    Digital balance          Input validation, category summary, edit/delete, target optional.

    Insights                 Date range by timezone, minimum data, empty/error state, descriptive wording, ownership.

    Security                 RLS policies tested with two users; user A cannot read/update user B data.

    UX                       Responsive mobile/desktop, loading/empty/error/success states, keyboard and form accessibility.

    Demo                     One end-to-end scenario prepared; synthetic account and data reset mechanism.




    Skenario uji end-to-end prioritas
1     Buat akun demo baru dan selesaikan onboarding.
2     Isi check-in dengan energi rendah dan stres tinggi sebagai input simulasi, bukan diagnosis.
3     Tambahkan tiga tugas dengan deadline, durasi, dan tingkat kesulitan berbeda.
4     Generate plan; tunjukkan prioritas, jeda, konflik jika ada, dan alasan rekomendasi.
5     Ubah energi menjadi lebih tinggi; generate versi baru dan tunjukkan bahwa rekomendasi dapat berubah.
6     Accept plan, jalankan timer, selesaikan atau hentikan sesi, lalu perbarui task status.
7     Buka weekly insight dan tunjukkan bagaimana data yang cukup menghasilkan ringkasan, sedangkan data
      kurang memberi pesan yang sesuai.



     Prioritas implementasi
     Selesaikan alur autentikasi -> check-in -> task -> recommendation engine -> accept plan -> focus session ->
     insight. Fitur lain bisa ditambahkan setelah alur inti stabil.




    TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                                   16
MINDSPACE / CAMPUS RHYTHM                                                                                         FRAMEWORK & STATES




16. Keputusan desain yang perlu dikunci sebelum
coding
 Keputusan                                    Rekomendasi MVP

 Satu check-in per hari atau banyak?          Satu record utama per user per local date; perubahan memperbarui record dan dapat dicatat
                                              sebagai audit event.

 AI atau rule-based?                          Rule-based adaptive planner dengan alasan yang transparan. AI bukan kebutuhan MVP.

 Screen time otomatis?                        Input manual untuk MVP; integrasi native/OS adalah pengembangan lanjutan.

 Jadwal langsung aktif?                       Tidak. Hasil engine berupa draft sampai diterima pengguna.

 Insight setelah berapa hari?                 Atur minimum data yang masuk akal dan tampilkan jumlah hari data. Tujuh hari dapat
                                              menjadi ambang awal pilot, bukan klaim ilmiah universal.

 Stres tinggi berarti tugas berat dilarang?   Tidak. Gunakan sebagai sinyal untuk menawarkan pilihan/jeda, bukan aturan larangan.

 Institusi bisa melihat data personal?        Tidak. MVP hanya menampilkan data kepada pemilik akun.

 Backend terpisah?                            Tidak untuk MVP. Next.js + Supabase cukup; pisahkan service/module internal.




Dokumen ini adalah spesifikasi awal untuk menyelaraskan produk dan implementasi. Sebelum deployment publik, lakukan review
keamanan, uji RLS, validasi konten dukungan, dan uji kegunaan dengan mahasiswa secara sukarela.




TECHCOMFEST 2027 | SYSTEM DESIGN BLUEPRINT | V1.0 - 9 NOV 2026                                                                      17

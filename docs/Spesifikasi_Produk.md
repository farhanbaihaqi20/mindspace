# Spesifikasi Produk dan Cara Kerja Web MindSpace v1.0

MINDSPACE / CAMPUS RHYTHM


## Spesifikasi Produk dan Cara Kerja Web

Versi 1.0 | 5 Desember 2026

*Find Your Rhythm, Not Just Your Deadline.*


## 1. Gambaran Produk

MindSpace (Campus Rhythm) adalah aplikasi web untuk membantu mahasiswa mengelola tugas dan waktu dengan mempertimbangkan kapasitas serta kebutuhan jeda yang mereka laporkan sendiri. Alur produk menghubungkan refleksi harian, daftar tugas, ketersediaan waktu, rekomendasi jadwal, sesi fokus, dan tinjauan pola pribadi.

MindSpace memberi saran yang dapat diperiksa dan diubah. Pengguna tetap menentukan tugas dan jadwal mana yang dipakai. Informasi wellbeing bersifat refleksi pribadi, bukan penilaian medis.


### Masalah yang dibantu

•  Deadline dan aktivitas kuliah, organisasi, kerja, serta kehidupan pribadi bersaing menggunakan waktu yang sama.

•  Daftar tugas biasa belum membantu memperkirakan pembagian durasi secara realistis.

•  Produktivitas perlu disertai waktu istirahat dan pemulihan.

•  Pengguna ingin memahami pola aktivitasnya tanpa merasa dihakimi atau diawasi.


### Tujuan

•  Membantu pengguna mencatat kondisi harian secara sukarela.

•  Mengatur tugas, tenggat, perkiraan durasi, kepentingan, dan waktu yang tersedia.

•  Menyusun draft rencana yang memperhatikan tenggat, kapasitas, jeda, dan konflik waktu.

•  Membantu pengguna menjalankan sesi fokus dan melihat ringkasan aktivitas.

•  Memberi kendali kepada pengguna untuk mengubah, menerima, atau menolak saran.


### Bukan tujuan

•  Mendiagnosis atau memprediksi kondisi kesehatan mental.

•  Menggantikan tenaga profesional, konseling, atau layanan darurat.

•  Mengukur screen time perangkat secara otomatis pada versi awal.

•  Memungkinkan kampus, dosen, teman, atau organisasi melihat check-in individu.

•  Membuat jadwal yang melampaui ketersediaan waktu seolah-olah seluruh tugas dapat dimuat.


## 2. Pengguna dan Prinsip Dasar


### Pengguna utama

Mahasiswa yang mengelola beberapa tugas dan deadline, serta ingin membagi waktu belajar, aktivitas lain, dan istirahat.


### Prinsip pengalaman

•  Check-in dan pencatatan kebiasaan digital bersifat sukarela.

•  Pengguna boleh melewati seluruh atau sebagian pertanyaan check-in.

•  Rencana yang dibuat sistem selalu berupa draft sampai pengguna menyetujuinya.

•  Setiap rekomendasi jadwal memiliki alasan yang dapat dibaca.

•  Jika data kurang, web tetap menyediakan alur dasar dan memberi tahu pengguna bahwa personalisasi terbatas.

•  Bahasa insight bersifat netral, deskriptif, dan tidak menghakimi.


## 3. Fitur Inti


### 3.1 Akun dan pengaturan awal

Pengguna dapat mendaftar, masuk, dan keluar. Setelah masuk, sistem memeriksa profil dan status pengaturan awal. Pengaturan awal mencakup zona waktu, preferensi durasi fokus, dan jam aktif. Preferensi dapat dilewati dan dilengkapi kemudian. Jika pengaturan belum selesai, sistem membawa pengguna kembali ke langkah yang tertunda.


### 3.2 Check-in harian

Pengguna dapat mengisi atau memperbarui catatan harian berikut:

•  Mood, energi, stres, dan fokus menggunakan skala yang ditampilkan dengan jelas.

•  Durasi tidur dalam menit sebagai informasi opsional.

•  Tanggal lokal yang dihitung menurut zona waktu profil.

Satu catatan disimpan per pengguna per tanggal lokal. Jika catatan hari itu sudah ada, web menampilkan nilai terakhir dan menyediakan tindakan untuk memperbaruinya. Kolom dapat dibiarkan kosong. Nilai tervalidasi sebelum disimpan; perubahan memperbarui waktu pembaruan catatan.


### 3.3 Pengelolaan tugas

Pengguna dapat melihat, menambah, mengubah, menyelesaikan, membatalkan, atau mengarsipkan tugas. Formulir tugas berisi:

•  Judul — wajib.

•  Tenggat — wajib.

•  Perkiraan durasi dalam menit — wajib dan bernilai positif.

•  Deskripsi — opsional.

•  Prioritas dan kategori — menggunakan pilihan yang tersedia; prioritas mendapat nilai bawaan jika tidak dipilih.

Tugas baru berstatus `todo`. Pengguna dapat memulai tugas (`in_progress`), menandainya selesai (`completed`), atau membatalkannya (`cancelled`). Tugas selesai menyimpan waktu selesai. Pengarsipan adalah penghapusan lunak dan berbeda dari pembatalan; data ditandai sebagai arsip, bukan langsung dihapus. Status terlambat dihitung dari tenggat dan status tugas, bukan status yang harus dipilih manual.


### 3.4 Ketersediaan waktu

Pengguna mengatur blok waktu tersedia dan preferensi jam aktif sebagai dasar perencanaan. Sistem menggunakan ketersediaan yang tersimpan untuk mencari slot; waktu yang tidak tersedia tidak boleh diisi sebagai slot tugas. Perubahan ketersediaan dapat membuat rencana yang sudah dibuat menjadi kedaluwarsa (stale), sehingga pengguna dapat membuat ulang draft.


### 3.5 Perencana adaptif

Pengguna memulai pembuatan rencana melalui tindakan **Generate Plan**. Sistem menggunakan tugas aktif, deadline, estimasi durasi, prioritas, blok ketersediaan, preferensi, serta check-in terbaru bila ada.

Hasil pertama selalu berupa draft. Draft menampilkan jadwal yang disarankan, alasan penempatan atau pemecahan tugas, jeda, serta tugas yang belum mendapat slot. Pengguna dapat mengubah draft, menerima, atau menolaknya. Menerima draft menjadikannya rencana aktif dan menggantikan rencana aktif sebelumnya; draft baru tidak menimpa rencana aktif sebelum diterima. Menolak draft tidak mengubah rencana aktif.

Jika semua tugas tidak dapat dimuat, web menunjukkan kekurangan waktu atau konflik dan memberi pilihan penyesuaian. Web tidak menyajikan jadwal penuh yang sebenarnya tidak mungkin dijalankan. Draft parsial boleh ditampilkan jika tugas tanpa slot dijelaskan dengan jelas. Jika tidak ada item jadwal valid, pembuatan rencana dinyatakan gagal dan alasan diberikan.


### 3.6 Timer fokus dan pemulihan

Pengguna memilih sebuah tugas atau sesi fokus umum, lalu mengatur durasi fokus dan jeda. Tombol mulai membuat sesi. Sesi mendukung jeda sementara (pause), lanjut (resume), selesai, dan berhenti dengan konfirmasi. Jika dihentikan sebelum waktunya, sesi menyimpan durasi aktual dan status dibatalkan.

Saat waktu fokus selesai, web menawarkan jeda pemulihan. Pengguna dapat memulai timer jeda, lalu menutup sesi atau kembali ke ringkasan. Waktu dihitung dari timestamp tersimpan agar tetap akurat ketika tab tidak aktif atau halaman dimuat ulang. Timer tidak otomatis menandai tugas sebagai selesai.


### 3.7 Catatan keseimbangan digital (opsional)

Pengguna dapat mencatat sendiri durasi penggunaan per kategori dan tanggal: akademik, media sosial, hiburan, komunikasi, atau lainnya. Durasi disimpan dalam menit. Beberapa catatan per kategori dan tanggal diperbolehkan, lalu web menjumlahkannya untuk ringkasan. Pengguna dapat mengubah atau mengarsipkan catatan. Tidak ada pembacaan otomatis aktivitas perangkat pada versi awal.

Jika target pribadi tersedia di pengaturan berikutnya, sistem dapat membandingkan durasi dengan target itu. Saran yang muncul harus lembut dan netral. Target bukan ukuran keberhasilan pengguna.


### 3.8 Insight pribadi

Halaman insight merangkum check-in, tugas, sesi fokus, dan catatan digital yang tersedia untuk periode lokal yang dipilih. Insight menampilkan rentang tanggal, jumlah hari dengan data, dan cakupan data. Ambang awal untuk menunjukkan pola adalah tujuh hari data; angka ini adalah ketentuan produk awal dan perlu ditinjau dari penggunaan.

Jika data belum cukup, tampilkan keadaan “belum cukup data” dan jelaskan apa yang dapat dicatat. Jika cukup, web menampilkan grafik dan ringkasan pola deskriptif. Insight tidak menyatakan bahwa satu kebiasaan menyebabkan kondisi tertentu dan tidak memberi label klinis.


### 3.9 Pusat sumber daya kampus

Sebagai fitur tambahan, web dapat menampilkan artikel self-care, panduan produktivitas, dukungan kampus, dan informasi bantuan darurat. Setiap sumber harus mencantumkan pemilik/verifikator, tautan atau asal resmi, tanggal verifikasi, dan cara mengaksesnya. Konten yang perlu diperiksa tidak ditampilkan sebagai informasi terverifikasi. Pusat sumber daya tidak menggantikan tenaga profesional atau layanan darurat setempat.


### 3.10 Dashboard dan profil

Dashboard menyajikan ringkasan check-in hari ini, tugas aktif, jadwal yang sudah diterima, aktivitas fokus, serta tautan ke insight. Jika belum ada data, tampilkan petunjuk awal dan tindakan berikutnya. Draft yang belum diterima tidak ditampilkan sebagai jadwal aktif. Setelah pengguna mengubah data, ringkasan terkait diperbarui.

Profil memungkinkan pengguna memperbarui nama tampilan, zona waktu, preferensi fokus, dan jam aktif. Halaman privasi menjelaskan data yang disimpan, tujuan penggunaan, serta sifat opsional check-in dan catatan aktivitas. Penghapusan akun/data memerlukan konfirmasi eksplisit dan hanya dianggap berhasil setelah server mengonfirmasi.


## 4. Cara Kerja Web dari Awal hingga Selesai

1. **Buka web.** Pengunjung melihat tujuan produk dan pilihan daftar atau masuk.

2. **Autentikasi.** Setelah akun dibuat atau kredensial masuk valid, sistem memuat profil milik akun tersebut.

3. **Pengaturan awal.** Pengguna mengisi zona waktu dan preferensi yang diinginkan atau melewati pilihan opsional. Pengaturan yang belum selesai dapat dilanjutkan di kunjungan berikutnya.

4. **Dashboard.** Pengguna melihat ringkasan hari ini. Web menawarkan langkah yang relevan, seperti mengisi check-in, menambah tugas, atau mengatur waktu tersedia.

5. **Check-in pilihan pengguna.** Pengguna dapat mencatat kondisi atau melewati langkah ini. Jika dilewati, planner tetap dapat digunakan dengan preferensi dasar.

6. **Susun tugas dan ketersediaan.** Pengguna memasukkan deadline serta durasi tugas, kemudian memastikan blok waktu yang dapat dipakai.

7. **Minta rencana.** Pengguna menekan Generate Plan. Sistem mengumpulkan data milik akun, memvalidasi input, menghitung prioritas/urgensi dan kapasitas, lalu mencari slot tanpa tumpang tindih.

8. **Tinjau rekomendasi.** Web menjelaskan alasan, jeda, konflik, dan tugas yang belum terjadwal. Pengguna mengubah, menerima, atau menolak draft.

9. **Jalankan aktivitas.** Pengguna memperbarui status tugas dan dapat menjalankan timer fokus maupun jeda pemulihan.

10. **Lihat perkembangan.** Seiring waktu, pengguna dapat melihat agregasi aktivitas dan insight untuk periode tertentu. Jika data belum cukup, web menyatakannya dengan jelas.

11. **Kelola akun.** Pengguna dapat mengubah preferensi atau meminta penghapusan data melalui pengaturan.


## 5. Logika Rekomendasi Jadwal

Mesin rekomendasi adalah aturan yang berjalan di sisi server, bukan percakapan otomatis. Urutan prosesnya:

1. **Ambil data:** profil, preferensi, blok waktu, tugas aktif, dan check-in terbaru bila tersedia.

2. **Validasi:** pastikan data milik pengguna yang masuk, nilai wajib valid, dan tenggat/durasi dapat digunakan.

3. **Fallback:** tanpa check-in, gunakan preferensi dasar dan tandai rekomendasi sebagai personalisasi terbatas. Sistem tidak mengarang kondisi pengguna.

4. **Nilai tugas:** perhitungkan kedekatan deadline dan prioritas/kepentingan untuk menentukan urutan. Alasan penilaian ditampilkan dengan bahasa sederhana.

5. **Sesuaikan kapasitas:** pilih ukuran blok berdasarkan estimasi dan preferensi; tugas panjang dapat dibagi menjadi beberapa sesi.

6. **Tempatkan tugas:** gunakan waktu tersedia, hormati tenggat dan durasi, sisipkan jeda, dan hindari benturan antar-item.

7. **Periksa kelayakan:** hitung tugas yang dapat ditempatkan serta kekurangan waktu. Tampilkan konflik bila semua tugas tidak muat.

8. **Simpan draft:** simpan versi dan snapshot input agar pengguna dapat meninjau hasil yang dibuat dari data tertentu.

9. **Minta keputusan pengguna:** hanya tindakan menerima yang menjadikan draft sebagai jadwal aktif.

Perubahan pada check-in, tugas, preferensi, atau ketersediaan menandai rencana terkait sebagai stale. Perubahan itu tidak otomatis menjalankan ulang planner dan tidak mengubah rencana aktif.


## 6. Status dan Aturan Data Utama


### Status tugas

•  `todo`: menunggu dikerjakan.

•  `in_progress`: sedang dikerjakan.

•  `completed`: selesai; memiliki waktu selesai.

•  `cancelled`: dibatalkan oleh pengguna.

•  `archived_at`: penanda tugas diarsipkan/dihapus lunak.

•  Terlambat: kondisi turunan berdasarkan tenggat terlewati dan tugas belum selesai/dibatalkan/diarsipkan.


### Status rencana

•  `draft`: dibuat dan menunggu tinjauan.

•  `accepted`: diterima dan aktif.

•  `rejected`: ditolak pengguna.

•  `superseded`: digantikan oleh rencana yang baru diterima.

•  `failed`: tidak menghasilkan item jadwal valid.

•  `stale`: input penting berubah sejak rencana dibuat.


### Status sesi fokus

Sesi memiliki status berjalan, dijeda, selesai, atau dibatalkan, serta fase fokus/jeda. Pause dan resume tidak boleh menggandakan durasi. Status timer tidak otomatis mengubah status tugas.


### Aturan waktu

Timestamp disimpan dalam UTC. Tanggal harian dan batas periode laporan dihitung menurut zona waktu profil pengguna. Planner tidak boleh menjadwalkan dua item pada waktu yang sama atau di luar ketersediaan yang ditetapkan.


## 7. Halaman Web

•  **Landing:** gambaran manfaat dan akses daftar/masuk.

•  **Register/Login:** autentikasi dan pesan validasi yang mudah dipahami.

•  **Onboarding:** zona waktu, preferensi fokus, dan jam aktif; bagian opsional bisa dilewati.

•  **Dashboard:** ringkasan, keadaan kosong, serta pintasan ke fitur utama.

•  **Check-in:** form singkat, pembaruan catatan hari ini, dan opsi melewati kolom.

•  **Tasks:** daftar, filter sederhana, form tambah/edit, serta tindakan status/arsip.

•  **Availability:** pengaturan blok waktu yang boleh dipakai planner.

•  **Planner:** Generate Plan, draft jadwal, alasan, konflik, edit, terima, dan tolak.

•  **Focus:** timer fokus/jeda, tugas terkait, pause/resume, selesai, dan berhenti.

•  **Digital Balance:** catatan manual dan ringkasan kategori (fitur tambahan).

•  **Insights:** grafik/pola, rentang tanggal, dan cakupan data.

•  **Resources:** informasi dan tautan dukungan yang diverifikasi (fitur tambahan).

•  **Profile & Privacy:** preferensi, penjelasan data, dan permintaan penghapusan.

Semua halaman privat meminta sesi login. Tampilan mendukung layar ponsel dan desktop, navigasi keyboard, label formulir, kontras yang terbaca, serta keadaan loading, kosong, sukses, dan error.


## 8. Data yang Disimpan dan Batas Akses

Data inti yang diperlukan mencakup profil/preferensi; check-in harian; tugas; blok ketersediaan; rencana dan item jadwal; sesi fokus; catatan aktivitas digital; laporan insight; dan konten sumber daya.

Setiap data personal diikat ke akun pemiliknya. Pengguna hanya dapat membaca atau mengubah catatannya sendiri. Kebijakan akses basis data harus memeriksa kepemilikan pada server, bukan hanya menyembunyikan data di antarmuka. Konten sumber daya publik boleh dibaca pengguna; pengelola konten (jika diaktifkan) tidak mendapat akses ke check-in pribadi. Dashboard pemantauan institusi tidak termasuk dalam produk.

Untuk versi awal, arsitektur yang ditetapkan adalah satu aplikasi web Next.js dengan Supabase untuk autentikasi, PostgreSQL, dan penyimpanan terkontrol. Aturan rekomendasi berjalan sebagai layanan TypeScript di server. Kunci rahasia tidak disimpan di browser atau repositori publik.


## 9. Privasi, Etika, dan Keamanan

•  Kumpulkan hanya data yang diperlukan untuk fitur yang digunakan.

•  Jelaskan tujuan check-in dan aktivitas digital sebelum pengguna memasukkan data.

•  Jangan memakai check-in untuk diagnosis, prediksi gangguan, atau klaim sebab-akibat.

•  Tampilkan wawasan milik pengguna saja; jangan membuka data individu untuk pihak kampus.

•  Gunakan koneksi aman, validasi server, kontrol akses berbasis kepemilikan, dan pembatasan permintaan.

•  Hindari informasi pribadi di log teknis. Gunakan data sintetis untuk demo.

•  Konfirmasi tindakan sensitif seperti penghapusan data dan tunjukkan hasil hanya setelah server berhasil.

•  Sajikan sumber bantuan dengan tanggal verifikasi serta kontak resmi.

•  Rekomendasi tidak boleh mempermalukan pengguna atau mendorong pengabaian istirahat.


## 10. Keadaan Khusus dan Perilaku Web

•  **Check-in dilewati:** pengguna tetap dapat mengatur tugas dan meminta rencana dengan fallback yang terlihat.

•  **Form tidak valid:** tunjukkan kolom dan alasan yang perlu diperbaiki; jangan menyimpan perubahan parsial yang tidak sah.

•  **Tidak ada tugas:** tampilkan keadaan kosong dan tindakan tambah tugas.

•  **Tidak ada waktu yang cukup:** jelaskan defisit dan tugas tanpa slot; jangan mengklaim semua tugas terjadwal.

•  **Draft belum diterima:** rencana aktif sebelumnya tetap berlaku.

•  **Input berubah setelah draft:** tandai draft stale dan tawarkan pembuatan ulang atas tindakan pengguna.

•  **Timer saat tab tidak aktif/reload:** hitung ulang dari timestamp, bukan dari jumlah tick layar.

•  **Data insight belum memadai:** tampilkan jumlah hari data dan ringkasan bahwa pola belum dapat dibuat.

•  **Permintaan server gagal:** pertahankan konteks input sebisa mungkin, tampilkan pesan yang dapat ditindaklanjuti, dan jangan menampilkan keberhasilan palsu.


## 11. Ruang Lingkup Versi Awal


### Termasuk dalam alur utama

•  Akun, profil, onboarding sederhana.

•  Check-in harian opsional.

•  Pengelolaan tugas.

•  Ketersediaan waktu dan preferensi.

•  Pembuatan draft rencana, penjelasan, edit/terima/tolak, dan pemeriksaan kelayakan.

•  Timer fokus/jeda.

•  Dashboard, insight pribadi, privasi, dan pengelolaan akun.


### Fitur tambahan bila waktu memungkinkan

•  Pencatatan digital balance manual.

•  Pusat sumber daya kampus dengan konten terverifikasi.


### Tidak termasuk

•  Pembacaan screen time otomatis atau integrasi sistem operasi.

•  Diagnostik klinis, terapi, atau layanan krisis.

•  AI generatif sebagai penentu jadwal.

•  Social feed, leaderboard, pemantauan individu oleh institusi, atau dashboard kampus.

•  Aktivasi jadwal otomatis tanpa persetujuan pengguna.


## 12. Ringkasan Pengalaman yang Dituju

Pengguna membuka dashboard, melihat apa yang perlu dilakukan, mencatat kondisi bila berkenan, lalu memasukkan tugas dan waktu kosong. MindSpace menyusun rencana yang realistis dan menerangkan alasan serta konflik. Pengguna tetap memilih rencana yang dipakai, menjalankan tugas dengan waktu fokus dan jeda, lalu meninjau pola pribadi ketika data sudah cukup. Dengan alur ini, web membantu pengguna menemukan ritme yang sesuai tanpa mengambil alih keputusannya.


## Dasar Penyusunan

Dokumen ini merangkum kebutuhan produk dari PRD MindSpace Campus Rhythm versi 1.0.2, Concept Brief, Flowchart System, Workflow Product, dan Framework and States. Keputusan yang sudah dikunci di PRD dipakai sebagai acuan: check-in opsional termasuk durasi tidur; field tugas mengikuti model Framework; planner memakai fallback bila check-in kosong; draft perlu diterima sebelum aktif; pembatalan tugas berbeda dari arsip; dan skema data mengikuti Framework.

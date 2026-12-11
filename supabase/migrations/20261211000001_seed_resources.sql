-- =============================================================================
-- S14 Resource Center: seed konten awal (migrasi DATA, bukan perubahan skema)
-- =============================================================================
-- Keputusan CON-19: Content Manager tidak dibangun untuk MVP; data resource
-- di-seed dengan verifikasi manual oleh tim. Keputusan CON-17: resource hanya
-- dipublish bila owner, sumber, dan verified_at ada.
--
-- Isi seed: 6 artikel edukasi generik (3 Perawatan Diri, 3 Produktivitas)
-- yang ditulis tim MindSpace. Kategori Dukungan Kampus dan Bantuan Darurat
-- SENGAJA tidak di-seed kontak apa pun: belum ada kontak kampus yang
-- terverifikasi, dan mengarang nomor atau nama layanan dilarang (FR-RES-04).
-- UI menampilkan keadaan "belum tersedia" yang jujur untuk dua kategori itu
-- sampai tim memverifikasi dan menambahkan datanya.
--
-- Idempotent: id UUID tetap + ON CONFLICT DO NOTHING, aman dijalankan ulang.
-- Dijalankan pemilik proyek dengan: supabase db push
-- =============================================================================

INSERT INTO public.resources (
  id,
  title,
  category,
  body,
  official_url,
  verified_at,
  status,
  owner_label
) VALUES
  (
    'a1000000-0000-4000-8000-000000000001',
    'Menjaga Ritme Tidur di Tengah Jadwal Kuliah',
    'self_care',
    'Jam tidur yang bergeser dari hari ke hari membuat bangun pagi terasa lebih berat, apalagi saat jadwal kuliah berubah-ubah. Ritme yang lebih teratur biasanya dimulai dari jam bangun yang konsisten, karena jam bangun lebih mudah dijaga daripada memaksa diri tidur lebih awal.

Beberapa langkah kecil yang bisa dicoba: tetapkan jam bangun yang sama pada hari kuliah, kurangi cahaya layar dan aktivitas yang terlalu merangsang menjelang tidur, dan beri jeda antara selesai mengerjakan tugas dan waktu tidur. Tidur siang singkat masih wajar, tetapi tidur siang yang terlalu lama atau terlalu sore dapat menggeser kantuk di malam hari.

Catatan tidur pada check-in harian MindSpace bersifat sukarela dan hanya untuk refleksi pribadi. Bila kesulitan tidur berlangsung lama dan mengganggu aktivitas sehari-hari, pertimbangkan bercerita kepada orang yang dipercaya atau mencari dukungan profesional.',
    NULL,
    '2026-12-11T00:00:00Z',
    'published',
    'Tim MindSpace'
  ),
  (
    'a1000000-0000-4000-8000-000000000002',
    'Jeda dan Pemulihan di Sela Belajar',
    'self_care',
    'Belajar dalam blok panjang tanpa jeda sering membuat perhatian menurun di tengah jalan, sehingga waktu yang dihabiskan tidak sebanding dengan yang benar-benar dipahami. Jeda singkat yang direncanakan membantu memisahkan satu blok fokus dari blok berikutnya.

Coba pola sederhana: satu blok fokus sesuai preferensi durasimu, lalu jeda beberapa menit untuk berdiri, minum, atau melihat ke luar jendela. Gunakan jeda untuk benar-benar berpindah aktivitas, bukan berpindah layar. Setelah beberapa blok, ambil jeda yang lebih panjang sebelum melanjutkan.

Di MindSpace, jeda pemulihan disarankan terutama saat stres yang kamu laporkan sedang tinggi. Saran ini bukan larangan mengerjakan tugas berat, melainkan pilihan untuk memecah pekerjaan menjadi bagian yang lebih mudah dimulai.',
    NULL,
    '2026-12-11T00:00:00Z',
    'published',
    'Tim MindSpace'
  ),
  (
    'a1000000-0000-4000-8000-000000000003',
    'Mengenali Tanda Perlu Istirahat dan Mencari Dukungan',
    'self_care',
    'Ada hari-hari ketika lelah terasa wajar setelah jadwal yang padat. Yang perlu diperhatikan adalah pola yang berulang: sulit berkonsentrasi hampir setiap hari, kehilangan minat pada hal yang biasanya disukai, atau merasa kewalahan terus-menerus meski sudah beristirahat.

Langkah pertama yang sering membantu adalah mengurangi beban yang bisa dikurangi: menunda kegiatan yang tidak mendesak, memecah tugas menjadi bagian kecil, dan menjaga kebutuhan dasar seperti makan, minum, dan tidur. Bercerita kepada teman, keluarga, atau dosen wali juga dapat membuka pilihan bantuan yang tidak terlihat saat dipendam sendiri.

MindSpace adalah alat bantu perencanaan dan refleksi, bukan pengganti bantuan profesional. Bila keadaan terasa berat atau tidak membaik, carilah dukungan dari tenaga profesional atau layanan resmi yang terverifikasi di kampusmu.',
    NULL,
    '2026-12-11T00:00:00Z',
    'published',
    'Tim MindSpace'
  ),
  (
    'a1000000-0000-4000-8000-000000000004',
    'Memecah Tugas Besar Menjadi Blok Fokus',
    'productivity',
    'Tugas besar seperti laporan akhir atau proyek semester sering terasa menumpuk karena belum terlihat bagian-bagian kecilnya. Memecahnya menjadi langkah yang jelas membuat titik mulai lebih mudah ditemukan.

Mulailah dengan menuliskan hasil akhir yang diminta, lalu daftar bagian-bagiannya: mencari referensi, membuat kerangka, menulis draf, dan memeriksa ulang. Beri estimasi waktu untuk tiap bagian dan jadwalkan sebagai blok fokus terpisah, bukan satu blok raksasa di malam sebelum tenggat.

Di MindSpace, estimasi durasi dan tenggat yang kamu isi dipakai mesin rekomendasi untuk menyusun urutan dan memecah tugas ke dalam blok yang muat di waktu tersediamu. Kamu tetap memegang kendali: draft jadwal dapat diterima, diubah, atau ditolak.',
    NULL,
    '2026-12-11T00:00:00Z',
    'published',
    'Tim MindSpace'
  ),
  (
    'a1000000-0000-4000-8000-000000000005',
    'Mengatur Tenggat yang Menumpuk',
    'productivity',
    'Beberapa tenggat yang berdekatan adalah hal biasa di pertengahan dan akhir semester. Yang membuat kewalahan biasanya bukan jumlah tugasnya saja, melainkan urutan pengerjaan yang belum diputuskan.

Satu cara memilahnya: urutkan tugas dari tenggat terdekat, lalu perhatikan tingkat kepentingan dan perkiraan durasinya. Tugas yang tenggatnya dekat dan durasinya panjang layak dimulai lebih dulu, sementara tugas kecil yang cepat selesai dapat disisipkan di sela waktu yang pendek. Bila total kebutuhan waktu melebihi waktu yang tersedia, lebih baik terlihat sejak awal daripada diketahui di malam terakhir.

Planner MindSpace memeriksa hal ini lewat feasibility: bila rencana tidak muat, tugas yang belum terjadwal ditampilkan secara eksplisit beserta alasannya, bukan disembunyikan di dalam jadwal yang tidak realistis.',
    NULL,
    '2026-12-11T00:00:00Z',
    'published',
    'Tim MindSpace'
  ),
  (
    'a1000000-0000-4000-8000-000000000006',
    'Kebiasaan Digital yang Lebih Sadar',
    'productivity',
    'Perangkat yang sama dipakai untuk belajar, berkomunikasi, dan hiburan, sehingga batasnya mudah kabur. Mengenali pembagian waktu layar adalah langkah awal sebelum mengubah apa pun.

Pencatatan manual sederhana dapat membantu: catat perkiraan durasi per kategori, misalnya akademik, media sosial, hiburan, dan komunikasi, selama beberapa hari. Tujuannya bukan menilai diri, melainkan melihat pola yang sebenarnya, termasuk kategori yang selama ini tidak disadari besarnya.

Fitur Digital Balance di MindSpace mencatat durasi secara manual dan sukarela, tanpa membaca screen time perangkat. Ringkasannya ditampilkan apa adanya tanpa label baik atau buruk, supaya keputusan berikutnya tetap berada di tanganmu.',
    NULL,
    '2026-12-11T00:00:00Z',
    'published',
    'Tim MindSpace'
  )
ON CONFLICT (id) DO NOTHING;

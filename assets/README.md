# Inventaris Aset MORI

10 pose maskot MORI, PNG transparan 512x512, dari designer (file asli bernama 1.png sampai 10.png). Di repo, aset **hanya boleh dirujuk dengan nama semantik** di tabel ini. Nama angka asli dicantumkan hanya sebagai jejak asal file, jangan dipakai di kode.

| File di repo | Asal | Pose | Dipakai untuk |
| --- | --- | --- | --- |
| `mori-wave.png` | 1.png | Melambai, tersenyum lebar | Sapaan: Dashboard greeting, Landing, onboarding. Pose bawaan MORI bila konteks tidak menuntut pose khusus |
| `mori-calm.png` | 2.png | Duduk tenang, mata tertutup | Konteks tenang: jeda, pernapasan, keadaan netral |
| `mori-celebrate.png` | 3.png | Melompat tertawa gembira | Momen berhasil besar: plan diterima, target tercapai |
| `mori-confused.png` | 4.png | Berpikir dengan tanda tanya | Empty state dan keadaan data belum cukup (insufficient_data di Insight), halaman bantuan |
| `mori-sad.png` | 5.png | Cemberut murung | Konteks empati: hari berat, plan tidak feasible. Pakai hemat, jangan untuk error teknis |
| `mori-sleep.png` | 6.png | Tidur di bantal | Istirahat dan tidur: fase break, pengingat istirahat |
| `mori-cheer.png` | 7.png | Memegang pom-pom menyemangati | Penyemangat: ajakan check-in, dorongan mulai fokus |
| `mori-focus.png` | 8.png | Duduk memakai laptop | Sedang fokus/bekerja: halaman Focus, sesi berjalan |
| `mori-read.png` | 9.png | Membaca buku | Belajar/membaca: Resource Center, Insight |
| `mori-relax.png` | 10.png | Tengkurap santai dengan hati kecil | Santai: recovery selesai, akhir pekan, keadaan ringan |

Kolom "Dipakai untuk" adalah pemetaan bawaan supaya pose konsisten antar halaman. Pose untuk Dashboard greeting dan Landing mengikuti frame Figma. Untuk konteks lain yang belum ada di frame, ikuti tabel ini; bila konteksnya tidak ada di tabel, pakai `mori-wave.png` dan laporkan, jangan memilih pose acak.

Catatan: set ini tidak berisi file logo terpisah. Logo bundar MORI di sidebar Figma adalah gambar MORI di dalam lingkaran; agent memakai `mori-wave.png` di dalam lingkaran `primary`/`tint` mengikuti frame, bukan membuat logo baru.

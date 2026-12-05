# DESIGN.md — MindSpace / Campus Rhythm

Sumber kebenaran tampilan untuk AI coding agent. Diekstrak langsung dari file Figma "Dashboard — MindSpace - Campus Rhythm" (fileKey `XdEkw8ffEphYnRwME8sMwu`) pada 5 Desember 2026. File Figma tidak memakai variables atau components, jadi dokumen ini adalah sistem tokennya: **semua nilai visual di kode wajib berasal dari dokumen ini**, bukan dari menebak frame dan bukan dari default Tailwind/shadcn. Bila nilai yang dibutuhkan tidak ada di sini, buka node Figma yang dirujuk di inventaris layar, ambil nilainya, dan laporkan agar dokumen ini diperbarui.

Status desain: mostly final menurut designer. Perbaikan micro akan datang sebagai daftar dari designer; terapkan hanya item yang ada di daftar itu, jangan mengubah bagian desain lain atas inisiatif sendiri.

## 1. Warna (token)

Hanya 10 warna inti yang benar-benar dipakai di seluruh file. Di luar ini, agent tidak boleh memperkenalkan warna baru.

| Token | Hex | Pemakaian |
| --- | --- | --- |
| `background` | #F5F3EC | Background aplikasi (krem) |
| `surface` | #FFFDF8 | Background kartu, sidebar, input |
| `primary` | #355B49 | Hijau utama: tombol primer, nav aktif, aksen, teks aksen |
| `ink` | #25382F | Teks utama |
| `muted` | #5D6B62 | Teks sekunder, placeholder, caption |
| `border` | #D9E0D5 | Semua garis tepi dan divider |
| `tint` | #E3EADF | Background lembut: badge In Progress, pill, area terpilih |
| `danger` | #8F4E38 | Terracotta: badge Overdue, peringatan, defisit |
| `accent` | #B86F56 | Terracotta muda, aksen sekunder, dipakai sangat terbatas mengikuti frame |
| `sand` | #E7D7C2 | Background notice draft (dipakai pada opacity 40%) |

Catatan inkonsistensi di file Figma (jangan ditiru): warna #365C4A muncul tepat satu kali, itu varian keliru dari `primary` #355B49, selalu pakai #355B49. Warna #7A8B70 muncul satu kali sebagai teks, pakai `muted` #5D6B62 sebagai gantinya.

Pemetaan status:
- Todo: background `surface`, border `border`, teks `ink`.
- In Progress: background `tint`, teks `ink`.
- Overdue: background `danger`, teks putih.
- Badge Fokus dan Istirahat di planner/landing: gaya outline, background `surface`, border `border`.
- Notice draft: background `sand` opacity 40%, border `border`, radius 12.

## 2. Tipografi

Satu-satunya font: **Inter**. Bobot yang dipakai: Regular (400), Medium (500), SemiBold (600), Bold (700, jarang). Jangan memakai font lain dan jangan memakai bobot di luar ini.

| Gaya | Ukuran / line-height | Bobot | Pemakaian |
| --- | --- | --- | --- |
| Hero | 44 / 52 | SemiBold | Judul hero landing |
| Page title | 28 / 36 | SemiBold | Judul halaman dan kartu besar |
| Section title | 20 / 26 | SemiBold | Judul seksi dan kartu |
| Subtitle | 18 / 26 | Medium atau SemiBold | Subjudul |
| Body | 16 / 24 | Regular | Paragraf panjang |
| Body small | 14 / 20-22 | Regular; Medium untuk label dan tombol | Teks bawaan aplikasi, label form, tombol |
| Caption | 12 / 16 | Medium; SemiBold + tracking 0.12px + uppercase untuk eyebrow label | Badge, pill, label kecil, meta |

Teks bawaan aplikasi adalah 14px. Jangan menaikkan ukuran teks global.

## 3. Spacing, Layout, Radius

- Skala spacing yang dipakai: 4, 8, 16, 24, 32. Jangan memakai nilai di luar skala ini untuk gap dan padding baru.
- Radius: 12 untuk tombol, input, item nav, dan kartu (paling dominan); 16 untuk kartu besar; 6 untuk badge dan elemen kecil; 9999 (full) untuk pill, avatar, dan logo.
- Tinggi kontrol standar: 44 (tombol, input, item nav). Badge dan pill: 24. Logo row: 48.
- Shell aplikasi desktop: sidebar tetap 240 (konten dalamnya 208, padding 16), header 68 dengan divider bawah, area konten maksimal 1152 dengan padding 32 di dalam main area (yang lebarnya 1200 setelah sidebar).
- Landing: kontainer konten 1152, sejajar dengan shell.
- Mobile 390: padding layar 16 (konten 358), sidebar diganti **bottom navigation**, header menyusut. Tombol utama mobile boleh 48.

## 4. Ikon dan Aset

- Ikon memakai **Material Symbols Rounded**, ukuran teks 20 di nav dan tombol, nama ikon sesuai nama di frame: home, self_improvement, check_circle, event_note, timer, insights, devices, menu_book, settings. Jangan mengganti set ikon (bukan Lucide, bukan ikon gambar) dan jangan mengarang nama ikon di luar yang ada di frame; ikon baru mengikuti gaya set yang sama.
- Maskot MORI adalah aset gambar yang sudah disediakan tim: 10 pose PNG transparan 512x512 di folder `assets/mori/`, dengan inventaris dan pemetaan pose ke konteks di `assets/README.md`. Di kode, aset hanya boleh dirujuk dengan nama semantiknya (misalnya `mori-wave.png`, `mori-sleep.png`), tidak pernah dengan nama angka aslinya. Dilarang menggambar ulang, mengganti dengan emoji, atau membuat versi sendiri.
- Gambar lain di frame yang bernama "img placeholder" adalah placeholder posisi, bukan aset final.

## 5. Komponen (dibangun satu kali, dipakai semua layar)

Di Figma komponen-komponen ini digambar ulang di tiap layar. Di kode, bangun satu kali sebagai komponen bersama dari acuan Dashboard, lalu pakai ulang. Dilarang membuat ulang versi berbeda per halaman.

| Komponen | Spesifikasi dari frame |
| --- | --- |
| Sidebar | Lebar 240, background `surface`, padding 16, divider kanan `border`. Berisi logo, Nav utama, grup Pendukung (Digital Balance, Resource Center), dan Pengaturan di bawah |
| NavItem | 208 x 44, radius 12, padding horizontal 16, gap ikon-teks 8, ikon 20, teks 14 Medium. Aktif: background `primary`, teks putih. Tidak aktif: teks `ink`, tanpa background |
| Header (app) | Tinggi 68, kiri: tanggal + pill timezone, kanan: profil (avatar inisial 32 + nama). Divider bawah `border` |
| BottomNavigation | Pengganti sidebar di mobile, item mengikuti Nav utama |
| Button Primary | Tinggi 44, background `primary`, teks putih 14 Medium, radius 12, padding horizontal 16 |
| Button Secondary | Tinggi 44, background `background`, border `border`, teks `ink`, radius 12, padding horizontal 16, ikon 20 bila ada |
| Input | Tinggi 44, background `surface`, radius 12, padding horizontal 16, teks 14 Regular, placeholder `muted`. Border bawaan `border`; border keadaan aktif/fokus `primary` opacity 75% ketebalan 1.5px (sesuai contoh Field di Register) |
| Field | Label 14 Medium `ink` di atas input, gap label-input 4 |
| Card | Background `surface`, border `border`, radius 12 (kartu besar 16) |
| Badge | Tinggi 24, radius 6, padding horizontal 8, teks 12 Medium. Varian warna mengikuti pemetaan status di Bagian 1 |
| Pill | Tinggi 24, radius full, padding horizontal 9, teks 12. Contoh: pill timezone dan pill "Sukarela · Hari ini" |
| ScaleInput (check-in) | Pilihan angka 1-5 untuk mood/energi/stres/fokus, label skala di atasnya ("Scale Tingkat Energi", "Scale Tingkat Stres", dan seterusnya). Keadaan terpilih mengikuti frame Daily Check-in |
| PlanRow / ScheduleItem | Baris jadwal dengan rentang waktu, nama aktivitas, dan Badge Fokus/Istirahat |
| StatCard | Kartu statistik kecil di Focus card (nilai besar + label), background `surface` |

State hover, focus, disabled, dan error untuk komponen di atas tidak digambar eksplisit di Figma. Aturan bawaan: turunkan dari token yang ada (hover = primary atau tint sedikit lebih gelap, focus ring = `primary`, error = `danger` untuk border dan teks pesan), jangan memperkenalkan warna baru. Bila ragu, tanyakan sebelum membuat state yang mencolok.

## 6. Aturan Responsif

Hanya ada dua frame acuan: Desktop 1440 dan Mobile 390.
- Di 1024 ke atas: layout desktop penuh dengan sidebar 240.
- Di bawah 1024: sidebar menjadi bottom navigation dan konten satu kolom, mengikuti frame Mobile.
- Di antara 390 dan 1440, layout bersifat fluid: kontainer mengikuti lebar dengan padding yang sama, tanpa breakpoint tambahan yang mengarang susunan baru.
- Tidak boleh ada scroll horizontal di lebar mana pun.

## 7. Inventaris Layar (frame Figma → route)

Implementasi satu layar wajib membuka node frame-nya. Node id adalah id frame desktop; versi mobile ada di baris yang sama.

| Layar | Route | Frame Desktop (node id) | Frame Mobile (node id) |
| --- | --- | --- | --- |
| Landing | / | 7:34 | 7:1020 |
| Register | /register | 7:2 | 7:229 |
| Login | /login | 7:1159 | 7:1192 |
| Onboarding | /onboarding | 7:467 | 7:820 |
| Dashboard | /dashboard | 2:2 | 7:587 |
| Daily Check-in | /checkin | 7:860 | 7:1395 |
| Tasks | /tasks | 32:2 | 41:2 |
| Adaptive Planner | /planner | 7:663 | 7:1219 |
| Focus & Recovery | /focus | 7:1479 | 12:2 |
| Digital Balance | /digital-balance | 7:257 | 7:547 |
| Resource Center | /resources | 7:1071 | 7:1278 |
| Content Management | /content | 7:96 | 7:369 |
| Weekly Insight | /insights | 48:2 | 51:2 |
| Settings & Profile | /settings | 53:2 | 53:84 |

File Figma: https://www.figma.com/design/XdEkw8ffEphYnRwME8sMwu (semua layar dalam satu page "Page 1").

## 8. Cara Agent Memakai Dokumen Ini

1. Sebelum mengerjakan satu layar, buka frame node id layar itu lewat Figma MCP dan baca DESIGN.md bagian komponen yang relevan.
2. Semua warna, font, spacing, dan radius di kode merujuk ke token di dokumen ini dan dikonfigurasi satu kali di theme Tailwind. Dilarang menulis hex mentah tersebar di komponen.
3. Setelah build satu layar, ambil screenshot hasil dan bandingkan dengan screenshot frame Figma-nya. Perbedaan yang ditemukan diperbaiki dulu; yang tidak bisa diperbaiki dilaporkan di laporan slice beserta alasannya.
4. Copy/teks di layar mengikuti teks di frame dan PRD. Jangan menulis ulang copy dengan gaya sendiri.
5. Perubahan desain hanya berasal dari daftar perbaikan micro designer. Di luar daftar itu, desain dianggap beku pada versi dokumen ini.

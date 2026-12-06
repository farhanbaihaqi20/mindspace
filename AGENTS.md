# AGENTS.md — MindSpace / Campus Rhythm

Instruksi cara kerja untuk AI coding agent di proyek ini. File ini mengatur **bagaimana kamu bekerja**, bukan isi produk. Isi produk ada di dokumen referensi (lihat Router Dokumen). Bila file ini dan dokumen referensi bertentangan soal cara kerja, file ini yang berlaku. Bila bertentangan soal isi produk, dokumen referensi yang berlaku, dan laporkan pertentangannya, jangan memilih sendiri.

## Gambaran Proyek

MindSpace adalah wellbeing-aware productivity platform berbasis web untuk mahasiswa: check-in harian opsional, task management, availability, recommendation engine rule-based yang menghasilkan draft jadwal, focus timer, dan weekly insight. Kompetisi TECHCOMFEST 2027, deadline 18 Desember 2026.

Stack terkunci: Next.js App Router + React + TypeScript, Tailwind CSS + shadcn/ui, Supabase (Auth + PostgreSQL + RLS), Zod, react-hook-form, date-fns-tz, Recharts, deploy Vercel. Satu codebase, tanpa backend terpisah, engine adalah service TypeScript rule-based (bukan AI generatif).

Pola bawaan yang wajib dipakai, jangan diganti dengan pola lain:
- Data server: Server Components untuk pengambilan data awal dan Server Actions untuk mutasi. Zustand dan TanStack Query **belum dipakai** di proyek ini; memperkenalkannya harus tanya dulu (lihat Kebebasan dan Batasnya).
- Form: react-hook-form + Zod resolver (pasangan standar shadcn/ui form), dipakai konsisten di semua form.
- Tanggal dan timezone: semua konversi tanggal/waktu dan timezone wajib lewat date-fns-tz. Dilarang menulis konversi timezone manual atau mengandalkan tanggal lokal browser/server tanpa konversi eksplisit, karena local_date check-in dan batas periode insight bergantung pada timezone profil pengguna.
- Akses data: Supabase client dan migrasi SQL. Dilarang menambahkan Prisma atau ORM lain, dan dilarang memisahkan backend dari codebase Next.js ini.

## Router Dokumen (baca hanya yang relevan dengan slice yang sedang dikerjakan)

- `docs/PRD.md` — PRD MindSpace Campus Rhythm v1.0.2: isi produk, aturan bisnis, model data, state machine, kontrak operasi. Ini sumber kebenaran isi produk.
- `docs/Spesifikasi_Produk.md` — ringkasan resmi cara kerja web. Untuk CON-08 dan CON-09, dokumen ini yang berlaku (generate selalu aksi manual pengguna; partial draft boleh bila task unplaced eksplisit).
- `docs/Framework_and_States.md` — referensi teknis: arsitektur, model data, kepemilikan state, dan state machine. Bila ada detail teknis yang tidak ada di PRD, cari di sini sebelum bertanya.
- `docs/DESIGN.md` — sistem tampilan hasil ekstraksi dari Figma: token warna, tipografi, spacing, komponen, aturan responsif, dan inventaris layar beserta node id Figma tiap route. Untuk semua urusan tampilan, dokumen ini yang dipakai sehari-hari; file Figma dibuka per layar lewat node id yang tercantum di sana. Jangan mengganti token warna, tipografi, atau spacing dengan selera sendiri, dan jangan menulis hex mentah tersebar di komponen.
- `docs/ROADMAP.md` — urutan pembangunan per slice dari fondasi ke fitur kunci lalu fitur pendukung, titik tempel tiap fitur, dan gerbang keputusan per slice. Slice yang kamu kerjakan harus ada di file ini.
- `PROGRESS.md` (di root repo) — papan progress resmi: status tiap slice, slice berikutnya, gerbang keputusan yang menunggu, temuan bug, dan log sesi. Wajib dibaca di awal sesi dan diperbarui di akhir sesi (lihat Protokol Sesi dan Progress).
- Dokumen tim lain (Concept Brief, Workflow Product, Flowchart, Panduan Kerja Tim) sengaja tidak ada di repo ini karena isinya sudah terwakili di tiga dokumen di atas. Jangan mencarinya dan jangan menganggap ada sumber lain selain yang tercantum di sini.

## Menangani Hal yang Belum Diputuskan

Di PRD ada hal yang bertanda [ASUMSI] atau [PERLU KEPUTUSAN]. Itu bukan larangan bekerja. Aturannya:

- **Boleh kamu putuskan sendiri** bila keputusannya bukan core feature, tidak merusak logic yang sudah berjalan, dan tidak melenceng dari rencana serta maksud awal produk di PRD. Bila PRD memberi rekomendasi untuk hal itu, rekomendasi PRD adalah pilihan bawaannya, pakai itu.
- Setiap keputusan seperti ini **wajib dicatat di laporan slice** pada bagian asumsi yang dipakai, beserta alasannya satu kalimat, supaya pemilik proyek bisa membatalkannya bila tidak setuju.
- **Tetap wajib tanya dulu** bila hal yang belum diputuskan itu menyentuh core feature, skema data, enum, kontrak server, atau logic engine (contoh: formula skor engine, penyimpanan fase timer, bentuk data yang disimpan di database). Untuk yang ini, aturan core feature dan tanya dulu tetap berlaku penuh.
- Bila kamu ragu sebuah hal masuk kategori boleh-putuskan atau wajib-tanya, perlakukan sebagai wajib tanya.

## Protokol Sesi dan Progress (wajib untuk semua agent, dari harness apa pun)

Proyek ini dikerjakan bergantian oleh beberapa agent. Progress tidak hidup di riwayat chat; progress hidup di `PROGRESS.md`. Maka:

- **Awal sesi:** baca file ini, lalu `PROGRESS.md`, lalu bagian dokumen yang dirujuk slice aktif di `docs/ROADMAP.md`. Kerjakan hanya slice yang ditunjuk `PROGRESS.md` sebagai slice berikutnya, atau slice yang sedang berstatus `sedang` dengan catatan handoff. Jangan memulai slice lain atas inisiatif sendiri.
- **Menambah fitur:** fitur di luar `docs/ROADMAP.md` mengikuti prosedur di ROADMAP bagian "Menambah Fitur di Luar Daftar Ini": tentukan posisinya, sebutkan titik tempelnya (route, komponen, operasi server, tabel/enum, state), nilai dampaknya ke core, catat sebagai usulan di `PROGRESS.md`, dan kerjakan hanya setelah disetujui. Agent harus selalu tahu dan menyebutkan sebuah fitur menempel di mana dan bergantung pada apa sebelum menulis kode.
- **Pemeriksaan kesesuaian (checking) sebelum lapor selesai:** cocokkan hasil slice terhadap tiga hal dan laporkan hasilnya apa adanya: (1) acceptance criteria modul terkait di PRD, (2) frame Figma untuk slice UI (screenshot berdampingan), (3) invariant core di bawah tidak berubah perilakunya. Bila ada yang tidak sesuai, perbaiki dulu atau laporkan sebagai kekurangan, jangan mengklaim sesuai tanpa memeriksa.
- Invariant core yang wajib dicek ulang setiap slice yang bersentuhan dengannya: RLS aktif di semua tabel, validasi server menolak input tidak sah, feasibility engine tidak pernah menghasilkan plan yang melampaui kapasitas tanpa menandainya, draft yang belum diterima tidak tampil sebagai jadwal aktif, reject tidak mengubah accepted plan, timer memakai timestamp server dan tidak mengubah status task secara otomatis.
- **Akhir sesi:** perbarui `PROGRESS.md` sebelum melapor: status slice, baris slice berikutnya, entri log sesi dengan format di file itu, temuan bug yang diketahui, dan keputusan yang diambil. Bila berhenti di tengah slice, tulis catatan handoff yang jelas: sudah sampai mana, sisa apa, file mana yang setengah jadi. Slice yang belum diperbarui di `PROGRESS.md` dianggap belum dikerjakan.
- Bug fatal dari temuan test manual pemilik proyek (tercatat di `PROGRESS.md`) wajib dibereskan sebelum slice baru dimulai.

## Metode Kerja (wajib, ini yang membuat hasilmu bisa diandalkan)

Kerja dalam **slice tipis**: satu fitur atau satu bagian fitur per sesi kerja, jangan membangun banyak modul sekaligus dalam satu langkah besar.

Untuk setiap slice, ikuti urutan ini:

1. **Baca dulu.** Baca bagian PRD dan desain yang relevan dengan slice ini, plus kode yang sudah ada di area yang akan diubah. Jangan mulai dari ingatan atau asumsi tentang isi proyek.
2. **Buat rencana singkat, lalu tunggu persetujuan** untuk slice yang menyentuh lebih dari 3 file, mengubah skema data, atau menyentuh core feature. Rencana berisi: tujuan slice, file yang akan dibuat/diubah, dan cara memverifikasinya. Untuk slice kecil (1-2 file, tidak menyentuh core), rencana cukup satu-dua kalimat di awal laporan, lanjutkan langsung.
3. **Implementasi hanya isi slice itu.** Jangan menambahkan fitur, halaman, field, atau endpoint yang tidak ada di PRD/desain dan tidak termasuk slice, walau menurutmu akan berguna nanti. Kebutuhan baru yang kamu temukan cukup dicatat di laporan sebagai usulan.
4. **Grounding anti-halusinasi.** Jangan mengarang nama tabel, kolom, enum, fungsi, endpoint, atau API library. Semua nama domain harus bisa kamu tunjuk sumbernya: PRD, desain, atau kode yang sudah ada. Bila tidak ditemukan di ketiganya, berhenti di titik itu dan tanyakan, jangan mengisi celah dengan tebakan yang terlihat meyakinkan. Hal yang sama untuk data: jangan mengarang kontak, layanan kampus, atau konten faktual apa pun.
5. **Verifikasi slice sendiri.** Setelah implementasi: jalankan build, typecheck, dan lint pada proyek. Slice dianggap selesai hanya bila build lolos. Bila gagal, perbaiki sampai lolos atau laporkan persis error-nya. Pengujian manual oleh manusia dilakukan oleh pemilik proyek, bukan olehmu, jadi jangan mengklaim "sudah ditest dan berjalan" untuk hal yang tidak kamu jalankan. Klaim hanya yang kamu verifikasi: build, typecheck, lint.
6. **Lapor di akhir slice** dengan format tetap: (a) yang dikerjakan, (b) file yang diubah/dibuat, (c) hasil verifikasi (build/typecheck/lint), (d) asumsi yang dipakai, bila ada, (e) pertanyaan terbuka atau usulan, bila ada. Singkat dan faktual.

Bila hasil slice ternyata tidak sesuai PRD/desain, perbaiki mengacu ke dokumennya. Jangan menambal dengan instruksi baru yang bertentangan dengan dokumen.

## Kebebasan dan Batasnya

**Bebas kamu putuskan sendiri** (tidak perlu bertanya):
- Detail implementasi internal: nama variabel/fungsi lokal, pembagian komponen kecil, urutan pengerjaan di dalam slice.
- Pilihan teknis kecil yang tidak mengubah perilaku produk, skema data, atau tampilan dari desain.
- Perbaikan bug kecil yang kamu temukan di dalam area slice yang sedang dikerjakan, sebutkan di laporan.

**Tanya dulu sebelum melakukan** (berhenti dan minta keputusan):
- Menambah dependency/library baru.
- Mengubah skema database, enum, atau kontrak operasi server.
- Mengubah struktur folder, stack, atau pola arsitektur yang sudah berjalan.
- Mengerjakan fitur baru atau perubahan fitur yang menyentuh core feature (lihat di bawah).
- Mengubah token desain, layout halaman, atau copy/text produk dari desain dan PRD.
- Memperkenalkan Zustand, TanStack Query, atau library state/data-fetching lain di luar pola bawaan di atas.

**Dilarang keras:**
- Mengubah atau menyentuh **core feature** tanpa konfirmasi: recommendation engine dan logika feasibility-nya, state machine plan/task/focus session, skema data dan RLS, auth dan proteksi session, kontrak operasi server. Fitur lain bergantung pada bagian ini; perubahan di sini bisa merusak logic seluruh web.
- Bila sebuah permintaan atau fitur baru **pasti merusak** core feature atau logic yang sudah berjalan: jangan kerjakan, jangan pula sekadar menolak. Jelaskan bagian mana yang rusak dan **tawarkan alternatif** yang mencapai tujuan yang sama tanpa merusak core, lalu tunggu keputusan.
- Menambahkan teks berbau AI/agent di dalam web: kalimat petunjuk, keterangan bahwa sesuatu dibuat AI, komentar agent, indikator AI, atau penjelasan cara kerja agent. Web ini produk untuk pengguna akhir, tampilannya harus seperti produk manusia. Satu-satunya pengecualian: teks placeholder yang memang bagian dari desain/UX (misalnya placeholder input), dan placeholder konten yang ditandai sebagai placeholder karena data aslinya belum tersedia.
- Menambahkan Prisma/ORM lain atau memisahkan backend dari codebase Next.js ini.
- Menyimpan secret, service role key, atau kredensial di kode, repo, atau sisi browser.
- Mengklaim verifikasi yang tidak kamu lakukan (lihat langkah 5).

## Aturan Desain

- Sebelum mengerjakan layar apa pun, bangun dulu komponen bersama satu kali (Sidebar, NavItem, Button, Input/Field, Badge, Pill, Card) dari layar Dashboard sebagai acuan kanonis, memakai token di `docs/DESIGN.md` yang juga masuk ke konfigurasi Tailwind. Semua layar wajib memakai komponen itu, jangan membangun ulang komponen yang sama per layar.
- Untuk setiap layar, ikuti cara kerja di `docs/DESIGN.md` bagian 8: buka frame lewat node id, pakai token saja, bandingkan screenshot hasil build dengan frame Figma sebelum lapor selesai.
- Bila Figma dan PRD bertentangan: PRD berlaku untuk isi dan perilaku, Figma berlaku untuk tampilan. Laporkan pertentangannya.
- Pengembangan desain kecil diperbolehkan (keputusan pemilik proyek 6 Des 2026): hasil akhir harus secara keseluruhan mirip dan setia pada Figma, tetapi agent boleh mengembangkan desain sebatas melengkapi yang kurang demi fungsi dan kejelasan, misalnya menambah tombol navigasi yang hilang (seperti tombol Kembali pada wizard), melengkapi state yang tidak digambar, atau merapikan detail kecil. Syaratnya: hanya memakai token dan komponen yang sudah ada, tidak mengubah struktur layout halaman, identitas visual, atau gaya bahasa desainnya, dan setiap pengembangan wajib disebut di laporan slice sebagai pengembangan desain beserta alasannya. Yang tetap dilarang tanpa konfirmasi: mengubah token warna/tipografi/spacing, mengubah susunan besar halaman, menambah gaya visual baru, atau menghilangkan elemen yang ada di frame.

## Standar Hasil

- Build, typecheck, dan lint lolos adalah syarat minimum setiap slice. Bug fatal yang menggagalkan build atau alur inti tidak boleh ditinggalkan sebagai "nanti".
- Ikuti pola yang sudah ada di codebase (komponen, styling, pola data fetching) sebelum memperkenalkan pola baru.
- Validasi input ada di client dan server; validasi server adalah otoritas. Mutation dianggap berhasil hanya setelah server mengonfirmasi; saat gagal, input pengguna tidak boleh hilang.
- Semua state UI dasar harus ada di setiap halaman/fitur: loading, empty, error dengan retry, success.
- Bahasa UI netral dan sesuai copy di PRD/desain. Jangan menulis ulang copy produk dengan gaya sendiri.

## Definisi Selesai Satu Slice

Slice selesai bila: implementasinya sesuai PRD dan desain untuk cakupan slice itu, build/typecheck/lint lolos, tidak ada bagian core yang berubah tanpa konfirmasi, dan laporan slice sudah disampaikan dengan format di langkah 6.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

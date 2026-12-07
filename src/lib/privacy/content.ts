export const PRIVACY_PAGE_PATH = "/privacy";
export const PRIVACY_LINK_LABEL = "Privasi & Penggunaan Data";

export const PRIVACY_PAGE_SUBTITLE =
  "Penjelasan faktual mengenai data pribadi yang disimpan MindSpace, tujuan penggunaannya, batas akses per akun, serta kebijakan penghapusan permanen.";

export const PRIVACY_SETTINGS_LEAD =
  "Seluruh data refleksi, tugas, dan jadwal hanya disimpan untuk akunmu dan tidak dibagikan kepada pihak kampus, dosen, atau pengguna lain.";

export type PrivacyDataGroup = {
  id: string;
  label: string;
  purpose: string;
};

export const PRIVACY_DATA_GROUPS: ReadonlyArray<PrivacyDataGroup> = [
  {
    id: "profile",
    label: "Profil & preferensi",
    purpose:
      "Nama panggilan, email akun, zona waktu, durasi fokus, dan jam aktif untuk identitas serta acuan waktu.",
  },
  {
    id: "tasks",
    label: "Tugas",
    purpose:
      "Judul, deskripsi, tenggat, estimasi durasi, kesulitan, dan tingkat kepentingan untuk pengelolaan tugas dan jadwal.",
  },
  {
    id: "checkin",
    label: "Daily check-in (opsional)",
    purpose:
      "Mood, energi, stres, fokus, dan durasi tidur untuk refleksi harian serta konteks jadwal. Dapat dilewati tanpa mengunci fitur lain.",
  },
  {
    id: "availability",
    label: "Blok ketersediaan",
    purpose:
      "Rentang tanggal dan jam kosongmu sebagai batas waktu penyusunan draft jadwal.",
  },
  {
    id: "plans",
    label: "Rencana jadwal",
    purpose:
      "Draft dan jadwal aktif beserta alasan penempatan untuk ditinjau, diterima, atau ditolak.",
  },
  {
    id: "focus",
    label: "Sesi fokus & pemulihan",
    purpose:
      "Timestamp mulai/selesai dan durasi aktual untuk menjaga akurasi timer dan ringkasan harian.",
  },
  {
    id: "insights",
    label: "Laporan insight",
    purpose:
      "Ringkasan deskriptif mingguan dari check-in, tugas, dan sesi fokus — bukan penilaian klinis atau medis.",
  },
];

export const PRIVACY_ACCESS_RULES: ReadonlyArray<{
  title: string;
  detail: string;
}> = [
  {
    title: "Isolasi kepemilikan per akun (RLS)",
    detail:
      "Setiap baris data pribadimu terikat ke akun pemiliknya di basis data dengan aturan Row Level Security (RLS), sehingga hanya akunmu yang dapat membaca dan mengubah datamu sendiri.",
  },
  {
    title: "Tidak ada akses institusi atau pihak ketiga",
    detail:
      "Data refleksi, tugas, jadwal, sesi fokus, dan laporan insight tidak dibuka untuk pihak kampus, dosen, organisasi, atau pengguna lain.",
  },
  {
    title: "Bukan alat diagnosis atau layanan krisis",
    detail:
      "MindSpace adalah alat refleksi dan perencanaan belajar pribadi, bukan layanan diagnosis, terapi klinis, atau penanganan darurat.",
  },
];

export const PRIVACY_CONSENT_ITEMS = {
  dataProcessing: {
    title: "Pemrosesan data check-in, tugas, dan jadwal",
    description:
      "Dipakai untuk menyusun rekomendasi ritme dan jadwal belajar.",
    detail:
      "Mengizinkan MindSpace memproses data check-in (jika diisi), tugas, blok ketersediaan, dan preferensi ritmemu untuk menyusun draft jadwal dan ringkasan insight pribadi. Daily check-in bersifat sukarela; jika dilewati, fitur tugas dan timer tetap berjalan.",
  },
  notifications: {
    title: "Pengingat notifikasi sesi fokus dan pemulihan",
    description:
      "Mengingatkan waktu mulai blok fokus dan jeda pemulihan.",
    detail:
      "Mengatur preferensi pengingat waktu mulai blok fokus dan jeda pemulihan. Kamu dapat menyalakan atau mematikan persetujuan ini kapan saja melalui Pengaturan.",
  },
} as const;

export const PRIVACY_DELETION_POLICY = {
  title: "Penghapusan Akun & Data Permanen",
  summary:
    "MindSpace tidak menyimpan masa retensi, soft delete, atau masa tenggang pemulihan setelah penghapusan akun.",
  points: [
    "Saat kamu mengonfirmasi penghapusan akun di halaman Pengaturan, akun autentikasi dan seluruh data pribadimu di atas dihapus secara permanen saat itu juga.",
    "Penghapusan memerlukan konfirmasi dua tahap (penjelasan konsekuensi dan pengetikan alamat email akun persis) dan tidak dapat dikembalikan.",
    "Setelah penghapusan selesai, alamat email yang sama tetap dapat dipakai untuk mendaftar kembali sebagai akun baru yang kosong.",
  ],
} as const;

export function buildPrivacyShortSummary(): string {
  const groupNames = PRIVACY_DATA_GROUPS.map((group) =>
    group.label.toLowerCase(),
  ).join(", ");
  return `Data yang disimpan meliputi ${groupNames}. Semua data dibatasi aksesnya hanya untuk akunmu (RLS) dan dihapus permanen tanpa masa retensi jika kamu menghapus akun.`;
}

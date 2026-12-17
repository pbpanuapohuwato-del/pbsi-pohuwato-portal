'use client'

import { Suspense, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import ThemeToggle from '@/components/ThemeToggle'

type AppKey = 'portal' | 'planner'

type GuideStep = {
  title: string
  detail: string
  tip?: string
}

type RoleGuide = {
  id: string
  label: string
  icon: string
  summary: string
  ctaLabel?: string
  ctaHref?: string
  ctaExternal?: boolean
  steps: GuideStep[]
}

const PORTAL_GUIDES: RoleGuide[] = [
  {
    id: 'publik',
    label: 'Masyarakat & Penonton',
    icon: '🌐',
    summary:
      'Akses informasi resmi Pengkab PBSI Pohuwato, daftar PB & atlet, berita, peringkat, dan verifikasi e-KTA tanpa perlu login.',
    ctaLabel: 'Buka Beranda Portal',
    ctaHref: '/',
    steps: [
      {
        title: 'Lihat Profil, Visi-Misi & Pengurus Pengkab',
        detail:
          'Buka beranda Portal PBSI Pohuwato untuk melihat profil organisasi, visi-misi, serta susunan Pengurus Pengkab PBSI Pohuwato yang dapat difilter per bidang.',
      },
      {
        title: 'Jelajahi Direktori PB & Atlet se-Pohuwato',
        detail:
          'Masuk ke bagian PB Anggota, cari nama PB atau kecamatan, lalu klik kartu PB untuk melihat struktur pengurus PB dan daftar atlet resminya.',
      },
      {
        title: 'Baca & Bagikan Berita / Pengumuman Resmi',
        detail:
          'Klik kartu berita atau pengumuman untuk membuka halaman artikel penuh, lalu gunakan tombol bagikan ke WhatsApp, Instagram, Facebook, Telegram, X, atau Salin Link.',
      },
      {
        title: 'Pantau Peringkat Atlet & Klasemen PB',
        detail:
          'Buka menu Peringkat (/peringkat) untuk melihat klasemen poin atlet (Putra/Putri) serta klasemen PB terbaik yang otomatis dihitung dari hasil turnamen.',
      },
      {
        title: 'Verifikasi Keaslian e-KTA Atlet (Scan QR)',
        detail:
          'Scan QR Code pada Kartu Anggota Digital (e-KTA) atlet atau Surat Keputusan Mutasi PB memakai kamera HP untuk mengecek keaslian status anggota secara langsung.',
      },
    ],
  },
  {
    id: 'atlet',
    label: 'Atlet',
    icon: '🏸',
    summary:
      'Daftar akun mandiri, sinkronkan data menggunakan ID PBSI & NIK, lengkapi berkas, unduh e-KTA Digital ber-QR Code, ajukan Mutasi PB, dan bergabung di Ruang Ngobrol.',
    ctaLabel: 'Daftar / Masuk Akun Atlet',
    ctaHref: '/login?tab=register_athlete',
    steps: [
      {
        title: 'Daftar Akun Atlet & Konfirmasi Email',
        detail:
          'Klik Masuk / Daftar → pilih tab Daftar Atlet → isi Nama Lengkap, No. WhatsApp, Email aktif, dan Password. Buka kotak masuk / folder Spam email Anda untuk konfirmasi, lalu login.',
      },
      {
        title: 'Sinkronisasi Data Wajib via ID PBSI & NIK',
        detail:
          'Setelah login, buka menu Data & Sinkronisasi Atlet → masukkan ID PBSI dan NIK (16 digit) → klik Cek Data Saya.',
        tip: 'Jika data Anda sudah pernah diinput Admin PB, klik "Sinkronkan & Tarik Data ke Akun Saya" agar akun langsung aktif dan otomatis terhubung ke PB tersebut.',
      },
      {
        title: 'Ajukan Menjadi Anggota PB Resmi (Jika Belum Terdata)',
        detail:
          'Jika data belum ditemukan di database, formulir pendaftaran anggota PB otomatis muncul. Pilih PB tujuan, lengkapi biodata + unggah 5 berkas (foto wajah, KTP, domisili, SK, dokumen lain — otomatis dikompres sistem), lalu kirim.',
        tip: 'Permohonan akan diverifikasi Admin PB terlebih dahulu, kemudian divalidasi oleh Admin Pengkab PBSI Pohuwato.',
      },
      {
        title: 'Perbarui Data Pribadi & Unduh e-KTA Digital (PDF)',
        detail:
          'Setelah akun terhubung ke PB, Anda dapat memperbarui biodata & berkas kapan saja (langsung tersinkron ke Badminton Planner). Klik "Unduh e-KTA (PDF)" pada kartu e-KTA Anda untuk menyimpan kartu resmi ber-QR Code.',
      },
      {
        title: 'Ajukan Mutasi PB (Pindah Klub) & Unduh SK Mutasi',
        detail:
          'Buka menu Permohonan Mutasi PB → pilih PB Tujuan, isi alasan mutasi, unggah dokumen pendukung (opsional), lalu kirim. Ikuti 3 tahap: 1. Persetujuan PB Tujuan → 2. Persetujuan PB Asal → 3. Validasi Akhir Pengkab PBSI.',
        tip: 'Setelah disahkan Pengkab, PB Anda otomatis berpindah ke PB baru dan tombol "Unduh SK Mutasi (PDF)" langsung aktif.',
      },
      {
        title: 'Silaturahmi di Ruang Ngobrol Komunitas',
        detail:
          'Buka menu Ruang Ngobrol untuk berbincang secara real-time di Grup Utama PBSI Pohuwato dan Grup Internal PB Anda.',
      },
    ],
  },
  {
    id: 'club_admin',
    label: 'Admin PB / Klub',
    icon: '🏢',
    summary:
      'Kelola profil & struktur pengurus PB, pantau atlet klub, verifikasi calon anggota baru, proses persetujuan Mutasi PB, dan koordinasi di Ruang Ngobrol.',
    ctaLabel: 'Daftar / Masuk Akun PB',
    ctaHref: '/login?tab=register_pb',
    steps: [
      {
        title: 'Daftar Akun PB & Konfirmasi ke WhatsApp Pengkab',
        detail:
          'Klik Masuk / Daftar → tab Daftar PB → isi Nama PB, ID PBSI PB (jika ada), Nama Official/PJ, No. WA, Email, dan Password. Setelah mendaftar, klik tombol kirim konfirmasi WA otomatis ke Admin Pengkab agar segera diaktifkan.',
      },
      {
        title: 'Lengkapi Profil & Struktur Pengurus PB',
        detail:
          'Masuk ke menu Kelola PB & Anggota → tab Profil & Struktur Pengurus PB → unggah Logo PB (kompres otomatis), isi Ketua, Sekretaris, Bendahara, Pelatih Kepala, Official, No. SK, kecamatan, dan tambah pengurus/asisten pelatih tambahan.',
      },
      {
        title: 'Verifikasi Calon Atlet Baru yang Mengajukan Masuk',
        detail:
          'Buka tab Verifikasi Calon Anggota → periksa biodata & berkas pendaftar → klik Setujui & Teruskan ke Pengkab, atau Tolak disertai catatan alasan.',
      },
      {
        title: 'Proses Persetujuan Mutasi PB (Masuk & Keluar)',
        detail:
          'Buka menu Persetujuan Mutasi PB. Sebagai PB Tujuan (Tahap 1), setujui/tolak atlet yang melamar masuk. Sebagai PB Asal (Tahap 2), berikan persetujuan pelepasan setelah PB tujuan menyetujui. Unduh SK Mutasi (PDF) setelah disahkan Pengkab.',
      },
      {
        title: 'Koordinasi via Ruang Ngobrol',
        detail:
          'Gunakan grup Koordinasi Pengkab & Admin PB untuk komunikasi resmi antar pengurus, serta Grup Internal PB untuk koordinasi latihan dengan atlet klub Anda.',
      },
    ],
  },
  {
    id: 'pengkab',
    label: 'Admin Pengkab (Super Admin)',
    icon: '🏛️',
    summary:
      'Kendali penuh atas Website Resmi Pengkab PBSI Pohuwato, struktur pengurus, berita & pengumuman, validasi akhir keanggotaan atlet, mutasi PB, dan aktivasi PB.',
    ctaLabel: 'Buka Manajemen Pengkab',
    ctaHref: '/portal/pengkab',
    steps: [
      {
        title: 'Atur Identitas, Logo, Visi-Misi & Tautan Turnamen',
        detail:
          'Buka menu Manajemen Pengkab → tab Profil & Visi Misi → unggah Logo resmi PBSI (otomatis menjadi icon tab browser), isi periode masa bakti, alamat sekretariat, WA, media sosial, dan URL Aplikasi Badminton Planner.',
      },
      {
        title: 'Kelola Struktur Pengurus Pengkab PBSI',
        detail:
          'Buka tab Pengurus Pengkab → tambah/edit pengurus lengkap dengan nama, jabatan, bidang, urutan tampil, dan foto profil (otomatis dikompres).',
      },
      {
        title: 'Terbitkan & Bagikan Berita / Pengumuman Resmi',
        detail:
          'Buka tab Pengumuman → buat berita, pengumuman, agenda, atau regulasi → centang Sematkan jika ingin selalu di atas. Begitu terbit, langsung klik tombol share WhatsApp / Instagram / Facebook untuk menyebarkannya.',
      },
      {
        title: 'Validasi Akhir Keanggotaan Atlet Baru',
        detail:
          'Buka tab Validasi Atlet Baru → periksa permohonan yang sudah disetujui Admin PB → klik Validasi & Sahkan Anggota PB. Data atlet otomatis terbuat di master database dan terhubung ke PB tujuan.',
      },
      {
        title: 'Validasi Akhir Mutasi PB',
        detail:
          'Buka menu Validasi Mutasi PB → periksa pengajuan tahap 3 yang telah disetujui PB Tujuan dan PB Asal → klik Validasi & Sahkan Mutasi. Atlet otomatis pindah PB dan SK Mutasi PDF langsung dapat diunduh.',
      },
      {
        title: 'Aktivasi PB Anggota & Moderasi Ruang Ngobrol',
        detail:
          'Aktifkan atau nonaktifkan status PB di tab Status PB, dan pantau seluruh kanal obrolan di menu Ruang Ngobrol (termasuk hak hapus pesan untuk moderasi).',
      },
    ],
  },
]

function buildPlannerGuides(tournamentAppUrl: string): RoleGuide[] {
  return [
    {
      id: 'publik_turnamen',
      label: 'Publik & Penonton',
      icon: '🌐',
      summary:
        'Lihat info lengkap 5 pilar turnamen, daftar peserta sah, bagan pertandingan, jadwal harian (PDF), serta Live Score real-time.',
      ctaLabel: 'Buka Badminton Planner ↗',
      ctaHref: tournamentAppUrl,
      ctaExternal: true,
      steps: [
        {
          title: 'Pilih Turnamen & Lihat 5 Pilar Informasi',
          detail:
            'Di beranda Badminton Planner, filter turnamen (Pendaftaran Dibuka, Sedang Berlangsung, Akan Datang, Selesai) lalu klik kartu turnamen untuk melihat 5 tab info lengkap: Identitas & Maps, Kategori & Sistem, Pendaftaran & QRIS, Teknis/TM & Hadiah, serta Info Penonton/HTM.',
        },
        {
          title: 'Cek Peserta Sah, Bagan (Draw) & Jadwal Harian',
          detail:
            'Buka tab Peserta Sah untuk melihat daftar pemain/pasangan resmi per kategori. Jika panitia telah membagikan ke publik, buka tab Bagan (Draw) dan Jadwal Pertandingan per hari lengkap dengan tombol Unduh PDF.',
        },
        {
          title: 'Tonton Live Score Real-Time',
          detail:
            'Klik tombol ● Live Score di bagian atas beranda untuk memantau skor seluruh lapangan secara langsung lengkap dengan foto pemain dan nama PB.',
        },
      ],
    },
    {
      id: 'pb_turnamen',
      label: 'Admin PB (Daftar Turnamen)',
      icon: '🏢',
      summary:
        'Input & lengkapi data atlet klub, daftarkan pemain tunggal/ganda/beregu ke turnamen, serta pantau status verifikasi berkas.',
      ctaLabel: 'Masuk Badminton Planner ↗',
      ctaHref: `${tournamentAppUrl.replace(/\/$/, '')}/login`,
      ctaExternal: true,
      steps: [
        {
          title: 'Login / Daftar Akun PB (3 Klasifikasi Resmi PB)',
          detail:
            'Saat mendaftar Akun PB di Badminton Planner, tersedia 3 pilihan tegas: (1) PB Anggota Resmi PBSI Pohuwato (wajib disahkan oleh Admin Pengkab), (2) PB Lokal Pohuwato Non-Anggota / Komunitas (domisili Pohuwato, belum/tidak tergabung ke PBSI — bisa ikut kategori Open & Lokal Domisili), dan (3) PB Tamu / Luar Daerah (khusus kategori Open).',
          tip: 'Tidak ada PB yang otomatis menjadi Anggota Resmi Pengkab PBSI Pohuwato hanya karena mendaftar turnamen — pengesahan anggota resmi hanya oleh Pengkab PBSI Pohuwato.',
        },
        {
          title: 'Lengkapi Data Atlet di Menu Atlet Klub Saya',
          detail:
            'Tambahkan atau lengkapi data atlet PB (ID PBSI, NIK, biodata lengkap, dan 5 berkas persyaratan — semua gambar otomatis dikompres). Nama PB otomatis terkunci sesuai akun PB Anda.',
        },
        {
          title: 'Daftarkan Peserta ke Kategori Turnamen',
          detail:
            'Buka menu Turnamen Dibuka → pilih turnamen dan kategori (Tunggal, Ganda, atau Beregu) → pilih atlet/pasangan dari daftar klub Anda → kirim pendaftaran.',
        },
        {
          title: 'Pantau Status Verifikasi & Perbaiki Jika Dikembalikan',
          detail:
            'Cek menu Status Pendaftaran. Jika status "Dikembalikan", baca catatan verifikator, lengkapi berkas yang diminta, lalu klik Kirim Ulang Verifikasi.',
        },
      ],
    },
    {
      id: 'wasit',
      label: 'Wasit / Umpire',
      icon: '⚖️',
      summary:
        'Pimpin pertandingan langsung dari HP wasit dengan aturan resmi BWF/PBSI (3×21 maks 30), posisi lapangan sinkron, timer interval 60/120 detik, dan kirim skor real-time ke Publik & TV.',
      ctaLabel: 'Login Akun Wasit ↗',
      ctaHref: `${tournamentAppUrl.replace(/\/$/, '')}/login`,
      ctaExternal: true,
      steps: [
        {
          title: 'Buka Daftar Pertandingan Tugas Anda',
          detail:
            'Login dengan akun ber-role Wasit. Semua pertandingan yang ditugaskan panitia kepada Anda otomatis tampil di dashboard Wasit.',
        },
        {
          title: 'Atur Posisi Lapangan & Servis Awal (Toss)',
          detail:
            'Sebelum mulai, pilih posisi pemain Kiri dan Kanan agar sesuai persis dengan posisi nyata di lapangan dilihat dari kursi wasit. Tentukan pemegang servis pertama (kotak merah menandai posisi servis: poin genap di kanan, ganjil di kiri).',
        },
        {
          title: 'Hitung Poin Standar BWF/PBSI (3×21 Maksimal 30)',
          detail:
            'Tekan +1 pada sisi pemain yang meraih poin. Sistem otomatis mengatur rally point, deuce (selisih 2), batas maksimal poin 30, dan kemenangan 2 gim terbaik (best of 3).',
          tip: 'Posisi pemain di layar HP otomatis bertukar saat pindah lapangan di Gim ke-2 dan saat interval poin 11 di Gim ke-3.',
        },
        {
          title: 'Timer Interval 60 Detik, Jeda Gim 120 Detik & Shuttlecock',
          detail:
            'Saat mencapai poin 11 (interval) muncul hitung mundur 60 detik, dan antar gim muncul hitung mundur 120 detik (tombol +1 otomatis terkunci sementara agar tidak salah klik). Tombol tambah shuttlecock dilengkapi konfirmasi.',
        },
        {
          title: 'Hasil Otomatis Terekap Real-Time',
          detail:
            'Saat pertandingan selesai, skor otomatis masuk ke bagan pertandingan, memajukan pemenang ke babak berikutnya, tampil di Live Score publik & Layar TV, serta memperbarui Peringkat Atlet Pohuwato.',
        },
      ],
    },
    {
      id: 'panitia',
      label: 'Admin Turnamen (Panitia)',
      icon: '📋',
      summary:
        'Kelola turnamen, kategori, verifikasi peserta, Draw Wizard BWF, Jadwal Massal Otomatis anti-bentrok, penugasan wasit, unduh PDF, dan kode Layar TV per lapangan.',
      ctaLabel: 'Dashboard Panitia ↗',
      ctaHref: `${tournamentAppUrl.replace(/\/$/, '')}/login`,
      ctaExternal: true,
      steps: [
        {
          title: 'Buat Turnamen & Isi 5 Pilar Publikasi',
          detail:
            'Di menu Kelola Turnamen, lengkapi seluruh 5 tab informasi (termasuk Google Maps, unggah Poster & QRIS pembayaran), lalu ubah status ke "Pendaftaran Dibuka" saat siap menerima pendaftar.',
        },
        {
          title: 'Atur Kategori, Format & Cakupan Peserta (Open / Lokal / Anggota PBSI)',
          detail:
            'Di menu Kelola Kategori, tambahkan nomor Tunggal, Ganda, atau Beregu, pilih format (Sistem Gugur / Fase Grup), serta tentukan cakupan peserta: Terbuka (Open — semua PB), Lokal Domisili Pohuwato (PB Anggota PBSI + PB Lokal Non-Anggota), atau Khusus Anggota Resmi PBSI Pohuwato.',
        },
        {
          title: 'Verifikasi Akun PB & Peserta (atau Input Langsung)',
          detail:
            'Di menu Pendaftaran & Verifikasi, setujui akun PB baru, periksa berkas peserta lewat tombol Cek Berkas (Verifikasi Sah / Kembalikan dengan catatan / Tolak), atau gunakan Input Peserta Langsung tanpa tahap verifikasi.',
        },
        {
          title: 'Jalankan Draw Wizard BWF & Unduh Bagan PDF',
          detail:
            'Di menu Bagan, Jadwal & Skor, klik ⚡ Draw Wizard untuk mengatur ukuran bagan, seeding unggulan, dan pemisahan klub secara otomatis. Setelah jadi, unduh Bagan PDF format standar BTP.',
        },
        {
          title: 'Buat Jadwal Massal Otomatis Anti-Bentrok & Tugaskan Wasit',
          detail:
            'Klik 🗓️ Jadwal Massal Otomatis (atur jam mulai–selesai, durasi mis. 35 menit, dan jumlah lapangan). Sistem otomatis mencegah bentrok lapangan dan menjaga jeda istirahat minimal 30 menit bagi atlet lintas kategori. Tetapkan wasit di tiap laga dan unduh Jadwal Harian PDF.',
        },
        {
          title: 'Share Publik Bagan/Jadwal & Atur Kode Layar TV (/tv)',
          detail:
            'Aktifkan sakelar Share Publik untuk Bagan dan Jadwal agar bisa dilihat penonton. Klik 📺 Kode Layar TV untuk membuat kode khusus tiap lapangan (Lapangan 1, 2, 3, dst.), lalu buka halaman /tv pada TV samping lapangan.',
        },
      ],
    },
    {
      id: 'super_admin',
      label: 'Super Admin',
      icon: '🛡️',
      summary:
        'Seluruh kewenangan panitia ditambah penetapan panitia per turnamen, Import Excel atlet, Manajemen Master PB & Atlet, Kelola Pengguna/Role, dan Pengaturan Branding Aplikasi.',
      ctaLabel: 'Dashboard Super Admin ↗',
      ctaHref: `${tournamentAppUrl.replace(/\/$/, '')}/login`,
      ctaExternal: true,
      steps: [
        {
          title: 'Tetapkan Panitia Khusus per Turnamen',
          detail:
            'Di menu Kelola Turnamen, atur akun Admin Turnamen mana yang bertugas di masing-masing turnamen agar panitia satu turnamen tidak bisa mengubah turnamen lainnya.',
        },
        {
          title: 'Import Data Atlet / Pasangan dari Excel',
          detail:
            'Khusus Super Admin tersedia tombol Import Excel di menu Pendaftaran & Verifikasi untuk memasukkan banyak peserta sekaligus.',
        },
        {
          title: 'Kelola Master PB & Gabungkan PB Duplikat',
          detail:
            'Di menu Manajemen PB, edit struktur PB, tautkan akun Admin PB, atau gunakan fitur Gabungkan PB Duplikat (misal "PB Panua" dan "PB. PANUA") tanpa menghilangkan data atlet.',
        },
        {
          title: 'Kelola Master Atlet & Pindah PB Massal',
          detail:
            'Di menu Manajemen Atlet, cari/filter atlet yang belum lengkap ID PBSI/NIK atau berkas, edit biodata/dokumen, atau centang beberapa atlet untuk pindah PB secara massal.',
        },
        {
          title: 'Kelola Pengguna, Role & Pengaturan Aplikasi',
          detail:
            'Di Kelola Pengguna & Role, atur peran akun atau reset password manual jika pengguna lupa akses. Di Pengaturan Aplikasi, ubah Judul Aplikasi, unggah Logo PBSI (otomatis jadi icon tab), No. WA panitia, dan URL Portal Pengkab.',
        },
      ],
    },
  ]
}

const FAQS = [
  {
    q: 'Bagaimana dengan PB Lokal Pohuwato Non-Anggota atau PB Luar Daerah yang ikut turnamen?',
    a: 'Keduanya tetap bisa membuat Akun PB di Badminton Planner sesuai status masing-masing ("PB Lokal Pohuwato Non-Anggota" atau "PB Tamu / Luar Daerah"). Mereka TIDAK otomatis menjadi Anggota Resmi Pengkab PBSI Pohuwato dan tidak tampil di Direktori PB Resmi Pengkab. PB Lokal Non-Anggota dapat mengikuti kategori Open & Lokal Domisili, sedangkan PB Tamu Luar Daerah khusus kategori Open.',
  },
  {
    q: 'Apakah saya harus membuat 2 akun berbeda untuk Portal PBSI dan Badminton Planner?',
    a: 'Tidak perlu! Kedua aplikasi memakai 1 database dan 1 akun login yang sama. Akun yang dibuat di Portal Pengkab PBSI otomatis bisa langsung dipakai masuk ke Badminton Planner, begitu juga sebaliknya.',
  },
  {
    q: 'Kenapa akun saya tiba-tiba logout sendiri?',
    a: 'Demi keamanan data atlet dan panitia, sistem secara otomatis mengakhiri sesi login jika tidak ada aktivitas selama 30 menit (termasuk saat layar HP/laptop mati atau sleep). Cukup login kembali untuk melanjutkan.',
  },
  {
    q: 'Bagaimana jika saya lupa password akun?',
    a: 'Klik "Lupa password?" di halaman Login untuk menerima tautan reset password ke email Anda. Jika tetap terkendala, hubungi Admin Pengkab PBSI Pohuwato untuk reset password secara manual.',
  },
  {
    q: 'Apakah foto atau dokumen yang besar perlu saya perkecil dulu sebelum diunggah?',
    a: 'Tidak perlu. Seluruh fitur unggah foto wajah, logo PB, foto pengurus, poster, dan berkas persyaratan (KTP/SK/Domisili) sudah dilengkapi kompresi dan crop otomatis oleh sistem.',
  },
]

function GuideInner({
  orgName,
  shortName,
  tournamentAppUrl,
  adminWhatsapp,
}: {
  orgName: string
  shortName: string
  tournamentAppUrl: string
  adminWhatsapp: string | null
}) {
  const searchParams = useSearchParams()
  const initialApp: AppKey = searchParams.get('app') === 'planner' ? 'planner' : 'portal'

  const plannerGuides = useMemo(
    () => buildPlannerGuides(tournamentAppUrl),
    [tournamentAppUrl]
  )

  const [activeApp, setActiveApp] = useState<AppKey>(initialApp)
  const [selectedRoleId, setSelectedRoleId] = useState<string>(() => {
    const roleParam = searchParams.get('role')
    if (roleParam) return roleParam
    return initialApp === 'planner' ? 'publik_turnamen' : 'publik'
  })
  const [search, setSearch] = useState('')
  const [copyFeedback, setCopyFeedback] = useState('')

  const guidesForApp = activeApp === 'portal' ? PORTAL_GUIDES : plannerGuides

  const activeGuide = useMemo(() => {
    return guidesForApp.find((g) => g.id === selectedRoleId) ?? guidesForApp[0]
  }, [guidesForApp, selectedRoleId])

  const switchApp = (next: AppKey) => {
    setActiveApp(next)
    setSelectedRoleId(next === 'portal' ? PORTAL_GUIDES[0].id : plannerGuides[0].id)
    setSearch('')
  }

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return null
    const all: { appLabel: string; appKey: AppKey; role: RoleGuide; step: GuideStep }[] = []
    for (const r of PORTAL_GUIDES) {
      for (const s of r.steps) {
        if (
          s.title.toLowerCase().includes(q) ||
          s.detail.toLowerCase().includes(q) ||
          (s.tip ?? '').toLowerCase().includes(q) ||
          r.label.toLowerCase().includes(q)
        ) {
          all.push({ appLabel: 'Portal Pengkab PBSI', appKey: 'portal', role: r, step: s })
        }
      }
    }
    for (const r of plannerGuides) {
      for (const s of r.steps) {
        if (
          s.title.toLowerCase().includes(q) ||
          s.detail.toLowerCase().includes(q) ||
          (s.tip ?? '').toLowerCase().includes(q) ||
          r.label.toLowerCase().includes(q)
        ) {
          all.push({ appLabel: 'Badminton Planner', appKey: 'planner', role: r, step: s })
        }
      }
    }
    return all
  }, [search, plannerGuides])

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '/panduan'
    return `${window.location.origin}/panduan?app=${activeApp}&role=${activeGuide.id}`
  }

  const handleShareWhatsApp = () => {
    const url = getShareUrl()
    const appTitle =
      activeApp === 'portal' ? 'Website & Portal Pengkab PBSI Pohuwato' : 'Badminton Planner PBSI Pohuwato'
    const text = encodeURIComponent(
      `📖 Panduan Resmi ${appTitle} (${activeGuide.label})\n\nPelajari langkah lengkap penggunaannya di sini:\n${url}`
    )
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
  }

  const handleCopyLink = async () => {
    const url = getShareUrl()
    try {
      await navigator.clipboard.writeText(url)
      setCopyFeedback('✓ Tautan panduan disalin!')
      setTimeout(() => setCopyFeedback(''), 2500)
    } catch {
      setCopyFeedback(url)
    }
  }

  const normalizedWa = (adminWhatsapp ?? '').replace(/\D/g, '')
  const waHelpHref = normalizedWa
    ? `https://wa.me/${normalizedWa.startsWith('0') ? `62${normalizedWa.slice(1)}` : normalizedWa}?text=${encodeURIComponent(
        `Halo Admin ${shortName}, saya butuh bantuan terkait penggunaan aplikasi PBSI Pohuwato.`
      )}`
    : null

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="text-xs sm:text-sm font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
          >
            ← Kembali ke {shortName}
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/portal"
              className="rounded-lg bg-[#0f2557] text-white px-3 py-1.5 text-xs font-semibold"
            >
              Portal Anggota
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0f2557] via-[#15316e] to-[#7f1d1d] text-white p-6 sm:p-8 shadow-lg space-y-4">
          <span className="inline-block rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 px-3 py-0.5 text-[11px] font-bold">
            📖 PUSAT BANTUAN &amp; PANDUAN RESMI • {orgName.toUpperCase()}
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
            Panduan Penggunaan Ekosistem Digital PBSI Pohuwato
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 max-w-3xl leading-relaxed">
            Dua aplikasi saling terintegrasi menggunakan <strong>1 akun login yang sama</strong>{' '}
            dan <strong>1 database terpusat</strong>. Pilih aplikasi dan peran Anda di bawah ini
            untuk melihat petunjuk langkah demi langkah.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-4 py-2 text-xs font-bold transition"
            >
              💬 Bagikan Panduan ke WA
            </button>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white px-4 py-2 text-xs font-bold transition"
            >
              🔗 Salin Link Panduan Ini
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white px-4 py-2 text-xs font-bold transition"
            >
              🖨️ Cetak / Simpan PDF
            </button>
            {copyFeedback && (
              <span className="text-xs font-bold text-amber-300">{copyFeedback}</span>
            )}
          </div>
        </section>

        {/* Kotak Pencarian Cepat */}
        <div className="print:hidden">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Cari panduan cepat (mis. e-KTA, mutasi, wasit, draw, layar TV, ID PBSI, verifikasi)..."
            className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-4 py-3 text-sm text-slate-900 dark:text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
          />
        </div>

        {/* HASIL PENCARIAN (jika kolom pencarian terisi) */}
        {searchResults ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">
                Hasil Pencarian ({searchResults.length})
              </h2>
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-xs font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
              >
                Reset Pencarian
              </button>
            </div>
            {searchResults.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                Tidak ditemukan panduan yang cocok dengan kata kunci &ldquo;{search}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {searchResults.map((item, idx) => (
                  <div
                    key={`${item.appKey}-${item.role.id}-${idx}`}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="rounded-full bg-[#0f2557] text-white px-2.5 py-0.5">
                        {item.appLabel}
                      </span>
                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-slate-700 dark:text-slate-300">
                        {item.role.icon} {item.role.label}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {item.step.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.step.detail}
                    </p>
                    {item.step.tip && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-lg px-3 py-1.5">
                        💡 {item.step.tip}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* PILIH APLIKASI (2 KARTU BESAR) */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4 print:hidden">
              <button
                type="button"
                onClick={() => switchApp('portal')}
                className={`text-left rounded-2xl p-5 border-2 transition shadow-sm ${
                  activeApp === 'portal'
                    ? 'border-[#0f2557] bg-[#0f2557] text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0f2557]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        activeApp === 'portal'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-blue-100 dark:bg-blue-500/20 text-[#0f2557] dark:text-blue-300'
                      }`}
                    >
                      Aplikasi 1
                    </span>
                    <h2 className="text-base sm:text-lg font-extrabold mt-2">
                      🏛️ Website &amp; Portal Pengkab PBSI Pohuwato
                    </h2>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        activeApp === 'portal'
                          ? 'text-blue-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Profil Pengkab, Struktur Pengurus, Direktori PB &amp; Atlet, Berita,
                      Peringkat, e-KTA Digital, Mutasi PB, dan Ruang Ngobrol.
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => switchApp('planner')}
                className={`text-left rounded-2xl p-5 border-2 transition shadow-sm ${
                  activeApp === 'planner'
                    ? 'border-red-700 bg-red-700 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-red-600'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        activeApp === 'planner'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300'
                      }`}
                    >
                      Aplikasi 2
                    </span>
                    <h2 className="text-base sm:text-lg font-extrabold mt-2">
                      🏆 Badminton Planner — Manajemen Turnamen
                    </h2>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        activeApp === 'planner'
                          ? 'text-red-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Publikasi Turnamen 5 Pilar, Pendaftaran &amp; Verifikasi, Draw Wizard BWF,
                      Jadwal Anti-Bentrok, Skor Wasit BWF, Live Score, &amp; Layar TV.
                    </p>
                  </div>
                </div>
              </button>
            </section>

            {/* PILIH PERAN PENGGUNA */}
            <section className="space-y-4">
              <div className="flex flex-wrap gap-2 print:hidden">
                {guidesForApp.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedRoleId(g.id)}
                    className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      activeGuide.id === g.id
                        ? 'bg-[#0f2557] text-white shadow'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#0f2557]'
                    }`}
                  >
                    {g.icon} {g.label}
                  </button>
                ))}
              </div>

              {/* KARTU PANDUAN PERAN AKTIF */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                      {activeApp === 'portal'
                        ? 'Portal Pengkab PBSI Pohuwato'
                        : 'Badminton Planner PBSI Pohuwato'}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      {activeGuide.icon} Panduan untuk {activeGuide.label}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                      {activeGuide.summary}
                    </p>
                  </div>

                  {activeGuide.ctaHref &&
                    (activeGuide.ctaExternal ? (
                      <a
                        href={activeGuide.ctaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-4 py-2.5 text-xs font-bold text-center shrink-0 transition print:hidden"
                      >
                        {activeGuide.ctaLabel}
                      </a>
                    ) : (
                      <Link
                        href={activeGuide.ctaHref}
                        className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-4 py-2.5 text-xs font-bold text-center shrink-0 transition print:hidden"
                      >
                        {activeGuide.ctaLabel}
                      </Link>
                    ))}
                </div>

                {/* Langkah-langkah */}
                <ol className="space-y-4">
                  {activeGuide.steps.map((step, index) => (
                    <li
                      key={step.title}
                      className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex items-start gap-4"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#0f2557] text-white font-extrabold text-sm flex items-center justify-center shrink-0 mt-0.5">
                        {index + 1}
                      </div>
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                          {step.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {step.detail}
                        </p>
                        {step.tip && (
                          <div className="mt-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200">
                            <strong>💡 Tips:</strong> {step.tip}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          </>
        )}

        {/* FAQ SINGKAT */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4 shadow-sm">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            ❓ Pertanyaan yang Sering Diajukan (FAQ)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5"
              >
                <h3 className="text-xs sm:text-sm font-extrabold text-[#0f2557] dark:text-blue-400">
                  {item.q}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>

          {waHelpHref && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Masih butuh bantuan teknis atau verifikasi akun? Hubungi sekretariat resmi kami.
              </p>
              <a
                href={waHelpHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-4 py-2 text-xs font-bold transition"
              >
                📱 Hubungi Admin via WhatsApp
              </a>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default function GuidePageClient(props: {
  orgName: string
  shortName: string
  tournamentAppUrl: string
  adminWhatsapp: string | null
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950" />}>
      <GuideInner {...props} />
    </Suspense>
  )
}

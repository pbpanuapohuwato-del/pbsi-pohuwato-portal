# Website Resmi & Portal Pengkab PBSI Pohuwato

Aplikasi web resmi **Pengurus Kabupaten PBSI Pohuwato** yang terintegrasi satu database Supabase bersama aplikasi **Badminton Planner — PBSI Pohuwato**.

## Fitur Utama
- **Website Resmi Publik**: Profil, Visi & Misi, Struktur Pengurus Pengkab, Berita & Pengumuman Resmi, Direktori PB & Atlet se-Pohuwato, dan Integrasi Jadwal/Info Turnamen.
- **Akun Atlet Mandiri**: Pendaftaran akun atlet, sinkronisasi otomatis via **ID PBSI & NIK** (tarik data yang pernah diinput PB), pengajuan menjadi anggota PB resmi (Verifikasi Admin PB → Validasi Pengkab), dan pembaruan biodata/berkas.
- **Layanan Mutasi PB Berjenjang**: Permohonan Atlet → Persetujuan PB Tujuan → Persetujuan PB Asal → Validasi Akhir Pengkab PBSI Pohuwato (otomatis memindahkan atlet ke PB baru).
- **Portal Admin PB & Admin Pengkab**: Kelola struktur pengurus PB/Pengkab, pengumuman, verifikasi keanggotaan, dan persetujuan mutasi.
- **Ruang Ngobrol Komunitas (Realtime)**: Grup obrolan ala WhatsApp (Grup Utama PBSI Pohuwato, Koordinasi Pengkab & Admin PB, dan Grup Internal masing-masing PB).

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```
Aplikasi berjalan di `http://localhost:3001` (tidak bentrok dengan Badminton Planner di port `3000`).

## Environment Variables (Vercel & Lokal)
Salin variabel berikut ke `.env.local` dan pengaturan Environment Variables di Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

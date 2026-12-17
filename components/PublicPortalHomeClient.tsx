'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import type { Tables } from '@/utils/database.types'
import ThemeToggle from '@/components/ThemeToggle'
import ShareNewsButtons from '@/components/ShareNewsButtons'
import RichNewsContent, { stripRichNewsFormatting } from '@/components/RichNewsContent'
import { trackNewsEvent } from '@/utils/newsAnalytics'

type Props = {
  isLoggedIn: boolean
  userName: string | null
  settings: Tables<'pengkab_settings'> | null
  fallbackLogo: string | null
  fallbackWhatsapp: string | null
  officials: Tables<'pengkab_officials'>[]
  announcements: Tables<'pengkab_announcements'>[]
  clubs: Tables<'clubs'>[]
  athletesLite: {
    id: string | null
    club_id: string | null
    club_name: string | null
    gender: string | null
  }[]
  tournaments: {
    id: string
    title: string
    start_date: string
    end_date: string
    location: string | null
    status: string | null
  }[]
}

const ANNOUNCEMENT_BADGE: Record<string, string> = {
  pengumuman: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
  berita: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  agenda: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  regulasi: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
}

const TOURNAMENT_STATUS_LABEL: Record<string, { label: string; style: string }> = {
  draft: {
    label: 'Akan Datang',
    style: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  },
  registration: {
    label: 'Pendaftaran Dibuka',
    style: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  ongoing: {
    label: 'Sedang Berlangsung',
    style: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  completed: {
    label: 'Selesai',
    style: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
  },
}

function formatDateId(value: string) {
  try {
    return new Date(value).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return value
  }
}

export default function PublicPortalHomeClient({
  isLoggedIn,
  userName,
  settings,
  fallbackLogo,
  fallbackWhatsapp,
  officials,
  announcements,
  clubs,
  athletesLite,
  tournaments,
}: Props) {
  const [clubSearch, setClubSearch] = useState('')
  const [divisionFilter, setDivisionFilter] = useState('all')
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Tables<'pengkab_announcements'> | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (!selectedAnnouncement) return
    const id = selectedAnnouncement.id
    void trackNewsEvent(id, 'open', 'modal')
    const timer = setTimeout(() => {
      void trackNewsEvent(id, 'read', 'modal')
    }, 8000)
    return () => clearTimeout(timer)
  }, [selectedAnnouncement])

  const orgName = settings?.org_name || 'Pengurus Kabupaten PBSI Pohuwato'
  const shortName = settings?.short_name || 'Pengkab PBSI Pohuwato'
  const tagline =
    settings?.tagline || 'Bersama Membangun Prestasi Bulutangkis Kabupaten Pohuwato'
  const logoUrl = settings?.logo_url || fallbackLogo
  const period = settings?.period || 'Masa Bakti 2024 – 2028'
  const tournamentAppUrl =
    settings?.tournament_app_url || 'https://turnamen-pbsipohuwato.vercel.app'
  const whatsapp = settings?.whatsapp || fallbackWhatsapp

  const athleteCountByClub = useMemo(() => {
    const map = new Map<string, number>()
    for (const a of athletesLite) {
      if (a.club_id) {
        map.set(a.club_id, (map.get(a.club_id) ?? 0) + 1)
      }
    }
    return map
  }, [athletesLite])

  const divisions = useMemo(() => {
    const set = new Set<string>()
    for (const o of officials) {
      if (o.division) set.add(o.division)
    }
    return Array.from(set)
  }, [officials])

  const filteredOfficials = useMemo(() => {
    if (divisionFilter === 'all') return officials
    return officials.filter((o) => o.division === divisionFilter)
  }, [officials, divisionFilter])

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase()
    if (!q) return clubs
    return clubs.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.district ?? '').toLowerCase().includes(q) ||
        (c.chairperson_name ?? '').toLowerCase().includes(q) ||
        (c.pbsi_id ?? '').toLowerCase().includes(q)
    )
  }, [clubs, clubSearch])

  const missionItems = (settings?.mission ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={shortName}
                className="w-10 h-10 rounded-xl object-cover bg-white border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#0f2557] text-white font-extrabold flex items-center justify-center text-sm shrink-0">
                PBSI
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-[#0f2557] dark:text-white truncate">
                {shortName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{period}</p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#profil" className="hover:text-[#0f2557] dark:hover:text-white transition">
              Profil
            </a>
            <a href="#pengurus" className="hover:text-[#0f2557] dark:hover:text-white transition">
              Pengurus Pengkab
            </a>
            <a href="#pb-anggota" className="hover:text-[#0f2557] dark:hover:text-white transition">
              PB Anggota
            </a>
            <a href="#berita" className="hover:text-[#0f2557] dark:hover:text-white transition">
              Pengumuman
            </a>
            <Link href="/peringkat" className="hover:text-[#0f2557] dark:hover:text-white transition">
              Peringkat
            </Link>
            <Link href="/panduan" className="hover:text-[#0f2557] dark:hover:text-white transition">
              Panduan
            </Link>
            <a href="#turnamen" className="hover:text-[#0f2557] dark:hover:text-white transition">
              Turnamen
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle compact />
            <Link
              href={isLoggedIn ? '/portal' : '/login'}
              className="rounded-lg bg-[#0f2557] hover:bg-blue-900 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold transition shadow-sm"
            >
              {isLoggedIn ? `Portal (${userName?.split(' ')[0] || 'Saya'})` : 'Masuk / Daftar'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden rounded-lg border border-slate-300 dark:border-slate-700 p-2 text-slate-700 dark:text-slate-200"
              aria-label="Menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 flex flex-col gap-2 text-sm font-medium">
            {[
              { href: '#profil', label: 'Profil & Visi Misi' },
              { href: '#pengurus', label: 'Struktur Pengurus Pengkab' },
              { href: '#pb-anggota', label: 'Direktori PB Anggota' },
              { href: '#berita', label: 'Berita & Pengumuman' },
              { href: '#turnamen', label: 'Integrasi Turnamen' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-slate-700 dark:text-slate-200 hover:text-[#0f2557]"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/peringkat"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-[#0f2557] dark:text-blue-400 font-bold"
            >
              🏅 Peringkat Atlet &amp; PB Pohuwato
            </Link>
            <Link
              href="/panduan"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-[#0f2557] dark:text-blue-400 font-bold"
            >
              📖 Pusat Panduan Penggunaan
            </Link>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0f2557] via-[#132f6e] to-[#7f1d1d] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 relative z-10">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3.5 py-1 text-xs font-semibold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>WEBSITE RESMI • {period}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {orgName}
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed">{tagline}</p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={isLoggedIn ? '/portal' : '/login?tab=register_athlete'}
                className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 py-3 text-sm font-bold transition shadow-lg"
              >
                {isLoggedIn ? 'Buka Portal Anggota →' : 'Daftar / Sinkronkan Akun Atlet'}
              </Link>
              <a
                href="#pb-anggota"
                className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white px-5 py-3 text-sm font-semibold transition"
              >
                Lihat PB se-Pohuwato
              </a>
              <Link
                href="/peringkat"
                className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white px-5 py-3 text-sm font-semibold transition"
              >
                🏅 Peringkat Atlet
              </Link>
              <a
                href={tournamentAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-red-600 hover:bg-red-500 text-white px-5 py-3 text-sm font-semibold transition shadow"
              >
                Aplikasi Turnamen ↗
              </a>
            </div>
          </div>

          {/* Live Stats Bar */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <p className="text-3xl font-extrabold">{clubs.length}</p>
              <p className="text-xs text-blue-100 mt-1 font-medium">PB Anggota Resmi</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <p className="text-3xl font-extrabold">{athletesLite.length}</p>
              <p className="text-xs text-blue-100 mt-1 font-medium">Atlet Terdata</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <p className="text-3xl font-extrabold">{officials.length}</p>
              <p className="text-xs text-blue-100 mt-1 font-medium">Pengurus Pengkab</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <p className="text-3xl font-extrabold">{tournaments.length}</p>
              <p className="text-xs text-blue-100 mt-1 font-medium">Turnamen Terintegrasi</p>
            </div>
          </div>
        </div>
      </section>

      {/* Layanan Portal Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-20 w-full">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {[
            {
              icon: '🪪',
              title: 'Sinkronisasi Atlet',
              desc: 'Atlet daftar akun, cek ID PBSI & NIK, otomatis terhubung ke PB.',
              href: '/portal/atlet',
            },
            {
              icon: '🔄',
              title: 'Layanan Mutasi PB',
              desc: 'Alur resmi: PB Tujuan → PB Asal → Validasi Pengkab PBSI.',
              href: '/portal/mutasi',
            },
            {
              icon: '🏢',
              title: 'Portal Admin PB',
              desc: 'Kelola struktur pengurus PB, data atlet, dan verifikasi anggota baru.',
              href: '/portal/pb',
            },
            {
              icon: '💬',
              title: 'Ruang Ngobrol PBSI',
              desc: 'Grup silaturahmi realtime antar pengurus, PB, dan atlet Pohuwato.',
              href: '/portal/chat',
            },
          ].map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm hover:border-[#0f2557] dark:hover:border-blue-500 transition group"
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{card.icon}</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#0f2557] dark:group-hover:text-blue-400">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Profil, Visi & Misi */}
      <section id="profil" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              Tentang Organisasi
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Profil {shortName}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {settings?.about ||
                'Pengurus Kabupaten PBSI Pohuwato adalah wadah resmi pembinaan, pendataan PB dan atlet, serta penyelenggaraan kejuaraan bulutangkis di Kabupaten Pohuwato.'}
            </p>
            {settings?.address && (
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
                📍 Sekretariat: {settings.address}
              </p>
            )}
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-[#0f2557] dark:text-blue-300 flex items-center justify-center font-bold text-lg mb-3">
                🎯
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Visi</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {settings?.vision ||
                  'Mewujudkan Pengkab PBSI Pohuwato yang profesional, transparan, dan berprestasi.'}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 flex items-center justify-center font-bold text-lg mb-3">
                🚀
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Misi</h3>
              {missionItems.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {missionItems.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Membina PB dan atlet se-Kabupaten Pohuwato secara terpadu dan berkelanjutan.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Struktur Pengurus Pengkab */}
      <section
        id="pengurus"
        className="bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800 py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                Kepengurusan
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                Struktur Pengurus {shortName}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{period}</p>
            </div>

            {divisions.length > 1 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDivisionFilter('all')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    divisionFilter === 'all'
                      ? 'bg-[#0f2557] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  Semua Bidang
                </button>
                {divisions.map((div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => setDivisionFilter(div)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      divisionFilter === div
                        ? 'bg-[#0f2557] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {div}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredOfficials.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Struktur pengurus Pengkab PBSI Pohuwato belum diinput. Admin Pengkab dapat menambahkannya melalui menu{' '}
              <Link href="/portal/pengkab" className="text-[#0f2557] dark:text-blue-400 font-semibold underline">
                Manajemen Pengkab
              </Link>
              .
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filteredOfficials.map((person) => (
                <div
                  key={person.id}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col items-center text-center shadow-sm"
                >
                  {person.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={person.photo_url}
                      alt={person.full_name}
                      className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-slate-800 shadow mb-3"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-[#0f2557] text-white text-2xl font-extrabold flex items-center justify-center border-4 border-white dark:border-slate-800 shadow mb-3">
                      {person.full_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="inline-block rounded-full bg-blue-100 dark:bg-blue-500/20 text-[#0f2557] dark:text-blue-300 px-2.5 py-0.5 text-[11px] font-bold mb-1.5">
                    {person.division}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {person.full_name}
                  </h3>
                  <p className="text-xs font-semibold text-red-700 dark:text-red-400 mt-0.5">
                    {person.position_title}
                  </p>
                  {person.bio && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                      {person.bio}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Direktori PB Anggota se-Pohuwato */}
      <section id="pb-anggota" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              Anggota Resmi PBSI
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              Persatuan Bulutangkis (PB) se-Pohuwato
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Klik salah satu PB untuk melihat struktur pengurus PB dan daftar atlet resminya.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <input
              type="text"
              value={clubSearch}
              onChange={(e) => setClubSearch(e.target.value)}
              placeholder="Cari nama PB, kecamatan, ketua..."
              className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>
        </div>

        {filteredClubs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Tidak ada PB yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredClubs.map((club) => {
              const count = athleteCountByClub.get(club.id) ?? 0
              return (
                <Link
                  key={club.id}
                  href={`/pb/${club.id}`}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 hover:shadow-md transition flex items-start gap-4"
                >
                  {club.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={club.logo_url}
                      alt={club.name}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-[#0f2557]/10 dark:bg-blue-500/20 text-[#0f2557] dark:text-blue-300 font-extrabold text-lg flex items-center justify-center shrink-0">
                      {club.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                      {club.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {club.district ? `Kec. ${club.district}` : 'Kab. Pohuwato'}
                      {club.pbsi_id ? ` • ID: ${club.pbsi_id}` : ''}
                    </p>
                    {club.chairperson_name && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 truncate">
                        Ketua: <strong>{club.chairperson_name}</strong>
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between">
                      <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 text-[11px] font-bold">
                        🏸 {count} Atlet
                      </span>
                      <span className="text-xs font-semibold text-[#0f2557] dark:text-blue-400">
                        Lihat Detail →
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Pengumuman & Berita */}
      <section
        id="berita"
        className="bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800 py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              Informasi Resmi
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              Berita & Pengumuman Pengkab
            </h2>
          </div>

          {announcements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada berita atau pengumuman yang dipublikasikan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {announcements.map((item) => (
                <article
                  key={item.id}
                  onClick={() => setSelectedAnnouncement(item)}
                  className="cursor-pointer rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-[#0f2557] dark:hover:border-blue-500 transition flex flex-col"
                >
                  {item.cover_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.cover_url}
                      alt={item.title}
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          ANNOUNCEMENT_BADGE[item.category] ?? ANNOUNCEMENT_BADGE.pengumuman
                        }`}
                      >
                        {item.category}
                      </span>
                      {item.is_pinned && (
                        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                          📌 Disematkan
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-3 flex-1">
                      {item.summary || stripRichNewsFormatting(item.content)}
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <span>{formatDateId(item.published_at)}</span>
                        <span>•</span>
                        <span>👁️ {item.views_count}</span>
                        <span>📤 {item.shares_count}</span>
                      </div>
                      <Link
                        href={`/berita/${item.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-[#0f2557] dark:text-blue-400 hover:underline"
                      >
                        Baca &amp; Bagikan →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Integrasi Turnamen Badminton Planner */}
      <section id="turnamen" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              Terintegrasi Real-Time
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              Kejuaraan & Turnamen PBSI Pohuwato
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Data atlet dan PB di portal ini terhubung langsung dengan aplikasi Badminton Planner.
            </p>
          </div>
          <a
            href={tournamentAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-4 py-2.5 text-xs font-bold transition"
          >
            Buka Badminton Planner ↗
          </a>
        </div>

        {tournaments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada turnamen terjadwal saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tournaments.map((t) => {
              const badge =
                TOURNAMENT_STATUS_LABEL[t.status ?? 'draft'] ?? TOURNAMENT_STATUS_LABEL.draft
              return (
                <a
                  key={t.id}
                  href={`${tournamentAppUrl.replace(/\/$/, '')}/tournaments/${t.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.style}`}
                    >
                      {badge.label}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                      {t.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      📅 {formatDateId(t.start_date)} – {formatDateId(t.end_date)}
                    </p>
                    {t.location && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        📍 {t.location}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#0f2557] dark:text-blue-400">
                    Lihat Info, Bagan & Live Skor ↗
                  </span>
                </a>
              )
            })}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-[#0b1736] text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-2">
            <h3 className="text-base font-extrabold text-white">{orgName}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{tagline}</p>
            {settings?.address && (
              <p className="text-xs text-slate-400">📍 {settings.address}</p>
            )}
          </div>
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Tautan Cepat</h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/login" className="hover:text-white">
                  Masuk Portal Anggota
                </Link>
              </li>
              <li>
                <Link href="/login?tab=register_athlete" className="hover:text-white">
                  Pendaftaran Akun Atlet
                </Link>
              </li>
              <li>
                <Link href="/login?tab=register_pb" className="hover:text-white">
                  Pendaftaran PB Baru
                </Link>
              </li>
              <li>
                <Link href="/panduan" className="hover:text-white">
                  📖 Pusat Panduan Penggunaan
                </Link>
              </li>
              <li>
                <a
                  href={tournamentAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  Aplikasi Turnamen (Badminton Planner) ↗
                </a>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Kontak Resmi</h4>
            {whatsapp && <p className="text-xs">📱 WhatsApp: {whatsapp}</p>}
            {settings?.email && <p className="text-xs">✉️ Email: {settings.email}</p>}
            <div className="flex gap-3 pt-1 text-xs">
              {settings?.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-300 hover:underline"
                >
                  Instagram
                </a>
              )}
              {settings?.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-300 hover:underline"
                >
                  Facebook
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {orgName}. Terintegrasi dengan Badminton Planner PBSI Pohuwato.
        </div>
      </footer>

      {/* Modal Baca Berita / Pengumuman */}
      {selectedAnnouncement && (
        <div
          onClick={() => setSelectedAnnouncement(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl"
          >
            {selectedAnnouncement.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedAnnouncement.cover_url}
                alt={selectedAnnouncement.title}
                className="w-full max-h-64 object-cover"
              />
            )}
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      ANNOUNCEMENT_BADGE[selectedAnnouncement.category] ??
                      ANNOUNCEMENT_BADGE.pengumuman
                    }`}
                  >
                    {selectedAnnouncement.category}
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-2">
                    {selectedAnnouncement.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Dipublikasikan: {formatDateId(selectedAnnouncement.published_at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAnnouncement(null)}
                  className="rounded-lg bg-slate-200 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  ✕
                </button>
              </div>
              <RichNewsContent content={selectedAnnouncement.content} compact />
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Bagikan Berita / Pengumuman:
                  </p>
                  <Link
                    href={`/berita/${selectedAnnouncement.id}`}
                    className="text-xs font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
                  >
                    Buka Halaman Penuh ↗
                  </Link>
                </div>
                <ShareNewsButtons
                  articleId={selectedAnnouncement.id}
                  title={selectedAnnouncement.title}
                  summary={selectedAnnouncement.summary}
                  compact
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

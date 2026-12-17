import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import ThemeToggle from '@/components/ThemeToggle'

export const dynamic = 'force-dynamic'

export default async function VerifyAthleteCardPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [verifyRes, pengkabRes, appRes] = await Promise.all([
    supabase.rpc('public_verify_athlete_card', { p_athlete_id: id }),
    supabase.from('pengkab_settings').select('org_name, logo_url').eq('id', 1).maybeSingle(),
    supabase.from('app_settings').select('logo_url').eq('id', 1).maybeSingle(),
  ])

  const card = Array.isArray(verifyRes.data) ? verifyRes.data[0] : null
  const orgName = pengkabRes.data?.org_name ?? 'Pengurus Kabupaten PBSI Pohuwato'
  const logoUrl = pengkabRes.data?.logo_url ?? appRes.data?.logo_url ?? null

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <header className="px-4 sm:px-6 h-14 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <Link href="/" className="text-xs sm:text-sm font-bold text-[#0f2557] dark:text-blue-400">
          ← Website Resmi {orgName}
        </Link>
        <ThemeToggle compact />
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {!card ? (
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border-2 border-red-300 dark:border-red-500/40 p-8 text-center space-y-3 shadow-xl">
            <div className="w-14 h-14 mx-auto rounded-full bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 text-2xl flex items-center justify-center">
              ✕
            </div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Data e-KTA Tidak Ditemukan
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              QR Code tidak cocok dengan data atlet resmi di database Pengkab PBSI Pohuwato.
            </p>
            <Link
              href="/"
              className="inline-block rounded-xl bg-[#0f2557] text-white px-5 py-2 text-xs font-bold"
            >
              Kembali ke Beranda
            </Link>
          </div>
        ) : (
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
            <div className="bg-gradient-to-r from-[#0f2557] to-[#1e3a8a] p-5 text-white text-center space-y-2 border-b-4 border-emerald-400">
              {logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={orgName}
                  className="w-12 h-12 mx-auto rounded-xl object-cover bg-white p-0.5"
                />
              )}
              <span className="inline-block rounded-full bg-emerald-500 text-white px-3.5 py-1 text-[11px] font-extrabold tracking-wide">
                ✓ TERVERIFIKASI RESMI
              </span>
              <p className="text-xs text-blue-100 font-semibold">{orgName}</p>
            </div>

            <div className="p-6 text-center space-y-4">
              {card.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.photo_url}
                  alt={card.full_name ?? 'Atlet'}
                  className="w-28 h-28 mx-auto rounded-full object-cover border-4 border-[#0f2557] shadow-md"
                />
              ) : (
                <div className="w-28 h-28 mx-auto rounded-full bg-[#0f2557] text-white text-3xl font-extrabold flex items-center justify-center shadow-md">
                  {(card.full_name ?? '?').charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {card.full_name}
                </h1>
                {card.nickname && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Panggilan: {card.nickname}
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-left text-xs space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">ID PBSI</span>
                  <strong className="text-slate-900 dark:text-white">{card.pbsi_id || '-'}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">PB Resmi Aktif</span>
                  <strong className="text-[#0f2557] dark:text-blue-400">
                    {card.club_name || '-'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Kategori Gender</span>
                  <strong className="text-slate-900 dark:text-white">
                    {card.gender === 'M' ? 'Putra (Laki-laki)' : 'Putri (Perempuan)'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Tahun Kelahiran</span>
                  <strong className="text-slate-900 dark:text-white">
                    {card.birth_year || '-'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Status Akun Portal</span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {card.is_account_linked ? 'Aktif & Tersinkron' : 'Terdata di Master PB'}
                  </strong>
                </div>
              </div>

              {card.club_id && (
                <Link
                  href={`/pb/${card.club_id}`}
                  className="block w-full rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white py-2.5 text-xs font-bold transition"
                >
                  Lihat Profil {card.club_name} →
                </Link>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

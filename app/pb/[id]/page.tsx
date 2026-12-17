import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import ThemeToggle from '@/components/ThemeToggle'

export const dynamic = 'force-dynamic'

export default async function PublicClubDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [clubRes, officialsRes, athletesRes] = await Promise.all([
    supabase.from('clubs').select('*').eq('id', id).maybeSingle(),
    supabase
      .from('club_officials')
      .select('*')
      .eq('club_id', id)
      .order('sort_order', { ascending: true })
      .order('full_name', { ascending: true }),
    supabase
      .from('public_club_athletes')
      .select('*')
      .eq('club_id', id)
      .order('full_name', { ascending: true }),
  ])

  const club = clubRes.data
  if (!club) notFound()

  const officials = officialsRes.data ?? []
  const athletes = athletesRes.data ?? []

  const coreStructure = [
    { role: 'Ketua PB', name: club.chairperson_name },
    { role: 'Sekretaris', name: club.secretary_name },
    { role: 'Bendahara', name: club.treasurer_name },
    { role: 'Pelatih Kepala', name: club.head_coach_name },
    { role: 'Official / Admin PB', name: club.official_name },
  ].filter((item) => item.name)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/#pb-anggota"
            className="text-sm font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
          >
            ← Kembali ke Daftar PB PBSI Pohuwato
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
        {/* Header Kartu PB */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0f2557] to-[#1e3a8a] text-white p-6 sm:p-8 shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {club.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={club.logo_url}
                alt={club.name}
                className="w-20 h-20 rounded-2xl object-cover bg-white border-2 border-white/30 shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-white/15 border-2 border-white/30 flex items-center justify-center text-2xl font-extrabold shrink-0">
                {club.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="space-y-1.5">
              <span className="inline-block rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 px-3 py-0.5 text-[11px] font-bold">
                {club.club_scope === 'external_guest'
                  ? `✈️ PB Tamu / Luar Daerah (${club.origin_region || 'Luar Pohuwato'})`
                  : club.club_scope === 'pohuwato_non_member'
                    ? '🏸 PB Lokal Pohuwato (Non-Anggota / Komunitas)'
                    : club.status === 'active'
                      ? '🏛️ PB Anggota Resmi Pengkab PBSI Pohuwato'
                      : '⏳ Calon PB Anggota PBSI Pohuwato (Menunggu Pengesahan)'}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">{club.name}</h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-blue-100">
                {club.pbsi_id && <span>🪪 ID PBSI: {club.pbsi_id}</span>}
                {club.sk_number && <span>📜 SK: {club.sk_number}</span>}
                {club.district && <span>📍 Kec. {club.district}</span>}
                {club.phone && <span>📱 {club.phone}</span>}
                {club.email && <span>✉️ {club.email}</span>}
              </div>
              {club.address && <p className="text-xs text-blue-100/90 pt-1">{club.address}</p>}
            </div>
          </div>
        </section>

        {/* Struktur Pengurus PB */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Struktur Pengurus {club.name}
          </h2>
          {coreStructure.length === 0 && officials.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500 dark:text-slate-400">
              Struktur pengurus PB ini belum dilengkapi oleh Admin PB.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {coreStructure.map((item) => (
                <div
                  key={item.role}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-full bg-[#0f2557]/10 dark:bg-blue-500/20 text-[#0f2557] dark:text-blue-300 font-bold flex items-center justify-center shrink-0">
                    {(item.name ?? '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-red-700 dark:text-red-400">
                      {item.role}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.name}
                    </p>
                  </div>
                </div>
              ))}
              {officials.map((off) => (
                <div
                  key={off.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5"
                >
                  {off.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={off.photo_url}
                      alt={off.full_name}
                      className="w-11 h-11 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center shrink-0">
                      {off.full_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                      {off.position_title}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {off.full_name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Daftar Atlet Resmi PB */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Daftar Atlet Terdaftar ({athletes.length})
            </h2>
          </div>

          {athletes.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada atlet terdaftar pada PB ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {athletes.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5"
                >
                  {a.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.photo_url}
                      alt={a.full_name ?? 'Atlet'}
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center shrink-0">
                      {(a.full_name ?? '?').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {a.full_name}
                    </p>
                    {a.nickname && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        Panggilan: {a.nickname}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-semibold">
                        {a.gender === 'M' ? 'Putra' : 'Putri'}
                      </span>
                      {a.pbsi_id && <span className="truncate">ID: {a.pbsi_id}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

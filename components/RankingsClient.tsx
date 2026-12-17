'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { Gender } from '@/utils/database.types'
import ThemeToggle from '@/components/ThemeToggle'

export type RankingRow = {
  athlete_id: string
  full_name: string
  nickname: string | null
  gender: Gender
  pbsi_id: string | null
  club_id: string | null
  club_name: string | null
  photo_url: string | null
  total_points: number
  matches_played: number
  matches_won: number
  titles_count: number
  runner_up_count: number
  semifinal_count: number
  tournaments_played: number
}

export default function RankingsClient({
  rows,
  orgName,
  shortName,
  tournamentAppUrl,
}: {
  rows: RankingRow[]
  orgName: string
  shortName: string
  tournamentAppUrl: string
}) {
  const [view, setView] = useState<'athletes' | 'clubs'>('athletes')
  const [genderFilter, setGenderFilter] = useState<'all' | Gender>('all')
  const [search, setSearch] = useState('')

  const filteredAthletes = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (genderFilter !== 'all' && r.gender !== genderFilter) return false
      if (!q) return true
      return (
        r.full_name.toLowerCase().includes(q) ||
        (r.club_name ?? '').toLowerCase().includes(q) ||
        (r.pbsi_id ?? '').toLowerCase().includes(q)
      )
    })
  }, [rows, genderFilter, search])

  const clubStandings = useMemo(() => {
    const map = new Map<
      string,
      {
        clubId: string | null
        clubName: string
        totalPoints: number
        titles: number
        wins: number
        athleteCount: number
      }
    >()

    for (const r of rows) {
      const key = r.club_id || r.club_name || 'Tanpa PB'
      const existing = map.get(key)
      if (existing) {
        existing.totalPoints += r.total_points
        existing.titles += r.titles_count
        existing.wins += r.matches_won
        existing.athleteCount += 1
      } else {
        map.set(key, {
          clubId: r.club_id,
          clubName: r.club_name || 'Tanpa PB / Umum',
          totalPoints: r.total_points,
          titles: r.titles_count,
          wins: r.matches_won,
          athleteCount: 1,
        })
      }
    }

    const q = search.trim().toLowerCase()
    return Array.from(map.values())
      .filter((c) => (!q ? true : c.clubName.toLowerCase().includes(q)))
      .sort((a, b) => b.totalPoints - a.totalPoints || b.titles - a.titles)
  }, [rows, search])

  const topThree = filteredAthletes.slice(0, 3)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="text-xs sm:text-sm font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
          >
            ← Kembali ke {shortName}
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <a
              href={tournamentAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 text-xs font-bold"
            >
              Turnamen ↗
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero Peringkat */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0f2557] via-[#17367a] to-[#7f1d1d] text-white p-6 sm:p-8 shadow-lg space-y-3">
          <span className="inline-block rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 px-3 py-0.5 text-[11px] font-bold">
            🏅 KLASEMEN RESMI OTOMATIS • {orgName.toUpperCase()}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Peringkat Atlet &amp; Klasemen PB Pohuwato
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 max-w-3xl leading-relaxed">
            Poin dihitung secara otomatis dan real-time dari hasil pertandingan resmi pada aplikasi
            Badminton Planner PBSI Pohuwato.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold">
            <span className="rounded-lg bg-white/15 px-2.5 py-1">🥇 Juara 1: +1.050</span>
            <span className="rounded-lg bg-white/15 px-2.5 py-1">🥈 Finalis: +700</span>
            <span className="rounded-lg bg-white/15 px-2.5 py-1">🥉 Semifinalis: +450</span>
            <span className="rounded-lg bg-white/15 px-2.5 py-1">QF: +250</span>
            <span className="rounded-lg bg-white/15 px-2.5 py-1">Menang Laga: +50</span>
          </div>
        </section>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setView('athletes')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                view === 'athletes'
                  ? 'bg-[#0f2557] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
              }`}
            >
              🏸 Peringkat Atlet ({rows.length})
            </button>
            <button
              type="button"
              onClick={() => setView('clubs')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                view === 'clubs'
                  ? 'bg-[#0f2557] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
              }`}
            >
              🏢 Klasemen PB ({clubStandings.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {view === 'athletes' && (
              <div className="flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 text-xs font-bold">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'M', label: 'Putra' },
                    { id: 'F', label: 'Putri' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGenderFilter(g.id)}
                    className={`rounded-lg px-3 py-1 transition ${
                      genderFilter === g.id
                        ? 'bg-[#0f2557] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={view === 'athletes' ? 'Cari atlet / PB...' : 'Cari nama PB...'}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs sm:w-56"
            />
          </div>
        </div>

        {/* VIEW 1: PERINGKAT ATLET */}
        {view === 'athletes' && (
          <div className="space-y-6">
            {filteredAthletes.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
                <p className="text-base font-bold">Belum Ada Data Peringkat</p>
                <p className="text-xs text-slate-500">
                  Peringkat otomatis muncul setelah ada pertandingan berstatus selesai di Badminton
                  Planner.
                </p>
              </div>
            ) : (
              <>
                {/* Top 3 Podium */}
                {topThree.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {topThree.map((a, idx) => {
                      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'
                      const border =
                        idx === 0
                          ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-500/10'
                          : idx === 1
                            ? 'border-slate-300 dark:border-slate-600'
                            : 'border-orange-300 dark:border-orange-500/40'
                      return (
                        <Link
                          key={a.athlete_id}
                          href={`/verifikasi/atlet/${a.athlete_id}`}
                          className={`rounded-2xl bg-white dark:bg-slate-900 border-2 ${border} p-5 flex items-center gap-4 hover:shadow-md transition`}
                        >
                          <div className="relative shrink-0">
                            {a.photo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={a.photo_url}
                                alt={a.full_name}
                                className="w-16 h-16 rounded-full object-cover border-2 border-[#0f2557]"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-full bg-[#0f2557] text-white text-xl font-extrabold flex items-center justify-center">
                                {a.full_name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span className="absolute -bottom-1 -right-1 text-xl">{medal}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-extrabold text-slate-500">
                              PERINGKAT #{idx + 1}
                            </p>
                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                              {a.full_name}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">
                              {a.club_name || 'Tanpa PB'}
                            </p>
                            <p className="text-lg font-extrabold text-[#0f2557] dark:text-amber-400 mt-1">
                              {a.total_points.toLocaleString('id-ID')} pts
                            </p>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}

                {/* Tabel Lengkap */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase text-[11px]">
                      <tr>
                        <th className="px-4 py-3 w-14 text-center">#</th>
                        <th className="px-4 py-3">Atlet</th>
                        <th className="px-4 py-3">PB / Klub</th>
                        <th className="px-4 py-3 text-center">Laga (M/T)</th>
                        <th className="px-4 py-3 text-center">🥇</th>
                        <th className="px-4 py-3 text-center">🥈</th>
                        <th className="px-4 py-3 text-center">🥉</th>
                        <th className="px-4 py-3 text-right">Total Poin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredAthletes.map((a, idx) => (
                        <tr
                          key={a.athlete_id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                        >
                          <td className="px-4 py-3 text-center font-extrabold text-slate-700 dark:text-slate-300">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              href={`/verifikasi/atlet/${a.athlete_id}`}
                              className="flex items-center gap-2.5 group"
                            >
                              {a.photo_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={a.photo_url}
                                  alt={a.full_name}
                                  className="w-8 h-8 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold shrink-0">
                                  {a.full_name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white group-hover:text-[#0f2557] dark:group-hover:text-blue-400">
                                  {a.full_name}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {a.gender === 'M' ? 'Putra' : 'Putri'}
                                  {a.pbsi_id ? ` • ${a.pbsi_id}` : ''}
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {a.club_id ? (
                              <Link
                                href={`/pb/${a.club_id}`}
                                className="text-[#0f2557] dark:text-blue-400 hover:underline"
                              >
                                {a.club_name}
                              </Link>
                            ) : (
                              a.club_name || '-'
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <strong>{a.matches_won}</strong>/{a.matches_played}
                          </td>
                          <td className="px-4 py-3 text-center font-bold">{a.titles_count}</td>
                          <td className="px-4 py-3 text-center">{a.runner_up_count}</td>
                          <td className="px-4 py-3 text-center">{a.semifinal_count}</td>
                          <td className="px-4 py-3 text-right font-extrabold text-[#0f2557] dark:text-amber-400">
                            {a.total_points.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* VIEW 2: KLASEMEN PB */}
        {view === 'clubs' && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-sm">
            {clubStandings.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Belum ada klasemen PB yang tercatat.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3 w-14 text-center">#</th>
                    <th className="px-4 py-3">Nama PB</th>
                    <th className="px-4 py-3 text-center">Atlet Berpoin</th>
                    <th className="px-4 py-3 text-center">Total Menang</th>
                    <th className="px-4 py-3 text-center">Gelar Juara 🥇</th>
                    <th className="px-4 py-3 text-right">Akumulasi Poin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {clubStandings.map((c, idx) => (
                    <tr key={c.clubName} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 text-center font-extrabold">{idx + 1}</td>
                      <td className="px-4 py-3 font-bold">
                        {c.clubId ? (
                          <Link
                            href={`/pb/${c.clubId}`}
                            className="text-[#0f2557] dark:text-blue-400 hover:underline"
                          >
                            {c.clubName}
                          </Link>
                        ) : (
                          c.clubName
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">{c.athleteCount}</td>
                      <td className="px-4 py-3 text-center">{c.wins}</td>
                      <td className="px-4 py-3 text-center font-bold">{c.titles}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#0f2557] dark:text-amber-400">
                        {c.totalPoints.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import type { Tables } from '@/utils/database.types'

type DailyPoint = {
  date: string
  label: string
  opens: number
  reads: number
  shares: number
}

type ChannelRow = {
  channel: string
  count: number
}

type ArticleMetricRow = {
  id: string
  title: string
  category: string
  published_at: string
  is_published: boolean
  opens: number
  reads: number
  shares: number
  unique_visitors: number
  all_time_opens: number
  all_time_reads: number
  all_time_shares: number
}

type AnalyticsPayload = {
  summary: {
    total_opens: number
    total_reads: number
    total_shares: number
    unique_visitors: number
  }
  daily: DailyPoint[]
  channels: ChannelRow[]
  articles: ArticleMetricRow[]
}

const CHANNEL_META: Record<string, { label: string; icon: string; bar: string }> = {
  whatsapp: { label: 'WhatsApp', icon: '💬', bar: 'bg-[#25D366]' },
  instagram: { label: 'Instagram', icon: '📸', bar: 'bg-pink-600' },
  facebook: { label: 'Facebook', icon: '📘', bar: 'bg-[#1877F2]' },
  telegram: { label: 'Telegram', icon: '✈️', bar: 'bg-[#229ED9]' },
  x: { label: 'X / Twitter', icon: '𝕏', bar: 'bg-slate-800 dark:bg-slate-400' },
  copy_link: { label: 'Salin Link', icon: '🔗', bar: 'bg-slate-500' },
  native_share: { label: 'Bagikan HP (Native)', icon: '📤', bar: 'bg-[#0f2557] dark:bg-blue-500' },
}

async function fetchNewsAnalytics(
  supabase: ReturnType<typeof createClient>,
  days: number,
  announcementId: string | null
) {
  const { data, error } = await supabase.rpc('admin_get_news_analytics', {
    p_days: days,
    p_announcement_id: announcementId ?? undefined,
  })
  return { data: (data as unknown as AnalyticsPayload | null) ?? null, error }
}

export default function NewsAnalyticsDashboard({
  announcements,
}: {
  announcements: Tables<'pengkab_announcements'>[]
}) {
  const [days, setDays] = useState<7 | 14 | 30 | 90>(14)
  const [selectedAnnId, setSelectedAnnId] = useState<string>('all')
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const supabase = createClient()

  const loadData = useCallback(
    (d: number, annId: string) => {
      setLoading(true)
      setErrorMsg('')
      void fetchNewsAnalytics(supabase, d, annId === 'all' ? null : annId).then((res) => {
        if (res.error) {
          setErrorMsg(`Gagal memuat statistik berita: ${res.error.message}`)
        } else {
          setAnalytics(res.data)
        }
        setLoading(false)
      })
    },
    [supabase]
  )

  useEffect(() => {
    let active = true
    void fetchNewsAnalytics(
      supabase,
      days,
      selectedAnnId === 'all' ? null : selectedAnnId
    ).then((res) => {
      if (!active) return
      if (res.error) {
        setErrorMsg(`Gagal memuat statistik berita: ${res.error.message}`)
      } else {
        setAnalytics(res.data)
      }
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [supabase, days, selectedAnnId])

  const summary = analytics?.summary ?? {
    total_opens: 0,
    total_reads: 0,
    total_shares: 0,
    unique_visitors: 0,
  }
  const daily = useMemo(() => analytics?.daily ?? [], [analytics])
  const channels = useMemo(() => analytics?.channels ?? [], [analytics])
  const articles = useMemo(() => analytics?.articles ?? [], [analytics])

  const readRate =
    summary.total_opens > 0
      ? Math.min(100, Math.round((summary.total_reads / summary.total_opens) * 100))
      : 0

  const maxDailyVal = useMemo(() => {
    let max = 1
    for (const d of daily) {
      if (d.opens > max) max = d.opens
      if (d.reads > max) max = d.reads
      if (d.shares > max) max = d.shares
    }
    return max
  }, [daily])

  const totalChannelShares = useMemo(
    () => channels.reduce((acc, c) => acc + c.count, 0),
    [channels]
  )

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Rentang:</span>
          {([7, 14, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                days === d
                  ? 'bg-[#0f2557] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {d} Hari
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedAnnId}
            onChange={(e) => setSelectedAnnId(e.target.value)}
            className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold max-w-[260px]"
          >
            <option value="all">Semua Berita &amp; Pengumuman</option>
            {announcements.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadData(days, selectedAnnId)}
            className="rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            🔄 Segarkan
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 p-3.5 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* 4 Kartu KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">👁️ Total Dibuka ({days}h)</p>
          <p className="text-3xl font-extrabold text-[#0f2557] dark:text-blue-400 mt-1">
            {summary.total_opens.toLocaleString('id-ID')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Jumlah kunjungan artikel</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-semibold text-slate-500">📖 Dibaca Penuh</p>
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-extrabold">
              {readRate}% Read Rate
            </span>
          </div>
          <p className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
            {summary.total_reads.toLocaleString('id-ID')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">≥ 8 detik / gulir sampai selesai</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">📤 Total Dibagikan</p>
          <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            {summary.total_shares.toLocaleString('id-ID')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Klik tombol share medsos &amp; link</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">👤 Pengunjung Unik</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.unique_visitors.toLocaleString('id-ID')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Perangkat berbeda (anonim)</p>
        </div>
      </div>

      {/* Grafik Tren Harian + Kanal Share */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Grafik Batang Harian */}
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                📈 Grafik Aktivitas Harian ({days} Hari Terakhir • WITA)
              </h3>
              <p className="text-[11px] text-slate-500">
                Arahkan kursor / sentuh batang grafik untuk melihat rincian angka per hari.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0f2557] dark:bg-blue-500" />
                Dibuka
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                Dibaca
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                Dibagikan
              </span>
            </div>
          </div>

          {loading ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              Memuat grafik...
            </div>
          ) : (
            <div className="space-y-2">
              {/* Info titik terpilih / hover */}
              <div className="min-h-[26px] text-xs">
                {hoveredIdx !== null && daily[hoveredIdx] ? (
                  <div className="inline-flex flex-wrap items-center gap-3 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1 font-semibold">
                    <span>📅 {daily[hoveredIdx].label}</span>
                    <span className="text-[#0f2557] dark:text-blue-400">
                      👁️ Dibuka: {daily[hoveredIdx].opens}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      📖 Dibaca: {daily[hoveredIdx].reads}
                    </span>
                    <span className="text-amber-700 dark:text-amber-400">
                      📤 Share: {daily[hoveredIdx].shares}
                    </span>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Nilai puncak harian: {maxDailyVal.toLocaleString('id-ID')} aktivitas
                  </span>
                )}
              </div>

              <div className="overflow-x-auto pb-2">
                <div
                  className="flex items-end gap-1.5 h-52 pt-4 px-1 border-b border-slate-200 dark:border-slate-800"
                  style={{ minWidth: daily.length > 20 ? `${daily.length * 26}px` : '100%' }}
                >
                  {daily.map((pt, idx) => {
                    const openH = Math.round((pt.opens / maxDailyVal) * 100)
                    const readH = Math.round((pt.reads / maxDailyVal) * 100)
                    const shareH = Math.round((pt.shares / maxDailyVal) * 100)
                    const isActive = hoveredIdx === idx
                    return (
                      <div
                        key={pt.date}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onClick={() => setHoveredIdx(idx)}
                        className={`flex-1 flex flex-col items-center justify-end h-full rounded-t-lg transition px-0.5 cursor-pointer ${
                          isActive ? 'bg-slate-100 dark:bg-slate-800/70' : ''
                        }`}
                      >
                        <div className="w-full flex items-end justify-center gap-0.5 h-40">
                          <div
                            style={{ height: `${pt.opens > 0 ? Math.max(openH, 6) : 2}%` }}
                            className="flex-1 max-w-[10px] rounded-t bg-[#0f2557] dark:bg-blue-500 transition-all"
                            title={`${pt.label} • Dibuka: ${pt.opens}`}
                          />
                          <div
                            style={{ height: `${pt.reads > 0 ? Math.max(readH, 6) : 2}%` }}
                            className="flex-1 max-w-[10px] rounded-t bg-emerald-500 transition-all"
                            title={`${pt.label} • Dibaca: ${pt.reads}`}
                          />
                          <div
                            style={{ height: `${pt.shares > 0 ? Math.max(shareH, 6) : 2}%` }}
                            className="flex-1 max-w-[10px] rounded-t bg-amber-500 transition-all"
                            title={`${pt.label} • Share: ${pt.shares}`}
                          />
                        </div>
                        <span className="mt-1.5 text-[9px] font-semibold text-slate-500 dark:text-slate-400 truncate max-w-full">
                          {daily.length <= 14 || idx % Math.ceil(daily.length / 10) === 0
                            ? pt.label.slice(0, 6)
                            : ''}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Distribusi Kanal Share */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              📣 Sumber Sebaran (Share Medsos)
            </h3>
            <p className="text-[11px] text-slate-500">
              Platform favorit pengunjung saat membagikan berita ({days} hari terakhir).
            </p>
          </div>

          {channels.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Belum ada aktivitas share pada rentang waktu ini.
            </div>
          ) : (
            <div className="space-y-3">
              {channels.map((ch) => {
                const meta = CHANNEL_META[ch.channel] ?? {
                  label: ch.channel,
                  icon: '📤',
                  bar: 'bg-slate-500',
                }
                const pct =
                  totalChannelShares > 0
                    ? Math.round((ch.count / totalChannelShares) * 100)
                    : 0
                return (
                  <div key={ch.channel} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {meta.icon} {meta.label}
                      </span>
                      <span className="font-extrabold text-slate-600 dark:text-slate-300">
                        {ch.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${Math.max(pct, 4)}%` }}
                        className={`h-full rounded-full ${meta.bar} transition-all`}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tabel Performa Per Berita */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              📰 Rincian Performa Per Berita / Pengumuman
            </h3>
            <p className="text-[11px] text-slate-500">
              Menampilkan data dalam {days} hari terakhir beserta total sepanjang waktu.
            </p>
          </div>
          {selectedAnnId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedAnnId('all')}
              className="text-xs font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
            >
              Tampilkan Semua Berita
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Judul Berita</th>
                <th className="px-3 py-3 text-center">Dibuka ({days}h / Total)</th>
                <th className="px-3 py-3 text-center">Unik ({days}h)</th>
                <th className="px-3 py-3 text-center">Dibaca Penuh</th>
                <th className="px-3 py-3 text-center">Share</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {articles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Belum ada berita yang tercatat.
                  </td>
                </tr>
              ) : (
                articles.map((art) => {
                  const rate =
                    art.opens > 0
                      ? Math.min(100, Math.round((art.reads / art.opens) * 100))
                      : art.all_time_opens > 0
                        ? Math.min(100, Math.round((art.all_time_reads / art.all_time_opens) * 100))
                        : 0
                  return (
                    <tr
                      key={art.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="px-4 py-3 max-w-xs">
                        <span className="text-[10px] font-bold uppercase text-red-700 dark:text-red-400">
                          {art.category}
                        </span>
                        <p className="font-bold text-slate-900 dark:text-white line-clamp-1">
                          {art.title}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <strong className="text-[#0f2557] dark:text-blue-400">{art.opens}</strong>
                        <span className="text-slate-400"> / {art.all_time_opens}</span>
                      </td>
                      <td className="px-3 py-3 text-center font-bold">{art.unique_visitors}</td>
                      <td className="px-3 py-3 text-center">
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {art.reads}
                        </strong>{' '}
                        <span className="text-[10px] text-slate-500">({rate}%)</span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <strong className="text-amber-600 dark:text-amber-400">
                          {art.shares}
                        </strong>
                        <span className="text-slate-400"> / {art.all_time_shares}</span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedAnnId(art.id)}
                          className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          📊 Fokus
                        </button>
                        <Link
                          href={`/berita/${art.id}`}
                          target="_blank"
                          className="rounded-lg bg-[#0f2557] text-white px-2.5 py-1 font-bold hover:bg-blue-900"
                        >
                          Buka ↗
                        </Link>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

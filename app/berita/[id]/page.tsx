import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import ThemeToggle from '@/components/ThemeToggle'
import ShareNewsButtons from '@/components/ShareNewsButtons'
import NewsArticleTracker from '@/components/NewsArticleTracker'

export const dynamic = 'force-dynamic'

function formatDateId(value: string) {
  try {
    return new Date(value).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return value
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('pengkab_announcements')
    .select('title, summary, content, cover_url')
    .eq('id', id)
    .eq('is_published', true)
    .maybeSingle()

  if (!data) {
    return { title: 'Berita Tidak Ditemukan — Pengkab PBSI Pohuwato' }
  }

  const description = data.summary || data.content.slice(0, 160)

  return {
    title: `${data.title} — Pengkab PBSI Pohuwato`,
    description,
    openGraph: {
      title: data.title,
      description,
      type: 'article',
      images: data.cover_url ? [{ url: data.cover_url }] : undefined,
    },
    twitter: {
      card: data.cover_url ? 'summary_large_image' : 'summary',
      title: data.title,
      description,
      images: data.cover_url ? [data.cover_url] : undefined,
    },
  }
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [articleRes, recentRes, pengkabRes] = await Promise.all([
    supabase
      .from('pengkab_announcements')
      .select('*')
      .eq('id', id)
      .eq('is_published', true)
      .maybeSingle(),
    supabase
      .from('pengkab_announcements')
      .select('id, title, category, published_at, cover_url')
      .eq('is_published', true)
      .neq('id', id)
      .order('published_at', { ascending: false })
      .limit(4),
    supabase.from('pengkab_settings').select('org_name, short_name').eq('id', 1).maybeSingle(),
  ])

  const article = articleRes.data
  if (!article) notFound()

  const recent = recentRes.data ?? []
  const orgName = pengkabRes.data?.org_name ?? 'Pengurus Kabupaten PBSI Pohuwato'

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/#berita"
            className="text-xs sm:text-sm font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
          >
            ← Kembali ke Berita {pengkabRes.data?.short_name ?? 'PBSI Pohuwato'}
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/portal"
              className="rounded-lg bg-[#0f2557] text-white px-3 py-1.5 text-xs font-semibold"
            >
              Portal
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          {article.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={article.cover_url}
              alt={article.title}
              className="w-full max-h-[420px] object-cover"
            />
          )}

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[#0f2557] text-white px-3 py-0.5 font-bold uppercase">
                {article.category}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                📅 {formatDateId(article.published_at)}
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600 dark:text-slate-300 font-semibold">{orgName}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1">
                👁️ {article.views_count.toLocaleString('id-ID')} dibuka
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1">
                📖 {article.reads_count.toLocaleString('id-ID')} dibaca penuh
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1">
                📤 {article.shares_count.toLocaleString('id-ID')} dibagikan
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight text-slate-900 dark:text-white">
              {article.title}
            </h1>

            {article.summary && (
              <p className="text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300 border-l-4 border-red-600 pl-4 py-1 bg-slate-50 dark:bg-slate-800/50 rounded-r-xl">
                {article.summary}
              </p>
            )}

            {/* Tombol Share Atas */}
            <div className="py-3 border-y border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bagikan Berita / Pengumuman Ini:
              </p>
              <ShareNewsButtons
                articleId={article.id}
                title={article.title}
                summary={article.summary}
              />
            </div>

            <div className="text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {article.content}
            </div>

            <NewsArticleTracker articleId={article.id} />

            {/* Tombol Share Bawah */}
            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Bantu sebarkan informasi resmi Pengkab PBSI Pohuwato ini:
              </p>
              <ShareNewsButtons
                articleId={article.id}
                title={article.title}
                summary={article.summary}
              />
            </div>
          </div>
        </article>

        {/* Berita Lainnya */}
        {recent.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Berita &amp; Pengumuman Lainnya
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recent.map((r) => (
                <Link
                  key={r.id}
                  href={`/berita/${r.id}`}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-[#0f2557] dark:hover:border-blue-500 transition flex items-center gap-3.5"
                >
                  {r.cover_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={r.cover_url}
                      alt={r.title}
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase text-red-700 dark:text-red-400">
                      {r.category}
                    </span>
                    <p className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 mt-0.5">
                      {r.title}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

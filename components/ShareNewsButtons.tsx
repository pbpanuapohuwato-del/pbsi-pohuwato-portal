'use client'

import { useState } from 'react'
import { trackNewsEvent } from '@/utils/newsAnalytics'

export default function ShareNewsButtons({
  articleId,
  title,
  summary,
  compact = false,
}: {
  articleId: string
  title: string
  summary?: string | null
  compact?: boolean
}) {
  const [feedback, setFeedback] = useState('')

  const getArticleUrl = () => {
    if (typeof window === 'undefined') return `/berita/${articleId}`
    return `${window.location.origin}/berita/${articleId}`
  }

  const showFeedback = (msg: string) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(''), 3000)
  }

  const shareText = summary
    ? `${title}\n\n${summary}\n\nBaca selengkapnya di Portal Resmi Pengkab PBSI Pohuwato:`
    : `${title}\n\nBaca selengkapnya di Portal Resmi Pengkab PBSI Pohuwato:`

  const handleWhatsApp = () => {
    void trackNewsEvent(articleId, 'share', 'whatsapp')
    const url = getArticleUrl()
    const text = encodeURIComponent(`${shareText}\n${url}`)
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
  }

  const handleFacebook = () => {
    void trackNewsEvent(articleId, 'share', 'facebook')
    const url = encodeURIComponent(getArticleUrl())
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  const handleTelegram = () => {
    void trackNewsEvent(articleId, 'share', 'telegram')
    const url = encodeURIComponent(getArticleUrl())
    const text = encodeURIComponent(title)
    window.open(
      `https://t.me/share/url?url=${url}&text=${text}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  const handleX = () => {
    void trackNewsEvent(articleId, 'share', 'x')
    const url = encodeURIComponent(getArticleUrl())
    const text = encodeURIComponent(`${title} — Pengkab PBSI Pohuwato`)
    window.open(
      `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  const handleInstagram = async () => {
    void trackNewsEvent(articleId, 'share', 'instagram')
    const url = getArticleUrl()
    const caption = `${title}\n${summary ? `${summary}\n` : ''}${url}\n#PBSIPohuwato #BulutangkisPohuwato`
    try {
      await navigator.clipboard.writeText(caption)
      showFeedback('Caption & tautan disalin! Siap ditempel di Story / Post / Bio Instagram.')
    } catch {
      showFeedback('Salin tautan lalu tempel di Instagram Anda.')
    }
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer')
  }

  const handleCopyLink = async () => {
    void trackNewsEvent(articleId, 'share', 'copy_link')
    const url = getArticleUrl()
    try {
      await navigator.clipboard.writeText(url)
      showFeedback('✓ Tautan berita berhasil disalin!')
    } catch {
      showFeedback(url)
    }
  }

  const handleNativeShare = async () => {
    const url = getArticleUrl()
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: summary || title,
          url,
        })
        void trackNewsEvent(articleId, 'share', 'native_share')
      } catch {
        // User cancelled share sheet
      }
    } else {
      await handleCopyLink()
    }
  }

  const btnBase = compact
    ? 'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition'
    : 'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition shadow-sm'

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleWhatsApp}
          className={`${btnBase} bg-[#25D366] hover:bg-[#1ebe5d] text-white`}
        >
          <span>💬</span>
          <span>WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={() => void handleInstagram()}
          className={`${btnBase} bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] hover:opacity-90 text-white`}
        >
          <span>📸</span>
          <span>Instagram</span>
        </button>

        <button
          type="button"
          onClick={handleFacebook}
          className={`${btnBase} bg-[#1877F2] hover:bg-[#1465d0] text-white`}
        >
          <span>📘</span>
          <span>Facebook</span>
        </button>

        <button
          type="button"
          onClick={handleTelegram}
          className={`${btnBase} bg-[#229ED9] hover:bg-[#1b8cc2] text-white`}
        >
          <span>✈️</span>
          <span>Telegram</span>
        </button>

        <button
          type="button"
          onClick={handleX}
          className={`${btnBase} bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white`}
        >
          <span>𝕏</span>
          <span>X</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className={`${btnBase} bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100`}
        >
          <span>🔗</span>
          <span>Salin Link</span>
        </button>

        <button
          type="button"
          onClick={() => void handleNativeShare()}
          className={`${btnBase} bg-[#0f2557] hover:bg-blue-900 text-white`}
        >
          <span>📤</span>
          <span>Bagikan</span>
        </button>
      </div>

      {feedback && (
        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
          {feedback}
        </p>
      )}
    </div>
  )
}

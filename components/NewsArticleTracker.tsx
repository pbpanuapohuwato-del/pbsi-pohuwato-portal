'use client'

import { useEffect, useRef } from 'react'
import { trackNewsEvent } from '@/utils/newsAnalytics'

/**
 * Mencatat 2 hal secara otomatis di halaman berita penuh:
 * 1. 'open' segera saat artikel dibuka.
 * 2. 'read' saat pembaca menggulir sampai akhir artikel ATAU membaca minimal 8 detik.
 */
export default function NewsArticleTracker({ articleId }: { articleId: string }) {
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const readSentRef = useRef(false)

  useEffect(() => {
    readSentRef.current = false
    void trackNewsEvent(articleId, 'open', 'web')

    const sendReadOnce = () => {
      if (readSentRef.current) return
      readSentRef.current = true
      void trackNewsEvent(articleId, 'read', 'web')
    }

    const timer = setTimeout(sendReadOnce, 8000)

    let observer: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined' && sentinelRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            sendReadOnce()
            observer?.disconnect()
          }
        },
        { threshold: 0.5 }
      )
      observer.observe(sentinelRef.current)
    }

    return () => {
      clearTimeout(timer)
      observer?.disconnect()
    }
  }, [articleId])

  return <div ref={sentinelRef} aria-hidden="true" className="h-1 w-full" />
}

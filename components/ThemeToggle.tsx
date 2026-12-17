'use client'

import { useSyncExternalStore } from 'react'

function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains('dark')
}

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const dark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => false)

  const toggle = () => {
    const next = !dark
    if (next) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('pbsi-portal-theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('pbsi-portal-theme', 'light')
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={dark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition font-medium ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs'
      }`}
    >
      <span>{dark ? '☀️' : '🌙'}</span>
      {!compact && <span>{dark ? 'Terang' : 'Gelap'}</span>}
    </button>
  )
}

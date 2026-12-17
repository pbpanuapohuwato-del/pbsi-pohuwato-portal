'use client'

import { useRef, useState } from 'react'
import RichNewsContent from '@/components/RichNewsContent'

export default function RichNewsEditor({
  value,
  onChange,
  placeholder = 'Tulis isi berita / pengumuman di sini...',
}: {
  value: string
  onChange: (next: string) => void
  placeholder?: string
}) {
  const [mode, setMode] = useState<'write' | 'preview'>('write')
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const applyWrap = (prefix: string, suffix: string, fallbackText: string) => {
    const el = textareaRef.current
    if (!el) {
      onChange(`${value}${prefix}${fallbackText}${suffix}`)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = value.slice(start, end)
    const inner = selected || fallbackText
    const next = `${value.slice(0, start)}${prefix}${inner}${suffix}${value.slice(end)}`
    onChange(next)

    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + prefix.length, start + prefix.length + inner.length)
    })
  }

  const applyLinePrefix = (modeType: 'h2' | 'h3' | 'ol' | 'ul' | 'quote') => {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd

    // Perluas seleksi ke awal & akhir baris penuh
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const nextNl = value.indexOf('\n', end)
    const lineEnd = nextNl === -1 ? value.length : nextNl

    const block = value.slice(lineStart, lineEnd)
    const lines = block ? block.split('\n') : ['']

    const transformed = lines
      .map((line, idx) => {
        const clean = line.replace(/^(#{2,3}\s+|>\s?|\d+[.)]\s+|[-•*]\s+)/, '')
        if (modeType === 'h2') return `## ${clean || 'Subjudul Berita'}`
        if (modeType === 'h3') return `### ${clean || 'Subjudul Kecil'}`
        if (modeType === 'ol') return `${idx + 1}. ${clean || 'Poin bernomor'}`
        if (modeType === 'ul') return `- ${clean || 'Poin daftar'}`
        return `> ${clean || 'Kutipan / catatan penting'}`
      })
      .join('\n')

    const next = `${value.slice(0, lineStart)}${transformed}${value.slice(lineEnd)}`
    onChange(next)

    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(lineStart, lineStart + transformed.length)
    })
  }

  const insertDivider = () => {
    const el = textareaRef.current
    const pos = el ? el.selectionEnd : value.length
    const snippet = '\n\n---\n\n'
    const next = `${value.slice(0, pos)}${snippet}${value.slice(pos)}`
    onChange(next)
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(pos + snippet.length, pos + snippet.length)
    })
  }

  const insertLink = () => {
    const el = textareaRef.current
    const start = el ? el.selectionStart : value.length
    const end = el ? el.selectionEnd : value.length
    const selected = value.slice(start, end) || 'Klik di sini'
    const snippet = `[${selected}](https://pbsipohuwato.vercel.app)`
    const next = `${value.slice(0, start)}${snippet}${value.slice(end)}`
    onChange(next)
    requestAnimationFrame(() => {
      el?.focus()
      const urlStart = start + selected.length + 3
      el?.setSelectionRange(urlStart, urlStart + 'https://pbsipohuwato.vercel.app'.length)
    })
  }

  return (
    <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 overflow-hidden">
      {/* Toolbar Format + Mode Pratinjau */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyLinePrefix('h2')}
            title="Subjudul Besar"
            className="rounded-md px-2 py-1 text-[11px] font-extrabold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            H2
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyLinePrefix('h3')}
            title="Subjudul Kecil"
            className="rounded-md px-2 py-1 text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            H3
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyWrap('**', '**', 'teks tebal')}
            title="Tebal (Bold)"
            className="rounded-md px-2.5 py-1 text-[11px] font-black bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            B
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyWrap('*', '*', 'teks miring')}
            title="Miring (Italic)"
            className="rounded-md px-2.5 py-1 text-[11px] italic font-serif font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            I
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyWrap('__', '__', 'teks bergaris bawah')}
            title="Garis Bawah (Underline)"
            className="rounded-md px-2.5 py-1 text-[11px] underline font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            U
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyLinePrefix('ol')}
            title="Daftar Angka (1. 2. 3.)"
            className="rounded-md px-2 py-1 text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            1.2.3
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyLinePrefix('ul')}
            title="Daftar Poin (Bullet)"
            className="rounded-md px-2 py-1 text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            • Poin
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={() => applyLinePrefix('quote')}
            title="Kutipan / Info Penting"
            className="rounded-md px-2 py-1 text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            ❝
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={insertLink}
            title="Sisipkan Tautan"
            className="rounded-md px-2 py-1 text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            🔗
          </button>
          <button
            type="button"
            disabled={mode === 'preview'}
            onClick={insertDivider}
            title="Garis Pemisah"
            className="rounded-md px-2 py-1 text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            —
          </button>
        </div>

        {/* Toggle Tulis / Pratinjau */}
        <div className="flex rounded-lg bg-slate-200 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`rounded-md px-2.5 py-1 transition ${
              mode === 'write'
                ? 'bg-[#0f2557] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            ✏️ Tulis
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`rounded-md px-2.5 py-1 transition ${
              mode === 'preview'
                ? 'bg-[#0f2557] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            👁️ Pratinjau
          </button>
        </div>
      </div>

      {/* Area Editor / Area Pratinjau */}
      {mode === 'write' ? (
        <div className="p-2 space-y-1.5">
          <textarea
            ref={textareaRef}
            rows={9}
            required
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
          />
          <p className="text-[10px] text-slate-500 dark:text-slate-400 px-1">
            Tips: Blok kata/kalimat lalu klik <strong>B</strong> (tebal), <em>I</em> (miring),{' '}
            <strong>H2</strong> (subjudul), atau <strong>1.2.3</strong> (daftar angka). Klik{' '}
            <strong>👁️ Pratinjau</strong> untuk melihat hasil akhirnya sebelum dipublikasikan.
          </p>
        </div>
      ) : (
        <div className="p-4 bg-white dark:bg-slate-900 min-h-[210px] max-h-[380px] overflow-y-auto">
          {value.trim() ? (
            <RichNewsContent content={value} compact />
          ) : (
            <p className="text-xs text-slate-400 italic">
              Belum ada teks yang ditulis. Pindah ke tab ✏️ Tulis untuk mulai menulis berita.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

import React from 'react'

/**
 * Menghapus penanda format markdown untuk ringkasan teks polos (Open Graph / preview kartu).
 */
export function stripRichNewsFormatting(raw: string): string {
  return raw
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function renderInlineTokens(text: string, keyPrefix: string): React.ReactNode[] {
  // Mendukung: [label](url), **tebal**, __garis bawah__, *miring*, dan URL polos https://...
  const pattern =
    /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|https?:\/\/[^\s<]+)/g

  const parts: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  let tokenIdx = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }

    const token = match[0]
    const k = `${keyPrefix}-${tokenIdx++}`

    if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)
      if (linkMatch) {
        parts.push(
          <a
            key={k}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0f2557] dark:text-blue-400 font-semibold underline underline-offset-2 hover:opacity-80 break-words"
          >
            {linkMatch[1]}
          </a>
        )
      } else {
        parts.push(token)
      }
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={k} className="font-extrabold text-slate-950 dark:text-white">
          {renderInlineTokens(token.slice(2, -2), `${k}-b`)}
        </strong>
      )
    } else if (token.startsWith('__') && token.endsWith('__')) {
      parts.push(
        <span key={k} className="underline decoration-2 underline-offset-2">
          {renderInlineTokens(token.slice(2, -2), `${k}-u`)}
        </span>
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={k} className="italic">
          {renderInlineTokens(token.slice(1, -1), `${k}-i`)}
        </em>
      )
    } else if (token.startsWith('http://') || token.startsWith('https://')) {
      // Buang tanda baca di ujung URL (titik/koma/kurung tutup)
      const cleaned = token.replace(/[.,;!?)]+$/, '')
      const trailing = token.slice(cleaned.length)
      parts.push(
        <React.Fragment key={k}>
          <a
            href={cleaned}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0f2557] dark:text-blue-400 font-semibold underline underline-offset-2 hover:opacity-80 break-all"
          >
            {cleaned}
          </a>
          {trailing}
        </React.Fragment>
      )
    } else {
      parts.push(token)
    }

    lastIndex = pattern.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts
}

type Block =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'hr' }
  | { type: 'quote'; lines: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'p'; lines: string[] }

function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []

  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()

    if (!trimmed) {
      i++
      continue
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(4).trim() })
      i++
      continue
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(3).trim() })
      i++
      continue
    }

    if (trimmed.startsWith('>')) {
      const qLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push({ type: 'quote', lines: qLines })
      continue
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''))
        i++
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    if (/^[-•*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-•*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-•*]\s+/, ''))
        i++
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    // Paragraf biasa (gabung baris berturut-turut sampai baris kosong atau blok khusus)
    const pLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^---+$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('## ') &&
      !lines[i].trim().startsWith('### ') &&
      !lines[i].trim().startsWith('>') &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !/^[-•*]\s+/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim())
      i++
    }
    if (pLines.length > 0) {
      blocks.push({ type: 'p', lines: pLines })
    }
  }

  return blocks
}

export default function RichNewsContent({
  content,
  compact = false,
}: {
  content: string
  compact?: boolean
}) {
  const blocks = parseBlocks(content)
  const textSize = compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'

  return (
    <div className={`space-y-3.5 text-slate-800 dark:text-slate-200 leading-relaxed ${textSize}`}>
      {blocks.map((block, idx) => {
        const key = `blk-${idx}`
        switch (block.type) {
          case 'h2':
            return (
              <h2
                key={key}
                className="text-lg sm:text-xl font-extrabold text-[#0f2557] dark:text-blue-300 pt-2 border-b border-slate-200 dark:border-slate-800 pb-1"
              >
                {renderInlineTokens(block.text, key)}
              </h2>
            )
          case 'h3':
            return (
              <h3
                key={key}
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-white pt-1"
              >
                {renderInlineTokens(block.text, key)}
              </h3>
            )
          case 'hr':
            return <hr key={key} className="border-slate-200 dark:border-slate-800 my-4" />
          case 'quote':
            return (
              <blockquote
                key={key}
                className="rounded-r-xl border-l-4 border-[#0f2557] dark:border-amber-400 bg-slate-100/80 dark:bg-slate-800/60 px-4 py-3 italic text-slate-700 dark:text-slate-200 space-y-1"
              >
                {block.lines.map((line, lIdx) => (
                  <p key={`${key}-q-${lIdx}`}>{renderInlineTokens(line, `${key}-q-${lIdx}`)}</p>
                ))}
              </blockquote>
            )
          case 'ol':
            return (
              <ol key={key} className="list-decimal pl-6 space-y-1.5 marker:font-bold marker:text-[#0f2557] dark:marker:text-blue-400">
                {block.items.map((item, iIdx) => (
                  <li key={`${key}-ol-${iIdx}`} className="pl-1">
                    {renderInlineTokens(item, `${key}-ol-${iIdx}`)}
                  </li>
                ))}
              </ol>
            )
          case 'ul':
            return (
              <ul key={key} className="list-disc pl-6 space-y-1.5 marker:text-red-600 dark:marker:text-amber-400">
                {block.items.map((item, iIdx) => (
                  <li key={`${key}-ul-${iIdx}`} className="pl-1">
                    {renderInlineTokens(item, `${key}-ul-${iIdx}`)}
                  </li>
                ))}
              </ul>
            )
          case 'p':
            return (
              <p key={key} className="space-y-1">
                {block.lines.map((line, lIdx) => (
                  <React.Fragment key={`${key}-p-${lIdx}`}>
                    {lIdx > 0 && <br />}
                    {renderInlineTokens(line, `${key}-p-${lIdx}`)}
                  </React.Fragment>
                ))}
              </p>
            )
        }
      })}
    </div>
  )
}

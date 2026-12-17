import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

async function fetchPortalBranding(): Promise<{
  orgName: string
  logoUrl: string | null
  version: string
}> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !anonKey) {
    return { orgName: 'Pengkab PBSI Pohuwato', logoUrl: null, version: '1' }
  }
  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
  }
  try {
    const [pengkabRes, appRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/pengkab_settings?id=eq.1&select=short_name,logo_url,updated_at`, {
        headers,
        next: { revalidate: 30 },
      }),
      fetch(`${supabaseUrl}/rest/v1/app_settings?id=eq.1&select=logo_url,updated_at`, {
        headers,
        next: { revalidate: 30 },
      }),
    ])
    const pengkabRows = pengkabRes.ok
      ? ((await pengkabRes.json()) as {
          short_name?: string | null
          logo_url?: string | null
          updated_at?: string | null
        }[])
      : []
    const appRows = appRes.ok
      ? ((await appRes.json()) as { logo_url?: string | null; updated_at?: string | null }[])
      : []

    const p = pengkabRows[0]
    const a = appRows[0]
    const logoUrl = p?.logo_url || a?.logo_url || null
    const updated = p?.logo_url ? p.updated_at : a?.updated_at
    return {
      orgName: p?.short_name || 'Pengkab PBSI Pohuwato',
      logoUrl,
      version: updated ? String(new Date(updated).getTime()) : '1',
    }
  } catch {
    return { orgName: 'Pengkab PBSI Pohuwato', logoUrl: null, version: '1' }
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const branding = await fetchPortalBranding()
  const iconHref = branding.logoUrl
    ? `${branding.logoUrl}${branding.logoUrl.includes('?') ? '&' : '?'}v=${branding.version}`
    : '/favicon.ico'

  return {
    title: `${branding.orgName} — Website Resmi & Portal Anggota`,
    description:
      'Website resmi Pengurus Kabupaten PBSI Pohuwato: struktur pengurus, direktori PB dan atlet se-Pohuwato, layanan keanggotaan & mutasi PB, ruang obrolan komunitas, dan integrasi turnamen.',
    icons: {
      icon: [{ url: iconHref }],
      shortcut: [{ url: iconHref }],
      apple: [{ url: iconHref }],
    },
  }
}

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('pbsi-portal-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id" suppressHydrationWarning className={geistSans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  )
}

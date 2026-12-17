import { NextResponse } from 'next/server'

const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0f2557"/><text x="32" y="40" text-anchor="middle" fill="#fbbf24" font-family="Arial,sans-serif" font-size="22" font-weight="bold">PBSI</text></svg>`

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (supabaseUrl && anonKey) {
    const headers = {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    }
    try {
      const [pengkabRes, appRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/pengkab_settings?id=eq.1&select=logo_url`, {
          headers,
          next: { revalidate: 30 },
        }),
        fetch(`${supabaseUrl}/rest/v1/app_settings?id=eq.1&select=logo_url`, {
          headers,
          next: { revalidate: 30 },
        }),
      ])
      const pLogo = pengkabRes.ok
        ? ((await pengkabRes.json()) as { logo_url?: string | null }[])[0]?.logo_url
        : null
      const aLogo = appRes.ok
        ? ((await appRes.json()) as { logo_url?: string | null }[])[0]?.logo_url
        : null
      const logoUrl = pLogo || aLogo
      if (logoUrl) {
        return NextResponse.redirect(logoUrl, 307)
      }
    } catch {
      // Fall through to SVG badge
    }
  }

  return new NextResponse(FALLBACK_SVG, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=300',
    },
  })
}

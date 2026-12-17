import { createClient } from '@/utils/supabase/server'
import { getSession } from '@/utils/auth'
import PublicPortalHomeClient from '@/components/PublicPortalHomeClient'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()
  const [
    session,
    pengkabRes,
    appSettingsRes,
    officialsRes,
    announcementsRes,
    clubsRes,
    athletesRes,
    tournamentsRes,
  ] = await Promise.all([
    getSession(),
    supabase.from('pengkab_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('app_settings').select('logo_url, admin_whatsapp').eq('id', 1).maybeSingle(),
    supabase
      .from('pengkab_officials')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('full_name', { ascending: true }),
    supabase
      .from('pengkab_announcements')
      .select('*')
      .eq('is_published', true)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(12),
    supabase
      .from('clubs')
      .select('*')
      .eq('status', 'active')
      .eq('club_scope', 'pohuwato_member')
      .order('name', { ascending: true }),
    supabase
      .from('public_club_athletes')
      .select('id, club_id, club_name, gender')
      .eq('club_scope', 'pohuwato_member')
      .eq('club_status', 'active'),
    supabase
      .from('tournaments')
      .select('id, title, start_date, end_date, location, status')
      .order('start_date', { ascending: false })
      .limit(6),
  ])

  const settings = pengkabRes.data
  const fallbackLogo = appSettingsRes.data?.logo_url ?? null
  const fallbackWhatsapp = appSettingsRes.data?.admin_whatsapp ?? null

  return (
    <PublicPortalHomeClient
      isLoggedIn={Boolean(session)}
      userName={session?.profile.full_name ?? null}
      settings={settings}
      fallbackLogo={fallbackLogo}
      fallbackWhatsapp={fallbackWhatsapp}
      officials={officialsRes.data ?? []}
      announcements={announcementsRes.data ?? []}
      clubs={clubsRes.data ?? []}
      athletesLite={athletesRes.data ?? []}
      tournaments={tournamentsRes.data ?? []}
    />
  )
}

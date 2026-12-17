import { requireSession } from '@/utils/auth'
import { createClient } from '@/utils/supabase/server'
import AthletePortalClient from '@/components/AthletePortalClient'

export const dynamic = 'force-dynamic'

export default async function AthletePortalPage() {
  const [session, supabase] = await Promise.all([requireSession(), createClient()])
  const [pengkabRes, appRes] = await Promise.all([
    supabase.from('pengkab_settings').select('org_name, logo_url').eq('id', 1).maybeSingle(),
    supabase.from('app_settings').select('logo_url').eq('id', 1).maybeSingle(),
  ])

  return (
    <AthletePortalClient
      userId={session.userId}
      defaultFullName={session.profile.full_name}
      orgName={pengkabRes.data?.org_name ?? 'Pengurus Kabupaten PBSI Pohuwato'}
      orgLogoUrl={pengkabRes.data?.logo_url ?? appRes.data?.logo_url ?? null}
    />
  )
}

import { requireSession } from '@/utils/auth'
import { createClient } from '@/utils/supabase/server'
import TransferPortalClient from '@/components/TransferPortalClient'

export const dynamic = 'force-dynamic'

export default async function TransferPortalPage() {
  const [session, supabase] = await Promise.all([requireSession(), createClient()])
  const [pengkabRes, appRes, officialsRes] = await Promise.all([
    supabase
      .from('pengkab_settings')
      .select('org_name, address, email, whatsapp, logo_url')
      .eq('id', 1)
      .maybeSingle(),
    supabase.from('app_settings').select('logo_url').eq('id', 1).maybeSingle(),
    supabase
      .from('pengkab_officials')
      .select('full_name, position_title')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ])

  const officials = officialsRes.data ?? []
  const ketua =
    officials.find((o) => o.position_title.toLowerCase().includes('ketua'))?.full_name ??
    'Ketua Umum Pengkab PBSI Pohuwato'
  const sekretaris =
    officials.find((o) => o.position_title.toLowerCase().includes('sekretaris'))?.full_name ??
    'Sekretaris Umum Pengkab PBSI Pohuwato'

  return (
    <TransferPortalClient
      userId={session.userId}
      role={session.role}
      userClubId={session.profile.club_id}
      orgMeta={{
        orgName: pengkabRes.data?.org_name ?? 'Pengurus Kabupaten PBSI Pohuwato',
        orgAddress: pengkabRes.data?.address ?? null,
        orgEmail: pengkabRes.data?.email ?? null,
        orgWhatsapp: pengkabRes.data?.whatsapp ?? null,
        orgLogoUrl: pengkabRes.data?.logo_url ?? appRes.data?.logo_url ?? null,
        chairpersonName: ketua,
        secretaryName: sekretaris,
      }}
    />
  )
}

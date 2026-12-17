import { redirect } from 'next/navigation'
import { getSession } from '@/utils/auth'
import { createClient } from '@/utils/supabase/server'
import RolePickerClient from '@/components/RolePickerClient'

export const dynamic = 'force-dynamic'

export default async function PilihPeranPage() {
  const session = await getSession()
  if (!session) {
    redirect('/login')
  }

  // Jika akun hanya punya 1 peran, langsung masuk ke beranda portal tanpa perlu memilih
  if (session.roles.length <= 1) {
    redirect('/portal')
  }

  const supabase = await createClient()
  const [pengkabRes, appRes] = await Promise.all([
    supabase
      .from('pengkab_settings')
      .select('org_name, short_name, logo_url, tournament_app_url')
      .eq('id', 1)
      .maybeSingle(),
    supabase.from('app_settings').select('logo_url').eq('id', 1).maybeSingle(),
  ])

  return (
    <RolePickerClient
      fullName={session.profile.full_name}
      email={session.email}
      avatarUrl={session.profile.avatar_url}
      roles={session.roles}
      activeRole={session.role}
      orgName={pengkabRes.data?.short_name ?? 'Pengkab PBSI Pohuwato'}
      logoUrl={pengkabRes.data?.logo_url ?? appRes.data?.logo_url ?? null}
      tournamentAppUrl={
        pengkabRes.data?.tournament_app_url ?? 'https://turnamen-pbsipohuwato.vercel.app'
      }
    />
  )
}

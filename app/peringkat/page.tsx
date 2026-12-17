import { createClient } from '@/utils/supabase/server'
import RankingsClient, { type RankingRow } from '@/components/RankingsClient'

export const dynamic = 'force-dynamic'

export default async function RankingsPage() {
  const supabase = await createClient()

  const [rankingsRes, pengkabRes] = await Promise.all([
    supabase.rpc('get_pohuwato_rankings'),
    supabase
      .from('pengkab_settings')
      .select('org_name, short_name, tournament_app_url')
      .eq('id', 1)
      .maybeSingle(),
  ])

  const rows: RankingRow[] = Array.isArray(rankingsRes.data)
    ? (rankingsRes.data as RankingRow[])
    : []

  return (
    <RankingsClient
      rows={rows}
      orgName={pengkabRes.data?.org_name ?? 'Pengurus Kabupaten PBSI Pohuwato'}
      shortName={pengkabRes.data?.short_name ?? 'Pengkab PBSI Pohuwato'}
      tournamentAppUrl={
        pengkabRes.data?.tournament_app_url ?? 'https://turnamen-pbsipohuwato.vercel.app'
      }
    />
  )
}

import type { Metadata } from 'next'
import { createClient } from '@/utils/supabase/server'
import GuidePageClient from '@/components/GuidePageClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Pusat Panduan Resmi — Pengkab PBSI Pohuwato',
  description:
    'Panduan lengkap penggunaan Website Resmi & Portal Pengkab PBSI Pohuwato serta Aplikasi Badminton Planner untuk Publik, Atlet, Admin PB, Wasit, Admin Turnamen, dan Admin Pengkab.',
}

export default async function GuidePage() {
  const supabase = await createClient()
  const { data: settings } = await supabase
    .from('pengkab_settings')
    .select('org_name, short_name, tournament_app_url, whatsapp')
    .eq('id', 1)
    .maybeSingle()

  return (
    <GuidePageClient
      orgName={settings?.org_name ?? 'Pengurus Kabupaten PBSI Pohuwato'}
      shortName={settings?.short_name ?? 'Pengkab PBSI Pohuwato'}
      tournamentAppUrl={
        settings?.tournament_app_url ?? 'https://turnamen-pbsipohuwato.vercel.app'
      }
      adminWhatsapp={settings?.whatsapp ?? null}
    />
  )
}

import { requireSession, roleLabel } from '@/utils/auth'
import { createClient } from '@/utils/supabase/server'
import PortalShell, { type PortalNavItem } from '@/components/PortalShell'

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession()
  const supabase = await createClient()

  const [pengkabRes, appRes] = await Promise.all([
    supabase
      .from('pengkab_settings')
      .select('short_name, logo_url, tournament_app_url')
      .eq('id', 1)
      .maybeSingle(),
    supabase.from('app_settings').select('logo_url').eq('id', 1).maybeSingle(),
  ])

  const orgName = pengkabRes.data?.short_name ?? 'Pengkab PBSI Pohuwato'
  const logoUrl = pengkabRes.data?.logo_url ?? appRes.data?.logo_url ?? null
  const tournamentAppUrl =
    pengkabRes.data?.tournament_app_url ?? 'https://turnamen-pbsipohuwato.vercel.app'

  const items: PortalNavItem[] = [
    {
      href: '/portal',
      label: 'Beranda Portal',
      shortLabel: 'Beranda',
      icon: '🏠',
      primaryMobile: true,
    },
  ]

  if (session.role === 'athlete') {
    items.push({
      href: '/portal/atlet',
      label: 'Data & Sinkronisasi Atlet',
      shortLabel: 'Data Atlet',
      icon: '🪪',
      primaryMobile: true,
    })
    items.push({
      href: '/portal/mutasi',
      label: 'Permohonan Mutasi PB',
      shortLabel: 'Mutasi PB',
      icon: '🔄',
    })
  } else if (session.role === 'club_admin') {
    items.push({
      href: '/portal/pb',
      label: 'Kelola PB & Anggota',
      shortLabel: 'PB Saya',
      icon: '🏢',
      primaryMobile: true,
    })
    items.push({
      href: '/portal/mutasi',
      label: 'Persetujuan Mutasi PB',
      shortLabel: 'Mutasi PB',
      icon: '🔄',
    })
  } else if (session.role === 'super_admin') {
    items.push({
      href: '/portal/pengkab',
      label: 'Manajemen Pengkab',
      shortLabel: 'Pengkab',
      icon: '🏛️',
      primaryMobile: true,
    })
    items.push({
      href: '/portal/pb',
      label: 'Direktori & Kelola PB',
      shortLabel: 'Data PB',
      icon: '🏢',
    })
    items.push({
      href: '/portal/master-atlet',
      label: 'Manajemen Atlet',
      shortLabel: 'Data Atlet',
      icon: '🏸',
    })
    items.push({
      href: '/portal/mutasi',
      label: 'Validasi Mutasi PB',
      shortLabel: 'Mutasi PB',
      icon: '🔄',
    })
  }

  items.push({
    href: '/portal/chat',
    label: 'Ruang Ngobrol',
    shortLabel: 'Ngobrol',
    icon: '💬',
    primaryMobile: true,
  })

  items.push({
    href: '/portal/profil',
    label: 'Profil & Password',
    shortLabel: 'Profil',
    icon: '⚙️',
  })

  return (
    <PortalShell
      role={session.role}
      roles={session.roles}
      roleText={roleLabel(session.role)}
      userName={session.profile.full_name}
      avatarUrl={session.profile.avatar_url}
      email={session.email}
      orgName={orgName}
      logoUrl={logoUrl}
      tournamentAppUrl={tournamentAppUrl}
      items={items}
    >
      {children}
    </PortalShell>
  )
}

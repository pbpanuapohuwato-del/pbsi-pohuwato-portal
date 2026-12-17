import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import type { AppRole, Tables } from '@/utils/database.types'

export type PortalSession = {
  userId: string
  email: string
  role: AppRole
  profile: Tables<'profiles'>
}

export async function getSession(): Promise<PortalSession | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile) return null

  return {
    userId: user.id,
    email: user.email ?? '',
    role: profile.role,
    profile,
  }
}

export async function requireSession(): Promise<PortalSession> {
  const session = await getSession()
  if (!session) redirect('/login')
  return session
}

export async function requireRoles(allowed: AppRole[]): Promise<PortalSession> {
  const session = await requireSession()
  if (!allowed.includes(session.role)) {
    redirect('/portal')
  }
  return session
}

export function roleLabel(role: AppRole | string): string {
  switch (role) {
    case 'super_admin':
      return 'Admin Pengkab PBSI'
    case 'tournament_admin':
      return 'Admin Turnamen'
    case 'club_admin':
      return 'Admin PB'
    case 'referee':
      return 'Wasit'
    case 'athlete':
      return 'Atlet'
    default:
      return role
  }
}

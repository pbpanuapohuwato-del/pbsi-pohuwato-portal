import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import type { AppRole, Tables } from '@/utils/database.types'
import {
  ALL_APP_ROLES,
  PORTAL_ACTIVE_ROLE_COOKIE,
  PORTAL_NATIVE_ROLES,
  normalizeAppRoles,
} from '@/utils/roleMeta'

export type PortalSession = {
  userId: string
  email: string
  /** Peran aktif saat ini di Portal (diverifikasi terhadap profiles.roles). */
  role: AppRole
  /** Peran utama default pada profiles.role. */
  primaryRole: AppRole
  /** Seluruh peran yang dimiliki akun ini (multi-role). */
  roles: AppRole[]
  hasExplicitActiveRole: boolean
  profile: Tables<'profiles'>
}

function toAppRole(value: string | null | undefined): AppRole {
  return ALL_APP_ROLES.includes(value as AppRole) ? (value as AppRole) : 'athlete'
}

export async function getSession(): Promise<PortalSession | null> {
  const [supabase, cookieStore] = await Promise.all([createClient(), cookies()])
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

  const primaryRole = toAppRole(profile.role)
  const roles = normalizeAppRoles(primaryRole, profile.roles)
  const cookieRaw = cookieStore.get(PORTAL_ACTIVE_ROLE_COOKIE)?.value
  const hasExplicitActiveRole = Boolean(
    cookieRaw && roles.includes(cookieRaw as AppRole)
  )

  const nativeRoles = roles.filter((r) => PORTAL_NATIVE_ROLES.includes(r))
  const fallbackRole: AppRole = PORTAL_NATIVE_ROLES.includes(primaryRole)
    ? primaryRole
    : nativeRoles[0] ?? roles[0]

  const activeRole: AppRole = hasExplicitActiveRole
    ? (cookieRaw as AppRole)
    : fallbackRole

  return {
    userId: user.id,
    email: user.email ?? '',
    role: activeRole,
    primaryRole,
    roles,
    hasExplicitActiveRole,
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
  const hasAccess = session.roles.some((r) => allowed.includes(r))
  if (!hasAccess) {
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

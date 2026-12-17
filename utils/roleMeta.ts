import type { AppRole } from '@/utils/database.types'

export const PORTAL_ACTIVE_ROLE_COOKIE = 'pbsi_portal_active_role'

export const ALL_APP_ROLES: readonly AppRole[] = [
  'super_admin',
  'tournament_admin',
  'club_admin',
  'referee',
  'athlete',
]

export const PORTAL_NATIVE_ROLES: readonly AppRole[] = [
  'super_admin',
  'club_admin',
  'athlete',
]

export type PortalRoleMeta = {
  role: AppRole
  label: string
  shortLabel: string
  icon: string
  description: string
  isPortalNative: boolean
  tournamentPath: string
}

export const PORTAL_ROLE_META: Record<AppRole, PortalRoleMeta> = {
  super_admin: {
    role: 'super_admin',
    label: 'Admin Pengkab PBSI',
    shortLabel: 'Pengkab PBSI',
    icon: '🏛️',
    description: 'Kelola profil Pengkab, pengurus, berita, master PB, master atlet & validasi mutasi.',
    isPortalNative: true,
    tournamentPath: '/dashboard/super-admin',
  },
  club_admin: {
    role: 'club_admin',
    label: 'Admin PB / Klub',
    shortLabel: 'Admin PB',
    icon: '🏢',
    description: 'Kelola profil & pengurus PB, admin pendamping PB, daftar atlet, dan persetujuan mutasi.',
    isPortalNative: true,
    tournamentPath: '/dashboard/club-admin',
  },
  athlete: {
    role: 'athlete',
    label: 'Atlet',
    shortLabel: 'Atlet',
    icon: '🏸',
    description: 'Sinkronisasi ID PBSI & NIK, cetak e-KTA digital, pembaruan berkas & ajukan mutasi PB.',
    isPortalNative: true,
    tournamentPath: '/dashboard/athlete',
  },
  tournament_admin: {
    role: 'tournament_admin',
    label: 'Admin Turnamen',
    shortLabel: 'Panitia Turnamen',
    icon: '🏆',
    description: 'Kelola turnamen, verifikasi peserta, draw bagan & jadwal di aplikasi Badminton Planner.',
    isPortalNative: false,
    tournamentPath: '/dashboard/tournament-admin',
  },
  referee: {
    role: 'referee',
    label: 'Wasit / Umpire',
    shortLabel: 'Wasit',
    icon: '⚖️',
    description: 'Pimpin pertandingan lapangan & live score di aplikasi Badminton Planner.',
    isPortalNative: false,
    tournamentPath: '/dashboard/referee',
  },
}

export function normalizeAppRoles(
  primaryRole: string | null | undefined,
  rawRoles: readonly (string | null | undefined)[] | null | undefined
): AppRole[] {
  const seen = new Set<AppRole>()

  const addIfValid = (v: string | null | undefined) => {
    if (v && ALL_APP_ROLES.includes(v as AppRole)) {
      seen.add(v as AppRole)
    }
  }

  for (const r of rawRoles ?? []) {
    addIfValid(r)
  }
  addIfValid(primaryRole)

  if (seen.size === 0) return ['athlete']
  return ALL_APP_ROLES.filter((r) => seen.has(r))
}

export function setPortalActiveRoleCookieClient(role: AppRole | null) {
  if (typeof document === 'undefined') return
  if (!role) {
    document.cookie = `${PORTAL_ACTIVE_ROLE_COOKIE}=; path=/; max-age=0; SameSite=Lax`
    return
  }
  document.cookie = `${PORTAL_ACTIVE_ROLE_COOKIE}=${encodeURIComponent(role)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`
}

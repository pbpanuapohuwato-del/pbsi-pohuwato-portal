'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import type { AppRole } from '@/utils/database.types'
import { PORTAL_ROLE_META, setPortalActiveRoleCookieClient } from '@/utils/roleMeta'
import ThemeToggle from '@/components/ThemeToggle'

export type PortalNavItem = {
  href: string
  label: string
  shortLabel: string
  icon: string
  primaryMobile?: boolean
}

export default function PortalShell({
  role,
  roles,
  roleText,
  userName,
  avatarUrl,
  email,
  orgName,
  logoUrl,
  tournamentAppUrl,
  items,
  children,
}: {
  role: AppRole
  roles: AppRole[]
  roleText: string
  userName: string
  avatarUrl: string | null
  email: string
  orgName: string
  logoUrl: string | null
  tournamentAppUrl: string
  items: PortalNavItem[]
  children: React.ReactNode
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const desktopMenuRef = useRef<HTMLDivElement | null>(null)
  const mobileMenuRef = useRef<HTMLDivElement | null>(null)
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  // Tutup popover profil saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!profileMenuOpen) return
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        desktopMenuRef.current?.contains(target) ||
        mobileMenuRef.current?.contains(target)
      ) {
        return
      }
      setProfileMenuOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [profileMenuOpen])

  // Auto-logout setelah 30 menit tanpa aktivitas (termasuk saat perangkat sleep/bangun)
  useEffect(() => {
    const IDLE_MS = 30 * 60 * 1000
    const STORAGE_KEY = 'pbsi_portal_last_activity'
    let timer: ReturnType<typeof setTimeout>
    let signedOut = false

    const doIdleLogout = () => {
      if (signedOut) return
      signedOut = true
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // ignore
      }
      void supabase.auth.signOut().then(() => {
        router.push('/login?reason=idle')
        router.refresh()
      })
    }

    const recordActivity = () => {
      try {
        localStorage.setItem(STORAGE_KEY, String(Date.now()))
      } catch {
        // ignore
      }
      clearTimeout(timer)
      timer = setTimeout(doIdleLogout, IDLE_MS)
    }

    const checkElapsed = () => {
      try {
        const last = Number(localStorage.getItem(STORAGE_KEY) || '0')
        if (last > 0 && Date.now() - last >= IDLE_MS) {
          doIdleLogout()
          return
        }
      } catch {
        // ignore
      }
      recordActivity()
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkElapsed()
      }
    }

    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach((ev) => window.addEventListener(ev, recordActivity, { passive: true }))
    document.addEventListener('visibilitychange', handleVisibility)
    recordActivity()

    return () => {
      clearTimeout(timer)
      events.forEach((ev) => window.removeEventListener(ev, recordActivity))
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [supabase, router])

  const initial = (userName || email || '?').trim().charAt(0).toUpperCase()

  const isActive = (href: string) => {
    if (href === '/portal') return pathname === '/portal'
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  const navigate = (href: string) => {
    setMoreOpen(false)
    setProfileMenuOpen(false)
    router.push(href)
  }

  const handleSwitchPortalRole = (targetRole: AppRole) => {
    setProfileMenuOpen(false)
    setMoreOpen(false)
    setPortalActiveRoleCookieClient(targetRole)
    router.push('/portal')
    router.refresh()
  }

  const handleLogout = async () => {
    setMoreOpen(false)
    setProfileMenuOpen(false)
    setPortalActiveRoleCookieClient(null)
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const effectiveRoles = roles.length > 0 ? roles : [role]
  const hasMultiRole = effectiveRoles.length > 1
  const baseTournamentUrl = tournamentAppUrl.replace(/\/$/, '')

  const renderProfileMenuContent = () => (
    <div className="space-y-2.5 text-slate-900 dark:text-slate-100">
      <div className="pb-2.5 border-b border-slate-200 dark:border-slate-700">
        <p className="text-xs font-extrabold truncate">{userName || email}</p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{email}</p>
        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 px-2 py-0.5 text-[10px] font-bold text-[#0f2557] dark:text-blue-200">
          {PORTAL_ROLE_META[role]?.icon ?? '👤'} Aktif: {roleText}
        </span>
      </div>

      {hasMultiRole && (
        <div className="space-y-1.5 pb-2.5 border-b border-slate-200 dark:border-slate-700">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            🔄 Berpindah Mode Akses
          </p>
          {effectiveRoles.map((r) => {
            const meta = PORTAL_ROLE_META[r]
            if (!meta.isPortalNative) {
              return (
                <a
                  key={r}
                  href={`${baseTournamentUrl}${meta.tournamentPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setProfileMenuOpen(false)}
                  className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span>{meta.icon}</span>
                    <span className="truncate">{meta.label}</span>
                  </span>
                  <span className="text-[10px] font-bold shrink-0">Turnamen ↗</span>
                </a>
              )
            }
            const isCurrent = role === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => handleSwitchPortalRole(r)}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-left transition ${
                  isCurrent
                    ? 'bg-[#0f2557] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span>{meta.icon}</span>
                  <span className="truncate">{meta.label}</span>
                </span>
                <span className="text-[10px] font-bold shrink-0">
                  {isCurrent ? '✓ Aktif' : 'Pindah →'}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div className="space-y-1">
        <button
          type="button"
          onClick={() => navigate('/portal/profil')}
          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left"
        >
          <span>⚙️</span>
          <span>Profil &amp; Password</span>
        </button>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 transition text-left"
        >
          <span>🚪</span>
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </div>
  )

  const primaryMobile = items.filter((i) => i.primaryMobile).slice(0, 3)

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between bg-[#0f2557] text-white sticky top-0 h-screen p-5">
        <div className="space-y-5 overflow-y-auto flex-1 min-h-0 pr-1">
          <div>
            <Link href="/" className="flex items-center gap-2.5 group">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={orgName}
                  className="w-9 h-9 rounded-xl object-cover bg-white shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-xs font-extrabold shrink-0">
                  PBSI
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-extrabold tracking-tight leading-snug group-hover:text-amber-300 transition truncate">
                  {orgName}
                </p>
                <p className="text-[10px] text-blue-200 truncate">Portal Anggota &amp; Pengkab</p>
              </div>
            </Link>

            <div ref={desktopMenuRef} className="relative mt-4">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="w-full flex items-center gap-3 rounded-xl bg-white/10 hover:bg-white/15 p-2.5 text-left transition"
                title={hasMultiRole ? 'Profil & Ganti Peran' : 'Menu Profil Akun'}
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={userName}
                    className="w-9 h-9 rounded-full object-cover border border-white/30 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-extrabold shrink-0">
                    {initial}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">{userName || email}</p>
                  <p className="text-[10px] text-blue-200 truncate">
                    {roleText} {hasMultiRole ? `• ${effectiveRoles.length} Peran ▾` : '• Profil ▾'}
                  </p>
                </div>
              </button>

              {profileMenuOpen && (
                <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-2xl">
                  {renderProfileMenuContent()}
                </div>
              )}
            </div>
          </div>

          <nav className="space-y-1">
            {items.map((item) => {
              const active = isActive(item.href)
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition text-left ${
                    active
                      ? 'bg-white text-[#0f2557] shadow-sm'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="text-base leading-none">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="pt-3 border-t border-white/15 space-y-1 text-xs">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-blue-200 hover:bg-white/10 hover:text-white transition"
            >
              <span>🌐</span>
              <span>Website Publik</span>
            </Link>
            <Link
              href="/peringkat"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-blue-200 hover:bg-white/10 hover:text-white transition"
            >
              <span>🏅</span>
              <span>Peringkat Atlet &amp; PB</span>
            </Link>
            <Link
              href="/panduan"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-blue-200 hover:bg-white/10 hover:text-white transition"
            >
              <span>📖</span>
              <span>Pusat Panduan</span>
            </Link>
            <a
              href={tournamentAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-amber-300 hover:bg-white/10 transition"
            >
              <span>🏆</span>
              <span>Aplikasi Turnamen ↗</span>
            </a>
          </div>
        </div>

        <div className="border-t border-white/15 pt-4 flex items-center gap-2">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => void handleLogout()}
            data-role={role}
            className="flex-1 rounded-lg bg-red-600/80 hover:bg-red-500 px-3 py-1.5 text-xs font-bold text-white transition"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 bg-[#0f2557] text-white px-4 py-3 flex items-center justify-between gap-2 shadow">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={orgName} className="w-7 h-7 rounded-lg object-cover bg-white shrink-0" />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">
              PBSI
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-extrabold truncate">{orgName}</p>
            <p className="text-[10px] text-blue-200 truncate">{roleText}</p>
          </div>
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle compact />
          <div ref={mobileMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="relative rounded-full"
              title={hasMultiRole ? 'Profil & Ganti Peran' : 'Menu Profil Akun'}
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={userName}
                  className="w-8 h-8 rounded-full object-cover border border-white/40"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-extrabold">
                  {initial}
                </div>
              )}
              {hasMultiRole && (
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black flex items-center justify-center border border-[#0f2557]"
                  title={`${effectiveRoles.length} mode akses`}
                >
                  {effectiveRoles.length}
                </span>
              )}
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 z-50 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 shadow-2xl">
                {renderProfileMenuContent()}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-24 md:pb-8">{children}</main>

      {/* Bottom Nav Mobile */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 shadow-lg">
        {primaryMobile.map((item) => {
          const active = isActive(item.href)
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => navigate(item.href)}
              className={`flex flex-col items-center justify-center py-2 px-1 text-[11px] font-semibold transition ${
                active
                  ? 'text-[#0f2557] dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className="text-lg leading-none mb-1">{item.icon}</span>
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center py-2 px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
        >
          <span className="text-lg leading-none mb-1">☰</span>
          <span>Lainnya</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {moreOpen && (
        <div
          onClick={() => setMoreOpen(false)}
          className="md:hidden fixed inset-0 z-50 bg-black/60 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-2xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 p-5 space-y-3 max-h-[82vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">Menu Portal</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{email}</p>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg bg-slate-200 dark:bg-slate-800 px-3 py-1 text-xs font-semibold"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-1.5">
              {items.map((item) => {
                const active = isActive(item.href)
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-left ${
                      active
                        ? 'bg-[#0f2557] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>

            {hasMultiRole && (
              <div className="rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f2557] dark:text-blue-300">
                  🔄 Ganti Mode Akses ({effectiveRoles.length} Peran)
                </p>
                <div className="space-y-1.5">
                  {effectiveRoles.map((r) => {
                    const meta = PORTAL_ROLE_META[r]
                    if (!meta.isPortalNative) {
                      return (
                        <a
                          key={r}
                          href={`${baseTournamentUrl}${meta.tournamentPath}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMoreOpen(false)}
                          className="w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200"
                        >
                          <span className="flex items-center gap-2">
                            <span>{meta.icon}</span>
                            <span>{meta.label}</span>
                          </span>
                          <span className="text-[10px] font-bold">Turnamen ↗</span>
                        </a>
                      )
                    }
                    const isCurrent = role === r
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleSwitchPortalRole(r)}
                        className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-left ${
                          isCurrent
                            ? 'bg-[#0f2557] text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{meta.icon}</span>
                          <span>{meta.label}</span>
                        </span>
                        <span className="text-[10px] font-bold">
                          {isCurrent ? '✓ Aktif' : 'Pindah →'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Link
                href="/"
                onClick={() => setMoreOpen(false)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 py-2.5 text-center text-xs font-semibold"
              >
                🌐 Publik
              </Link>
              <Link
                href="/panduan"
                onClick={() => setMoreOpen(false)}
                className="rounded-xl bg-blue-100 dark:bg-blue-500/20 text-[#0f2557] dark:text-blue-300 py-2.5 text-center text-xs font-semibold"
              >
                📖 Panduan
              </Link>
              <a
                href={tournamentAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 py-2.5 text-center text-xs font-semibold"
              >
                🏆 Turnamen ↗
              </a>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full rounded-xl bg-red-600 text-white py-2.5 text-xs font-bold"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

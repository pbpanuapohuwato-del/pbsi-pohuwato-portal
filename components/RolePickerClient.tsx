'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { AppRole } from '@/utils/database.types'
import { createClient } from '@/utils/supabase/client'
import { PORTAL_ROLE_META, setPortalActiveRoleCookieClient } from '@/utils/roleMeta'
import ThemeToggle from '@/components/ThemeToggle'

export default function RolePickerClient({
  fullName,
  email,
  avatarUrl,
  roles,
  activeRole,
  orgName,
  logoUrl,
  tournamentAppUrl,
}: {
  fullName: string
  email: string
  avatarUrl: string | null
  roles: AppRole[]
  activeRole: AppRole
  orgName: string
  logoUrl: string | null
  tournamentAppUrl: string
}) {
  const [enteringRole, setEnteringRole] = useState<AppRole | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const initial = (fullName || email || '?').trim().charAt(0).toUpperCase()
  const baseTournamentUrl = tournamentAppUrl.replace(/\/$/, '')

  const handleChoosePortalRole = (role: AppRole) => {
    setEnteringRole(role)
    setPortalActiveRoleCookieClient(role)
    router.push('/portal')
    router.refresh()
  }

  const handleLogout = async () => {
    setPortalActiveRoleCookieClient(null)
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const portalRoles = roles.filter((r) => PORTAL_ROLE_META[r].isPortalNative)
  const tournamentOnlyRoles = roles.filter((r) => !PORTAL_ROLE_META[r].isPortalNative)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-3xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 min-w-0 group">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={orgName}
                className="w-11 h-11 rounded-xl object-cover bg-white shadow shrink-0 border border-slate-200 dark:border-slate-800"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-[#0f2557] text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                PBSI
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f2557] dark:text-blue-400">
                Multi-Akses Akun Portal
              </p>
              <h1 className="text-base sm:text-lg font-extrabold truncate group-hover:text-[#0f2557] dark:group-hover:text-blue-300 transition">
                {orgName}
              </h1>
            </div>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg bg-red-600/15 border border-red-500/30 px-3 py-1.5 text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-600/25 transition"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* Kartu Pilih Peran */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 shadow-lg space-y-6">
          <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#0f2557]/30 dark:border-blue-400/50 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#0f2557] text-white flex items-center justify-center text-xl font-extrabold shrink-0">
                {initial}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">Selamat datang kembali,</p>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {fullName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{email}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-3 py-1 text-xs font-bold text-[#0f2557] dark:text-blue-300">
              🔑 {roles.length} Mode Akses
            </span>
          </div>

          {portalRoles.length > 0 && (
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-1">
                Pilih Mode Akses di Portal Pengkab PBSI
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Anda dapat berpindah mode kapan saja melalui <strong>foto profil</strong> tanpa
                perlu logout.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {portalRoles.map((r) => {
                  const meta = PORTAL_ROLE_META[r]
                  const isLast = activeRole === r
                  const isEntering = enteringRole === r
                  return (
                    <button
                      key={r}
                      type="button"
                      disabled={enteringRole !== null}
                      onClick={() => handleChoosePortalRole(r)}
                      className="group text-left rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-[#0f2557] dark:hover:border-blue-400 hover:bg-blue-50/60 dark:hover:bg-blue-500/10 p-4 transition-all disabled:opacity-60"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl shrink-0 group-hover:scale-105 transition-transform">
                          {meta.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                              {meta.label}
                            </span>
                            {isLast && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">
                                Terakhir
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                            {meta.description}
                          </p>
                          <div className="mt-3 text-xs font-bold text-[#0f2557] dark:text-blue-400">
                            {isEntering ? 'Membuka portal...' : 'Masuk ke Mode Ini →'}
                          </div>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {tournamentOnlyRoles.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-3">
                🏆 Peran Turnamen (Aplikasi Badminton Planner)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tournamentOnlyRoles.map((r) => {
                  const meta = PORTAL_ROLE_META[r]
                  return (
                    <a
                      key={r}
                      href={`${baseTournamentUrl}${meta.tournamentPath}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start gap-3 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 hover:border-amber-400 p-3.5 transition"
                    >
                      <span className="text-2xl shrink-0">{meta.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {meta.label} ↗
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          {meta.description}
                        </p>
                      </div>
                    </a>
                  )
                })}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <Link
              href="/"
              className="font-semibold text-slate-500 hover:text-[#0f2557] dark:hover:text-blue-400 transition"
            >
              ← Kembali ke Website Publik
            </Link>
            <button
              type="button"
              onClick={() => handleChoosePortalRole(portalRoles[0] ?? activeRole)}
              className="font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
            >
              Lanjut ke Beranda Portal →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

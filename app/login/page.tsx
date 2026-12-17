'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { setPortalActiveRoleCookieClient } from '@/utils/roleMeta'
import ThemeToggle from '@/components/ThemeToggle'

type AuthTab = 'login' | 'register_athlete' | 'register_pb' | 'forgot'

async function fetchPortalMeta(supabase: ReturnType<typeof createClient>) {
  const [pengkabRes, appRes] = await Promise.all([
    supabase
      .from('pengkab_settings')
      .select('org_name, short_name, logo_url, whatsapp')
      .eq('id', 1)
      .maybeSingle(),
    supabase
      .from('app_settings')
      .select('logo_url, admin_whatsapp')
      .eq('id', 1)
      .maybeSingle(),
  ])
  return {
    orgName: pengkabRes.data?.org_name ?? 'Pengurus Kabupaten PBSI Pohuwato',
    shortName: pengkabRes.data?.short_name ?? 'Pengkab PBSI Pohuwato',
    logoUrl: pengkabRes.data?.logo_url ?? appRes.data?.logo_url ?? '',
    adminWhatsapp: pengkabRes.data?.whatsapp ?? appRes.data?.admin_whatsapp ?? '',
  }
}

function normalizeWaNumber(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8')) return `62${digits}`
  return digits
}

function LoginInner() {
  const searchParams = useSearchParams()
  const initialTabParam = searchParams.get('tab')
  const isIdleLogout = searchParams.get('reason') === 'idle'
  const initialTab: AuthTab =
    initialTabParam === 'register_athlete' ||
    initialTabParam === 'register_pb' ||
    initialTabParam === 'forgot'
      ? initialTabParam
      : 'login'

  const [tab, setTab] = useState<AuthTab>(initialTab)
  const [orgName, setOrgName] = useState('Pengurus Kabupaten PBSI Pohuwato')
  const [logoUrl, setLogoUrl] = useState('')
  const [adminWhatsapp, setAdminWhatsapp] = useState('')

  // Form states
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [clubName, setClubName] = useState('')
  const [clubPbsiId, setClubPbsiId] = useState('')

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [waNoticeUrl, setWaNoticeUrl] = useState('')

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    let active = true
    void fetchPortalMeta(supabase).then((meta) => {
      if (!active) return
      setOrgName(meta.orgName)
      setLogoUrl(meta.logoUrl)
      setAdminWhatsapp(meta.adminWhatsapp)
    })
    return () => {
      active = false
    }
  }, [supabase])

  const resetMessages = () => {
    setErrorMsg('')
    setSuccessMsg('')
    setWaNoticeUrl('')
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    resetMessages()
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setErrorMsg(`Gagal masuk: ${error.message}`)
      setLoading(false)
      return
    }

    setPortalActiveRoleCookieClient(null)
    router.push('/pilih-peran')
    router.refresh()
  }

  const handleRegisterAthlete = async (e: React.FormEvent) => {
    e.preventDefault()
    resetMessages()

    if (!fullName.trim()) {
      setErrorMsg('Nama lengkap wajib diisi.')
      return
    }
    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.')
      return
    }

    setLoading(true)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/portal/atlet`,
        data: {
          account_type: 'athlete',
          full_name: fullName.trim(),
          phone: phone.trim() || null,
        },
      },
    })

    setLoading(false)
    if (error) {
      setErrorMsg(`Pendaftaran atlet gagal: ${error.message}`)
      return
    }

    if (data.session) {
      router.push('/portal/atlet')
      router.refresh()
      return
    }

    setSuccessMsg(
      'Akun atlet berhasil didaftarkan! Silakan cek inbox / spam email Anda untuk konfirmasi, lalu masuk kembali untuk sinkronisasi ID PBSI & NIK.'
    )
    setTab('login')
  }

  const handleRegisterPb = async (e: React.FormEvent) => {
    e.preventDefault()
    resetMessages()

    if (!clubName.trim() || !fullName.trim() || !phone.trim()) {
      setErrorMsg('Nama PB, Nama Official/Ketua, dan Nomor WhatsApp wajib diisi.')
      return
    }
    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/portal/pb`,
        data: {
          account_type: 'club_admin',
          club_scope: 'pohuwato_member',
          origin_region: 'Kab. Pohuwato',
          full_name: fullName.trim(),
          phone: phone.trim(),
          club_name: clubName.trim(),
          club_pbsi_id: clubPbsiId.trim() || null,
        },
      },
    })

    setLoading(false)
    if (error) {
      setErrorMsg(`Pendaftaran akun PB gagal: ${error.message}`)
      return
    }

    const waDigits = normalizeWaNumber(adminWhatsapp)
    if (waDigits) {
      const text = encodeURIComponent(
        `Halo Admin Pengkab PBSI Pohuwato,\n\nKami telah mendaftarkan Akun PB baru melalui Portal Resmi PBSI Pohuwato:\n- Nama PB: ${clubName.trim()}\n- ID PBSI PB: ${clubPbsiId.trim() || '-'}\n- Nama Official: ${fullName.trim()}\n- Email: ${email.trim()}\n- No. WA: ${phone.trim()}\n\nMohon bantuannya untuk verifikasi dan aktivasi akun PB kami. Terima kasih.`
      )
      setWaNoticeUrl(`https://wa.me/${waDigits}?text=${text}`)
    }

    setSuccessMsg(
      'Pendaftaran Akun PB berhasil dikirim! Cek email Anda untuk verifikasi, dan tunggu persetujuan dari Admin Pengkab PBSI Pohuwato.'
    )
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    resetMessages()
    if (!email.trim()) {
      setErrorMsg('Masukkan email akun Anda.')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)

    if (error) {
      setErrorMsg(`Gagal mengirim tautan reset password: ${error.message}`)
      return
    }
    setSuccessMsg(
      'Tautan atur ulang password telah dikirim ke email Anda. Periksa inbox atau folder spam.'
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <header className="px-4 sm:px-6 h-14 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <Link href="/" className="text-xs sm:text-sm font-bold text-[#0f2557] dark:text-blue-400">
          ← Kembali ke Beranda
        </Link>
        <ThemeToggle compact />
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={orgName}
                className="w-14 h-14 mx-auto rounded-2xl object-cover bg-white border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0f2557] text-white font-extrabold flex items-center justify-center">
                PBSI
              </div>
            )}
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">{orgName}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Satu akun terintegrasi untuk Portal Pengkab PBSI &amp; Aplikasi Badminton Planner
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
            {(
              [
                { id: 'login', label: 'Masuk' },
                { id: 'register_athlete', label: 'Daftar Atlet' },
                { id: 'register_pb', label: 'Daftar PB' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  resetMessages()
                  setTab(item.id)
                }}
                className={`rounded-lg py-2 transition ${
                  tab === item.id
                    ? 'bg-[#0f2557] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isIdleLogout && !errorMsg && !successMsg && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/30 p-3 text-xs text-amber-900 dark:text-amber-200">
              ⏱️ Sesi login Anda berakhir otomatis karena tidak ada aktivitas selama 30 menit.
              Silakan masuk kembali.
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 p-3 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 p-3 text-xs text-emerald-800 dark:text-emerald-300 space-y-2">
              <p>{successMsg}</p>
              {waNoticeUrl && (
                <a
                  href={waNoticeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 font-semibold"
                >
                  📱 Konfirmasi Pendaftaran ke WA Pengkab
                </a>
              )}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    resetMessages()
                    setTab('forgot')
                  }}
                  className="text-xs font-semibold text-[#0f2557] dark:text-blue-400 hover:underline"
                >
                  Lupa password?
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white py-2.5 text-sm font-bold transition disabled:opacity-50"
              >
                {loading ? 'Memproses...' : 'Masuk ke Portal'}
              </button>
            </form>
          )}

          {tab === 'register_athlete' && (
            <form onSubmit={handleRegisterAthlete} className="space-y-3">
              <div className="rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 p-3 text-[11px] text-blue-900 dark:text-blue-200 leading-relaxed">
                Setelah konfirmasi email dan login, Anda akan diarahkan mengisi{' '}
                <strong>ID PBSI &amp; NIK</strong> untuk menarik data atlet yang sudah ada di PB
                atau mengajukan keanggotaan PB resmi.
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap Atlet *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Sesuai KTP / Kartu Pelajar"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Aktif *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="atlet@email.com"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 karakter"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ulangi Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white py-2.5 text-sm font-bold transition disabled:opacity-50"
              >
                {loading ? 'Mendaftarkan...' : 'Daftar Akun Atlet'}
              </button>
            </form>
          )}

          {tab === 'register_pb' && (
            <form onSubmit={handleRegisterPb} className="space-y-3">
              <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 p-3 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                Khusus pendaftaran <strong>PB Anggota Pengkab PBSI Pohuwato</strong> (domisili
                Kab. Pohuwato). Untuk <strong>PB Tamu / Luar Daerah</strong> peserta Turnamen Open,
                silakan mendaftar melalui aplikasi <strong>Badminton Planner</strong>.
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama PB / Klub *
                </label>
                <input
                  type="text"
                  required
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="Contoh: PB Panua"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ID PBSI PB (Opsional)
                  </label>
                  <input
                    type="text"
                    value={clubPbsiId}
                    onChange={(e) => setClubPbsiId(e.target.value)}
                    placeholder="Jika ada"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    No. WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Official / Penanggung Jawab *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap penanggung jawab PB"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Aktif *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="official@pb.com"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 karakter"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ulangi Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white py-2.5 text-sm font-bold transition disabled:opacity-50"
              >
                {loading ? 'Mendaftarkan PB...' : 'Daftar Akun PB'}
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-3.5">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Masukkan email akun yang terdaftar untuk menerima tautan atur ulang password.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Terdaftar
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white py-2.5 text-sm font-bold transition disabled:opacity-50"
              >
                {loading ? 'Mengirim...' : 'Kirim Tautan Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetMessages()
                  setTab('login')
                }}
                className="w-full text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                ← Kembali ke Masuk
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950" />}>
      <LoginInner />
    </Suspense>
  )
}

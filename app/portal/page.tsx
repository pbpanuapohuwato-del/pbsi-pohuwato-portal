import Link from 'next/link'
import { requireSession, roleLabel } from '@/utils/auth'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

export default async function PortalHomePage() {
  const session = await requireSession()
  const supabase = await createClient()

  let clubAdminClubIds: string[] = []
  if (session.role === 'club_admin') {
    const [ownedRes, managedRes] = await Promise.all([
      supabase.from('clubs').select('id').eq('admin_user_id', session.userId),
      supabase.from('club_managers').select('club_id').eq('user_id', session.userId),
    ])
    const set = new Set<string>()
    if (session.profile.club_id) set.add(session.profile.club_id)
    for (const c of ownedRes.data ?? []) set.add(c.id)
    for (const m of managedRes.data ?? []) set.add(m.club_id)
    clubAdminClubIds = Array.from(set)
  }

  const [myAthleteRes, pendingMembershipsRes, pendingTransfersRes, clubsCountRes, athletesCountRes] =
    await Promise.all([
      supabase.from('athletes').select('*').eq('user_id', session.userId).maybeSingle(),
      session.role === 'super_admin'
        ? supabase
            .from('athlete_membership_requests')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending_pengkab')
        : session.role === 'club_admin' && clubAdminClubIds.length > 0
          ? supabase
              .from('athlete_membership_requests')
              .select('id', { count: 'exact', head: true })
              .in('club_id', clubAdminClubIds)
              .eq('status', 'pending_club')
          : Promise.resolve({ count: 0 }),
      session.role === 'super_admin'
        ? supabase
            .from('athlete_transfer_requests')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending_pengkab')
        : session.role === 'club_admin' && clubAdminClubIds.length > 0
          ? supabase
              .from('athlete_transfer_requests')
              .select('id', { count: 'exact', head: true })
              .or(
                clubAdminClubIds
                  .map(
                    (cid) =>
                      `and(target_club_id.eq.${cid},status.eq.pending_target_club),and(origin_club_id.eq.${cid},status.eq.pending_origin_club)`
                  )
                  .join(',')
              )
          : Promise.resolve({ count: 0 }),
      supabase
        .from('clubs')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active')
        .eq('club_scope', 'pohuwato_member'),
      supabase
        .from('public_club_athletes')
        .select('id', { count: 'exact', head: true })
        .eq('club_scope', 'pohuwato_member')
        .eq('club_status', 'active'),
    ])

  const myAthlete = myAthleteRes.data
  const pendingMemCount = pendingMembershipsRes.count ?? 0
  const pendingTransCount = pendingTransfersRes.count ?? 0

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
      {/* Header Selamat Datang */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0f2557] to-[#1e3a8a] text-white p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold">
              {roleLabel(session.role)}
            </span>
            {session.roles.length > 1 && (
              <Link
                href="/pilih-peran"
                className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/30 transition"
              >
                🔄 Ganti Peran ({session.roles.length})
              </Link>
            )}
          </div>
          <h1 className="text-2xl font-extrabold mt-2">
            Selamat Datang, {session.profile.full_name}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {session.profile.club_name
              ? `Terdaftar di ${session.profile.club_name}`
              : 'Portal Resmi Pengurus Kabupaten PBSI Pohuwato'}
          </p>
        </div>
        <Link
          href="/portal/chat"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-4 py-2.5 text-xs font-extrabold transition shrink-0"
        >
          💬 Buka Ruang Ngobrol
        </Link>
      </div>

      {/* Peringatan Onboarding untuk Atlet yang belum sinkron ID PBSI & NIK */}
      {session.role === 'athlete' && !myAthlete && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border-2 border-amber-300 dark:border-amber-500/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-amber-900 dark:text-amber-300">
              ⚠️ Lengkapi Sinkronisasi ID PBSI &amp; NIK Anda
            </h2>
            <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200/90 leading-relaxed">
              Akun Anda belum terhubung dengan data master atlet PBSI Pohuwato. Masukkan{' '}
              <strong>ID PBSI dan NIK</strong> untuk menarik data yang pernah diinput PB Anda,
              atau ajukan permohonan menjadi anggota PB resmi.
            </p>
          </div>
          <Link
            href="/portal/atlet"
            className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-5 py-2.5 text-xs font-bold text-center shrink-0 transition"
          >
            Sinkronkan Sekarang →
          </Link>
        </div>
      )}

      {/* Info khusus PB Lokal Non-Anggota */}
      {session.role === 'club_admin' && session.profile.club_scope === 'pohuwato_non_member' && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/40 p-5 text-sm text-amber-900 dark:text-amber-200 space-y-1">
          <p className="font-extrabold">
            🏸 Akun PB Lokal Pohuwato (Non-Anggota / Komunitas)
          </p>
          <p className="text-xs leading-relaxed">
            PB Anda berdomisili di Kabupaten Pohuwato namun belum/tidak tergabung sebagai anggota
            resmi Pengkab PBSI Pohuwato. Anda tetap dapat mengikuti turnamen kategori{' '}
            <strong>Open</strong> maupun <strong>Lokal Domisili</strong> di aplikasi{' '}
            <strong>Badminton Planner</strong>. Jika suatu saat ingin menjadi anggota resmi PBSI
            Pohuwato, silakan hubungi Admin Pengkab untuk pengesahan keanggotaan.
          </p>
        </div>
      )}

      {/* Info khusus PB Tamu Luar Daerah */}
      {session.role === 'club_admin' && session.profile.club_scope === 'external_guest' && (
        <div className="rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-300 dark:border-sky-500/40 p-5 text-sm text-sky-900 dark:text-sky-200 space-y-1">
          <p className="font-extrabold">
            ✈️ Akun PB Tamu / Luar Daerah ({session.profile.origin_region || 'Luar Pohuwato'})
          </p>
          <p className="text-xs leading-relaxed">
            Akun Anda terdaftar sebagai <strong>PB Tamu</strong> untuk mengikuti turnamen kategori{' '}
            <strong>Open</strong> di Kabupaten Pohuwato (tidak terdaftar sebagai anggota Pengkab
            PBSI Pohuwato). Silakan gunakan menu <strong>Aplikasi Turnamen (Badminton Planner)</strong>{' '}
            untuk mendaftarkan atlet Anda.
          </p>
        </div>
      )}

      {/* Info Status Akun PB Pending */}
      {session.role === 'club_admin' && session.profile.account_status !== 'approved' && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/40 p-5 text-sm text-amber-900 dark:text-amber-200">
          <strong>Status Akun PB: Menunggu Verifikasi Pengkab.</strong> Beberapa fitur operasional
          PB akan aktif penuh setelah Admin Pengkab PBSI Pohuwato menyetujui akun Anda.
        </div>
      )}

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total PB Aktif</p>
          <p className="text-2xl font-extrabold text-[#0f2557] dark:text-blue-400 mt-1">
            {clubsCountRes.count ?? 0}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Atlet Terdata</p>
          <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
            {athletesCountRes.count ?? 0}
          </p>
        </div>
        {(session.role === 'super_admin' || session.role === 'club_admin') && (
          <>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Permohonan Anggota Baru</p>
              <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1">
                {pendingMemCount}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Mutasi Menunggu Aksi</p>
              <p className="text-2xl font-extrabold text-red-700 dark:text-red-400 mt-1">
                {pendingTransCount}
              </p>
            </div>
          </>
        )}
        {session.role === 'athlete' && (
          <>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Status Keanggotaan</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-2">
                {myAthlete ? '✅ Aktif Terdaftar' : '⏳ Belum Tersinkron'}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">PB Saat Ini</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-2 truncate">
                {myAthlete?.club_name || '-'}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Kartu Menu Cepat Sesuai Peran */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {session.role === 'athlete' && (
          <>
            <Link
              href="/portal/atlet"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🪪</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {myAthlete ? 'Perbarui Data Pribadi Atlet' : 'Sinkronisasi ID PBSI & NIK'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {myAthlete
                  ? 'Lengkapi biodata, foto wajah, KTP, dan berkas persyaratan agar siap mengikuti turnamen.'
                  : 'Tarik data atlet yang sudah diinput PB atau ajukan pendaftaran menjadi anggota PB resmi.'}
              </p>
            </Link>
            <Link
              href="/portal/mutasi"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🔄</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ajukan Mutasi PB
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Pindah PB secara resmi melalui persetujuan PB tujuan, PB asal, dan validasi Pengkab
                PBSI Pohuwato.
              </p>
            </Link>
          </>
        )}

        {session.role === 'club_admin' && (
          <>
            <Link
              href="/portal/pb"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🏢</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Kelola PB, Pengurus &amp; Atlet
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Perbarui profil &amp; struktur pengurus PB, kelola atlet, serta verifikasi atlet
                baru yang mengajukan masuk ke PB Anda ({pendingMemCount} menunggu).
              </p>
            </Link>
            <Link
              href="/portal/mutasi"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🔄</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Persetujuan Mutasi PB
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Proses permohonan atlet masuk (sebagai PB tujuan) dan pelepasan atlet (sebagai PB
                asal) ({pendingTransCount} menunggu).
              </p>
            </Link>
          </>
        )}

        {session.role === 'super_admin' && (
          <>
            <Link
              href="/portal/pengkab"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🏛️</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Manajemen Pengkab PBSI
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Atur profil Pengkab, struktur pengurus, pengumuman resmi, dan validasi akhir
                keanggotaan atlet ({pendingMemCount} menunggu).
              </p>
            </Link>
            <Link
              href="/portal/mutasi"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🔄</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Validasi Akhir Mutasi PB
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sahkan perpindahan atlet antar-PB yang telah disetujui PB tujuan dan PB asal (
                {pendingTransCount} menunggu).
              </p>
            </Link>
            <Link
              href="/portal/pb"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🏢</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Direktori &amp; Kelola PB
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Lihat &amp; kelola seluruh PB anggota, struktur pengurus PB, serta daftar atletnya.
              </p>
            </Link>
            <Link
              href="/portal/master-atlet"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
            >
              <span className="text-2xl">🏸</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Manajemen Master Atlet
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Tambah, edit biodata &amp; 5 berkas, pindah PB massal, dan hapus atlet secara
                langsung dari Portal Pengkab.
              </p>
            </Link>
          </>
        )}

        <Link
          href="/portal/chat"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-[#0f2557] dark:hover:border-blue-500 transition space-y-2"
        >
          <span className="text-2xl">💬</span>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Ruang Ngobrol Komunitas
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Grup obrolan real-time ala WhatsApp untuk silaturahmi pengurus, PB, pelatih, dan atlet
            PBSI Pohuwato.
          </p>
        </Link>
      </div>
    </div>
  )
}

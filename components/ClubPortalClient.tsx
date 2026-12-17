'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import type { AppRole, Tables } from '@/utils/database.types'
import { resizeAndCropSquareImage } from '@/utils/imageUpload'
import ConfirmModal, { type ConfirmDialogState } from '@/components/ConfirmModal'

type PbTab = 'profile' | 'athletes' | 'membership' | 'managers'

type EligibleManagerRow = {
  user_id: string
  athlete_id: string | null
  full_name: string
  email: string | null
  avatar_url: string | null
  pbsi_id: string | null
  is_primary_admin: boolean
  is_manager: boolean
  position_label: string | null
  assigned_at: string | null
}

async function fetchClubsScope(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  role: AppRole,
  userClubId: string | null
) {
  if (role === 'super_admin') {
    const { data } = await supabase.from('clubs').select('*').order('name', { ascending: true })
    return data ?? []
  }

  const [ownedRes, managedRes] = await Promise.all([
    userClubId
      ? supabase
          .from('clubs')
          .select('*')
          .or(`admin_user_id.eq.${userId},id.eq.${userClubId}`)
          .order('name', { ascending: true })
      : supabase
          .from('clubs')
          .select('*')
          .eq('admin_user_id', userId)
          .order('name', { ascending: true }),
    supabase.from('club_managers').select('club_id').eq('user_id', userId),
  ])

  const clubMap = new Map<string, Tables<'clubs'>>()
  for (const c of ownedRes.data ?? []) clubMap.set(c.id, c)

  const extraIds = (managedRes.data ?? [])
    .map((m) => m.club_id)
    .filter((id) => !clubMap.has(id))

  if (extraIds.length > 0) {
    const { data: extraClubs } = await supabase
      .from('clubs')
      .select('*')
      .in('id', extraIds)
      .order('name', { ascending: true })
    for (const c of extraClubs ?? []) clubMap.set(c.id, c)
  }

  return Array.from(clubMap.values()).sort((a, b) => a.name.localeCompare(b.name))
}

async function fetchClubDetailBundle(
  supabase: ReturnType<typeof createClient>,
  clubId: string
) {
  const [officialsRes, athletesRes, memReqRes, managersRes] = await Promise.all([
    supabase
      .from('club_officials')
      .select('*')
      .eq('club_id', clubId)
      .order('sort_order', { ascending: true })
      .order('full_name', { ascending: true }),
    supabase
      .from('athletes')
      .select('*')
      .eq('club_id', clubId)
      .order('full_name', { ascending: true }),
    supabase
      .from('athlete_membership_requests')
      .select('*')
      .eq('club_id', clubId)
      .order('created_at', { ascending: false }),
    supabase.rpc('club_list_eligible_managers', { p_club_id: clubId }),
  ])
  return { officialsRes, athletesRes, memReqRes, managersRes }
}

export default function ClubPortalClient({
  userId,
  role,
  userClubId,
}: {
  userId: string
  role: AppRole
  userClubId: string | null
}) {
  const [clubs, setClubs] = useState<Tables<'clubs'>[]>([])
  const [selectedClubId, setSelectedClubId] = useState<string>('')
  const [tab, setTab] = useState<PbTab>('profile')

  const [officials, setOfficials] = useState<Tables<'club_officials'>[]>([])
  const [athletes, setAthletes] = useState<Tables<'athletes'>[]>([])
  const [memRequests, setMemRequests] = useState<Tables<'athlete_membership_requests'>[]>([])
  const [eligibleManagers, setEligibleManagers] = useState<EligibleManagerRow[]>([])
  const [managerPositionByUser, setManagerPositionByUser] = useState<Record<string, string>>({})

  // Form Profil PB
  const [name, setName] = useState('')
  const [pbsiId, setPbsiId] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [chairperson, setChairperson] = useState('')
  const [secretary, setSecretary] = useState('')
  const [treasurer, setTreasurer] = useState('')
  const [headCoach, setHeadCoach] = useState('')
  const [officialName, setOfficialName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [district, setDistrict] = useState('')
  const [address, setAddress] = useState('')
  const [skNumber, setSkNumber] = useState('')

  // Form tambah pengurus tambahan PB
  const [offName, setOffName] = useState('')
  const [offTitle, setOffTitle] = useState('')
  const [offPhone, setOffPhone] = useState('')
  const [offPhoto, setOffPhoto] = useState('')

  // Catatan verifikasi keanggotaan
  const [noteById, setNoteById] = useState<Record<string, string>>({})
  const [athleteSearch, setAthleteSearch] = useState('')

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null)

  const router = useRouter()
  const supabase = createClient()

  const populateClubForm = useCallback((club: Tables<'clubs'>) => {
    setName(club.name)
    setPbsiId(club.pbsi_id ?? '')
    setLogoUrl(club.logo_url ?? '')
    setChairperson(club.chairperson_name ?? '')
    setSecretary(club.secretary_name ?? '')
    setTreasurer(club.treasurer_name ?? '')
    setHeadCoach(club.head_coach_name ?? '')
    setOfficialName(club.official_name ?? '')
    setPhone(club.phone ?? '')
    setEmail(club.email ?? '')
    setDistrict(club.district ?? '')
    setAddress(club.address ?? '')
    setSkNumber(club.sk_number ?? '')
  }, [])

  useEffect(() => {
    let active = true
    void fetchClubsScope(supabase, userId, role, userClubId).then((list) => {
      if (!active) return
      setClubs(list)
      if (list.length > 0) {
        setSelectedClubId(list[0].id)
        populateClubForm(list[0])
      }
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [supabase, userId, role, userClubId, populateClubForm])

  const loadDetail = useCallback(
    (cid: string) => {
      void fetchClubDetailBundle(supabase, cid).then((res) => {
        setOfficials(res.officialsRes.data ?? [])
        setAthletes(res.athletesRes.data ?? [])
        setMemRequests(res.memReqRes.data ?? [])
        setEligibleManagers((res.managersRes.data ?? []) as EligibleManagerRow[])
      })
    },
    [supabase]
  )

  useEffect(() => {
    if (!selectedClubId) return
    let active = true
    void fetchClubDetailBundle(supabase, selectedClubId).then((res) => {
      if (!active) return
      setOfficials(res.officialsRes.data ?? [])
      setAthletes(res.athletesRes.data ?? [])
      setMemRequests(res.memReqRes.data ?? [])
      setEligibleManagers((res.managersRes.data ?? []) as EligibleManagerRow[])
    })
    return () => {
      active = false
    }
  }, [supabase, selectedClubId])

  const selectedClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) ?? null,
    [clubs, selectedClubId]
  )

  const canAssignManagers = Boolean(
    selectedClub && (role === 'super_admin' || selectedClub.admin_user_id === userId)
  )

  const activeManagersCount = useMemo(
    () => eligibleManagers.filter((m) => m.is_manager).length,
    [eligibleManagers]
  )

  const handleAssignManager = async (targetUser: EligibleManagerRow) => {
    if (!selectedClubId) return
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')
    const label = (managerPositionByUser[targetUser.user_id] ?? '').trim() || 'Admin PB Pendamping'
    const { error } = await supabase.rpc('club_admin_assign_manager', {
      p_club_id: selectedClubId,
      p_user_id: targetUser.user_id,
      p_position_label: label,
    })
    setBusy(false)
    if (error) {
      setErrorMsg(`Gagal menunjuk Admin PB Pendamping: ${error.message}`)
      return
    }
    setSuccessMsg(
      `${targetUser.full_name} berhasil ditunjuk sebagai ${label}. Akunnya kini otomatis memiliki akses mode Admin PB!`
    )
    loadDetail(selectedClubId)
  }

  const handleRemoveManager = (targetUser: EligibleManagerRow) => {
    if (!selectedClubId) return
    setConfirmDialog({
      title: 'Cabut Akses Admin PB Pendamping?',
      message: `Akses Admin PB Pendamping untuk "${targetUser.full_name}" akan dicabut (data dan peran Atlet miliknya tetap aman).`,
      confirmLabel: 'Ya, Cabut Akses',
      variant: 'danger',
      onConfirm: async () => {
        setBusy(true)
        setErrorMsg('')
        setSuccessMsg('')
        const { error } = await supabase.rpc('club_admin_remove_manager', {
          p_club_id: selectedClubId,
          p_user_id: targetUser.user_id,
        })
        setBusy(false)
        if (error) {
          setErrorMsg(`Gagal mencabut akses: ${error.message}`)
          return
        }
        setSuccessMsg(`Akses Admin PB Pendamping untuk ${targetUser.full_name} telah dicabut.`)
        loadDetail(selectedClubId)
      },
    })
  }

  const handleSelectClub = (id: string) => {
    setSelectedClubId(id)
    const found = clubs.find((c) => c.id === id)
    if (found) populateClubForm(found)
    setErrorMsg('')
    setSuccessMsg('')
  }

  const handleUploadImage = async (file: File, target: 'logo' | 'official') => {
    setUploading(true)
    setErrorMsg('')
    try {
      const processed = await resizeAndCropSquareImage(file, 400, 0.85)
      const path = `clubs/${selectedClubId}-${target}-${Date.now()}.webp`
      const { error } = await supabase.storage
        .from('portal-media')
        .upload(path, processed, { upsert: true, contentType: 'image/webp' })
      if (error) throw error
      const { data } = supabase.storage.from('portal-media').getPublicUrl(path)
      if (target === 'logo') setLogoUrl(data.publicUrl)
      else setOffPhoto(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah gambar.')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveClubProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClubId) return
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')

    const { error } = await supabase
      .from('clubs')
      .update({
        name: name.trim(),
        pbsi_id: pbsiId.trim() || null,
        logo_url: logoUrl || null,
        chairperson_name: chairperson.trim() || null,
        secretary_name: secretary.trim() || null,
        treasurer_name: treasurer.trim() || null,
        head_coach_name: headCoach.trim() || null,
        official_name: officialName.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        district: district.trim() || null,
        address: address.trim() || null,
        sk_number: skNumber.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', selectedClubId)

    setBusy(false)
    if (error) {
      setErrorMsg(`Gagal menyimpan profil PB: ${error.message}`)
      return
    }
    setSuccessMsg('Profil & struktur pengurus inti PB berhasil diperbarui!')
    const updatedList = await fetchClubsScope(supabase, userId, role, userClubId)
    setClubs(updatedList)
    router.refresh()
  }

  const handleAddOfficial = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClubId || !offName.trim() || !offTitle.trim()) return
    setBusy(true)
    setErrorMsg('')

    const { error } = await supabase.from('club_officials').insert({
      club_id: selectedClubId,
      full_name: offName.trim(),
      position_title: offTitle.trim(),
      phone: offPhone.trim() || null,
      photo_url: offPhoto || null,
      sort_order: officials.length,
    })

    setBusy(false)
    if (error) {
      setErrorMsg(`Gagal menambah pengurus PB: ${error.message}`)
      return
    }
    setOffName('')
    setOffTitle('')
    setOffPhone('')
    setOffPhoto('')
    setSuccessMsg('Pengurus tambahan PB berhasil ditambahkan!')
    loadDetail(selectedClubId)
  }

  const handleDeleteOfficial = async (id: string) => {
    const { error } = await supabase.from('club_officials').delete().eq('id', id)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    loadDetail(selectedClubId)
  }

  const handleReviewMembership = async (
    reqId: string,
    action: 'approve' | 'reject',
    note: string
  ) => {
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')
    const { data, error } = await supabase.rpc('review_membership_request', {
      p_request_id: reqId,
      p_action: action,
      p_note: note.trim() || undefined,
    })
    setBusy(false)

    if (error) {
      setErrorMsg(error.message)
      return
    }

    setSuccessMsg(
      data === 'pending_pengkab'
        ? 'Disetujui oleh PB! Permohonan diteruskan ke validasi akhir Pengkab PBSI Pohuwato.'
        : data === 'approved'
          ? 'Permohonan disahkan dan atlet aktif terdaftar di PB!'
          : 'Permohonan keanggotaan ditolak.'
    )
    loadDetail(selectedClubId)
    router.refresh()
  }

  const pendingMemCount = memRequests.filter((r) => r.status === 'pending_club').length

  const filteredAthletes = useMemo(() => {
    const q = athleteSearch.trim().toLowerCase()
    if (!q) return athletes
    return athletes.filter(
      (a) =>
        a.full_name.toLowerCase().includes(q) ||
        (a.pbsi_id ?? '').toLowerCase().includes(q) ||
        (a.nik ?? '').toLowerCase().includes(q)
    )
  }, [athletes, athleteSearch])

  if (loading) {
    return <div className="max-w-5xl mx-auto p-6 text-sm text-slate-500">Memuat data PB...</div>
  }

  if (clubs.length === 0) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Akun Belum Terhubung ke Data Master PB
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hubungi Admin Pengkab PBSI Pohuwato untuk menautkan akun Admin PB Anda pada tabel Master
            PB.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Portal Pengelolaan PB
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola profil PB, struktur pengurus PB, daftar atlet, dan verifikasi calon anggota PB.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {clubs.length > 1 && (
            <select
              value={selectedClubId}
              onChange={(e) => handleSelectClub(e.target.value)}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold"
            >
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          {selectedClub && (
            <Link
              href={`/pb/${selectedClub.id}`}
              className="rounded-xl bg-slate-200 dark:bg-slate-800 px-3.5 py-2 text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-700"
            >
              Lihat Halaman Publik PB ↗
            </Link>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 p-3.5 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 p-3.5 text-xs text-emerald-800 dark:text-emerald-300">
          {successMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'profile', label: '🏢 Profil & Struktur Pengurus PB' },
            { id: 'athletes', label: `🏸 Daftar Atlet PB (${athletes.length})` },
            {
              id: 'membership',
              label: `🪪 Verifikasi Calon Anggota (${pendingMemCount})`,
            },
            {
              id: 'managers',
              label: `🔑 Admin PB Pendamping (${activeManagersCount}/5)`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === item.id
                ? 'bg-[#0f2557] text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PROFIL & PENGURUS PB */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveClubProfile}
            className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Identitas &amp; Pengurus Inti PB
            </h2>

            <div className="flex items-center gap-4">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={name}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 bg-white"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#0f2557]/10 text-[#0f2557] dark:text-blue-300 font-extrabold flex items-center justify-center">
                  PB
                </div>
              )}
              <label className="cursor-pointer rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700">
                {uploading ? 'Mengompres...' : '📷 Unggah Logo PB'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void handleUploadImage(f, 'logo')
                    e.target.value = ''
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama PB *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">ID PBSI PB</label>
                <input
                  type="text"
                  value={pbsiId}
                  onChange={(e) => setPbsiId(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nomor SK PB</label>
                <input
                  type="text"
                  value={skNumber}
                  onChange={(e) => setSkNumber(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kecamatan</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Contoh: Marisa"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Ketua PB</label>
                <input
                  type="text"
                  value={chairperson}
                  onChange={(e) => setChairperson(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Sekretaris</label>
                <input
                  type="text"
                  value={secretary}
                  onChange={(e) => setSecretary(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Bendahara</label>
                <input
                  type="text"
                  value={treasurer}
                  onChange={(e) => setTreasurer(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Pelatih Kepala</label>
                <input
                  type="text"
                  value={headCoach}
                  onChange={(e) => setHeadCoach(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Official / Admin PB</label>
                <input
                  type="text"
                  value={officialName}
                  onChange={(e) => setOfficialName(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">WhatsApp / Telp</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Email PB</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Alamat / GOR Latihan</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy || uploading}
                className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-6 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                {busy ? 'Menyimpan...' : 'Simpan Profil PB'}
              </button>
            </div>
          </form>

          {/* Pengurus Tambahan PB */}
          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Pengurus &amp; Pelatih Tambahan PB
            </h2>

            <form onSubmit={handleAddOfficial} className="space-y-2.5">
              <input
                type="text"
                required
                value={offName}
                onChange={(e) => setOffName(e.target.value)}
                placeholder="Nama lengkap pengurus / asisten pelatih"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={offTitle}
                  onChange={(e) => setOffTitle(e.target.value)}
                  placeholder="Jabatan (mis. Asisten Pelatih)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={offPhone}
                  onChange={(e) => setOffPhone(e.target.value)}
                  placeholder="No. HP (opsional)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="cursor-pointer rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-[11px] font-bold">
                  {offPhoto ? '✓ Foto siap (Ganti)' : '📷 Foto (Opsional)'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void handleUploadImage(f, 'official')
                      e.target.value = ''
                    }}
                    className="hidden"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy || uploading}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 text-xs font-bold"
                >
                  + Tambah
                </button>
              </div>
            </form>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {officials.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada pengurus tambahan.</p>
              ) : (
                officials.map((off) => (
                  <div
                    key={off.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {off.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={off.photo_url}
                          alt={off.full_name}
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-bold shrink-0">
                          {off.full_name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{off.full_name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{off.position_title}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: 'Hapus Pengurus PB?',
                          message: `Hapus ${off.full_name} dari daftar pengurus PB?`,
                          confirmLabel: 'Hapus',
                          variant: 'danger',
                          onConfirm: () => handleDeleteOfficial(off.id),
                        })
                      }
                      className="text-xs text-red-600 hover:underline font-semibold shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DAFTAR ATLET PB */}
      {tab === 'athletes' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-extrabold">
              Daftar Atlet Terdaftar di {selectedClub?.name} ({filteredAthletes.length})
            </h2>
            <input
              type="text"
              value={athleteSearch}
              onChange={(e) => setAthleteSearch(e.target.value)}
              placeholder="Cari nama / ID PBSI / NIK..."
              className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs sm:w-64"
            />
          </div>

          {filteredAthletes.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada atlet terdaftar.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredAthletes.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 flex items-center gap-3"
                >
                  {a.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.photo_url}
                      alt={a.full_name}
                      className="w-11 h-11 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-[#0f2557]/10 text-[#0f2557] dark:text-blue-300 font-bold flex items-center justify-center shrink-0">
                      {a.full_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{a.full_name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {a.gender === 'M' ? 'Putra' : 'Putri'} • ID: {a.pbsi_id || '-'}
                    </p>
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                      {a.user_id ? '✓ Akun Atlet Tersinkron' : 'Belum klaim akun mandiri'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VERIFIKASI PERMOHONAN ANGGOTA BARU */}
      {tab === 'membership' && (
        <div className="space-y-4">
          {memRequests.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
              Belum ada permohonan keanggotaan atlet baru untuk PB ini.
            </div>
          ) : (
            memRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold">{req.full_name}</h3>
                    <p className="text-xs text-slate-500">
                      ID PBSI: <strong>{req.pbsi_id}</strong> • NIK: <strong>{req.nik}</strong> •{' '}
                      {req.gender === 'M' ? 'Putra' : 'Putri'} • Lahir: {req.birth_date}
                    </p>
                    {req.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        Catatan pemohon: <em>{req.notes}</em>
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-[11px] font-bold">
                    {req.status === 'pending_club'
                      ? '⏳ Menunggu Verifikasi PB'
                      : req.status === 'pending_pengkab'
                        ? '📨 Menunggu Validasi Pengkab'
                        : req.status === 'approved'
                          ? '✅ Disetujui'
                          : '❌ Ditolak'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {req.photo_url && (
                    <a
                      href={req.photo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-semibold text-[#0f2557] dark:text-blue-400"
                    >
                      🖼️ Foto Wajah
                    </a>
                  )}
                  {req.ktp_photo_url && (
                    <a
                      href={req.ktp_photo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-semibold text-[#0f2557] dark:text-blue-400"
                    >
                      🪪 KTP
                    </a>
                  )}
                  {req.domicile_doc_url && (
                    <a
                      href={req.domicile_doc_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-semibold text-[#0f2557] dark:text-blue-400"
                    >
                      📄 Domisili
                    </a>
                  )}
                </div>

                {req.status === 'pending_club' && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <input
                      type="text"
                      value={noteById[req.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Catatan verifikasi PB (opsional)..."
                      className="w-full rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleReviewMembership(req.id, 'approve', noteById[req.id] ?? '')
                        }
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-xs font-bold"
                      >
                        ✓ Setujui &amp; Teruskan ke Pengkab
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleReviewMembership(req.id, 'reject', noteById[req.id] ?? '')
                        }
                        className="rounded-lg bg-red-600 hover:bg-red-500 text-white px-4 py-2 text-xs font-bold"
                      >
                        ✕ Tolak
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: ADMIN PB PENDAMPING (OPSI A) */}
      {tab === 'managers' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 p-4 text-xs text-slate-700 dark:text-blue-100 space-y-1">
            <p className="font-extrabold text-[#0f2557] dark:text-blue-200">
              🔑 Penunjukan Admin PB Pendamping (Maks. 5 Orang per PB)
            </p>
            <p className="leading-relaxed">
              Admin PB Utama dapat menunjuk atlet/anggota PB yang sudah menautkan akunnya (misalnya{' '}
              <strong>Sekretaris PB</strong>, <strong>Official PB</strong>, atau{' '}
              <strong>Wakil Ketua PB</strong>) agar memperoleh akses <strong>Admin PB</strong>{' '}
              tambahan tanpa menghilangkan peran <strong>Atlet</strong> miliknya. Mereka dapat
              berpindah mode akses kapan saja lewat foto profil.
            </p>
            {!canAssignManagers && (
              <p className="font-semibold text-amber-800 dark:text-amber-300 pt-1">
                ℹ️ Anda login sebagai Admin PB Pendamping. Hanya Admin PB Utama atau Admin Pengkab
                PBSI yang dapat menambah atau mencabut Admin PB Pendamping.
              </p>
            )}
          </div>

          {eligibleManagers.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Belum Ada Anggota PB yang Menautkan Akun Login
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Minta anggota/pengurus PB Anda mendaftar akun di Portal PBSI dan melakukan
                sinkronisasi <strong>ID PBSI &amp; NIK</strong> agar namanya muncul di daftar ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {eligibleManagers.map((m) => (
                <div
                  key={m.user_id}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    m.is_primary_admin
                      ? 'bg-amber-50/60 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/40'
                      : m.is_manager
                        ? 'bg-emerald-50/60 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/40'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {m.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.avatar_url}
                        alt={m.full_name}
                        className="w-11 h-11 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#0f2557] text-white flex items-center justify-center text-sm font-extrabold shrink-0">
                        {m.full_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {m.full_name}
                        </p>
                        {m.is_primary_admin ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-500/30 text-amber-900 dark:text-amber-200">
                            ⭐ Admin PB Utama
                          </span>
                        ) : m.is_manager ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-500/30 text-emerald-900 dark:text-emerald-200">
                            ✓ {m.position_label || 'Admin PB Pendamping'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            Anggota / Atlet
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {m.email || '-'}
                        {m.pbsi_id ? ` • PBSI: ${m.pbsi_id}` : ''}
                      </p>
                    </div>
                  </div>

                  {canAssignManagers && !m.is_primary_admin && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                      {!m.is_manager ? (
                        <>
                          <input
                            type="text"
                            value={managerPositionByUser[m.user_id] ?? ''}
                            onChange={(e) =>
                              setManagerPositionByUser((prev) => ({
                                ...prev,
                                [m.user_id]: e.target.value,
                              }))
                            }
                            placeholder="Jabatan (mis. Sekretaris PB / Official)"
                            className="flex-1 min-w-[160px] rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            disabled={busy || activeManagersCount >= 5}
                            onClick={() => void handleAssignManager(m)}
                            className="rounded-lg bg-[#0f2557] hover:bg-blue-900 text-white px-3.5 py-1.5 text-xs font-bold disabled:opacity-50"
                          >
                            + Tunjuk Admin Pendamping
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveManager(m)}
                          className="rounded-lg bg-red-600/15 border border-red-500/30 hover:bg-red-600/25 text-red-700 dark:text-red-300 px-3.5 py-1.5 text-xs font-bold disabled:opacity-50"
                        >
                          ✕ Cabut Akses Admin PB
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  )
}

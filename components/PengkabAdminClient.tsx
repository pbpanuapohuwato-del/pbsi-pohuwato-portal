'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import type { Tables } from '@/utils/database.types'
import { resizeAndCropSquareImage, resizePreserveAspectImage } from '@/utils/imageUpload'
import ConfirmModal, { type ConfirmDialogState } from '@/components/ConfirmModal'
import ShareNewsButtons from '@/components/ShareNewsButtons'
import NewsAnalyticsDashboard from '@/components/NewsAnalyticsDashboard'

type AdminTab = 'settings' | 'officials' | 'announcements' | 'analytics' | 'memberships' | 'clubs'

async function fetchPengkabBundle(supabase: ReturnType<typeof createClient>) {
  const [settingsRes, officialsRes, annRes, memRes, clubsRes, athletesLiteRes, pbAdminsRes] =
    await Promise.all([
      supabase.from('pengkab_settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('pengkab_officials')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('full_name', { ascending: true }),
      supabase
        .from('pengkab_announcements')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('published_at', { ascending: false }),
      supabase
        .from('athlete_membership_requests')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('clubs').select('*').order('name', { ascending: true }),
      supabase.from('athletes').select('id, club_id'),
      supabase
        .from('profiles')
        .select('id, full_name, club_name')
        .eq('role', 'club_admin')
        .order('full_name', { ascending: true }),
    ])
  return { settingsRes, officialsRes, annRes, memRes, clubsRes, athletesLiteRes, pbAdminsRes }
}

export default function PengkabAdminClient({ userId }: { userId: string }) {
  const [tab, setTab] = useState<AdminTab>('settings')
  const [officials, setOfficials] = useState<Tables<'pengkab_officials'>[]>([])
  const [announcements, setAnnouncements] = useState<Tables<'pengkab_announcements'>[]>([])
  const [memberships, setMemberships] = useState<Tables<'athlete_membership_requests'>[]>([])
  const [clubs, setClubs] = useState<Tables<'clubs'>[]>([])
  const [athletesLite, setAthletesLite] = useState<{ id: string; club_id: string | null }[]>([])
  const [pbAdmins, setPbAdmins] = useState<
    { id: string; full_name: string; club_name: string | null }[]
  >([])

  // Filter & Modal Manajemen PB Penuh
  const [clubSearch, setClubSearch] = useState('')
  const [clubScopeFilter, setClubScopeFilter] = useState<
    'all' | 'pohuwato_member' | 'pohuwato_non_member' | 'external_guest'
  >('all')
  const [showClubModal, setShowClubModal] = useState(false)
  const [editingClubId, setEditingClubId] = useState<string | null>(null)
  const [clubName, setClubName] = useState('')
  const [clubPbsiId, setClubPbsiId] = useState('')
  const [clubLogo, setClubLogo] = useState('')
  const [clubStatus, setClubStatus] = useState<'active' | 'pending' | 'inactive'>('active')
  const [clubScope, setClubScope] = useState<
    'pohuwato_member' | 'pohuwato_non_member' | 'external_guest'
  >('pohuwato_member')
  const [clubOrigin, setClubOrigin] = useState('Kab. Pohuwato')
  const [clubAdminUserId, setClubAdminUserId] = useState('')
  const [clubChair, setClubChair] = useState('')
  const [clubSec, setClubSec] = useState('')
  const [clubTreas, setClubTreas] = useState('')
  const [clubCoach, setClubCoach] = useState('')
  const [clubOfficial, setClubOfficial] = useState('')
  const [clubPhone, setClubPhone] = useState('')
  const [clubEmail, setClubEmail] = useState('')
  const [clubDistrict, setClubDistrict] = useState('')
  const [clubAddress, setClubAddress] = useState('')
  const [clubSk, setClubSk] = useState('')
  const [mergeSourceClub, setMergeSourceClub] = useState<Tables<'clubs'> | null>(null)
  const [mergeTargetClubId, setMergeTargetClubId] = useState('')

  // Pengkab Settings Form
  const [orgName, setOrgName] = useState('Pengurus Kabupaten PBSI Pohuwato')
  const [shortName, setShortName] = useState('Pengkab PBSI Pohuwato')
  const [tagline, setTagline] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [period, setPeriod] = useState('Masa Bakti 2024 – 2028')
  const [vision, setVision] = useState('')
  const [mission, setMission] = useState('')
  const [about, setAbout] = useState('')
  const [address, setAddress] = useState('')
  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [instagramUrl, setInstagramUrl] = useState('')
  const [facebookUrl, setFacebookUrl] = useState('')
  const [tournamentAppUrl, setTournamentAppUrl] = useState(
    'https://turnamen-pbsipohuwato.vercel.app'
  )

  // Official Form
  const [editOfficialId, setEditOfficialId] = useState<string | null>(null)
  const [offName, setOffName] = useState('')
  const [offTitle, setOffTitle] = useState('')
  const [offDivision, setOffDivision] = useState('Pengurus Inti')
  const [offPeriod, setOffPeriod] = useState('2024–2028')
  const [offPhone, setOffPhone] = useState('')
  const [offBio, setOffBio] = useState('')
  const [offPhoto, setOffPhoto] = useState('')
  const [offOrder, setOffOrder] = useState(0)

  // Announcement Form
  const [editAnnId, setEditAnnId] = useState<string | null>(null)
  const [annTitle, setAnnTitle] = useState('')
  const [annCategory, setAnnCategory] = useState<'pengumuman' | 'berita' | 'agenda' | 'regulasi'>(
    'pengumuman'
  )
  const [annSummary, setAnnSummary] = useState('')
  const [annContent, setAnnContent] = useState('')
  const [annCover, setAnnCover] = useState('')
  const [annPinned, setAnnPinned] = useState(false)
  const [annPublished, setAnnPublished] = useState(true)

  // Review notes
  const [noteById, setNoteById] = useState<Record<string, string>>({})

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null)

  const router = useRouter()
  const supabase = createClient()

  const applyBundle = useCallback((res: Awaited<ReturnType<typeof fetchPengkabBundle>>) => {
    const s = res.settingsRes.data
    if (s) {
      setOrgName(s.org_name)
      setShortName(s.short_name)
      setTagline(s.tagline)
      setLogoUrl(s.logo_url ?? '')
      setPeriod(s.period)
      setVision(s.vision)
      setMission(s.mission)
      setAbout(s.about)
      setAddress(s.address ?? '')
      setEmail(s.email ?? '')
      setWhatsapp(s.whatsapp ?? '')
      setInstagramUrl(s.instagram_url ?? '')
      setFacebookUrl(s.facebook_url ?? '')
      setTournamentAppUrl(s.tournament_app_url)
    }
    setOfficials(res.officialsRes.data ?? [])
    setAnnouncements(res.annRes.data ?? [])
    setMemberships(res.memRes.data ?? [])
    setClubs(res.clubsRes.data ?? [])
    setAthletesLite(res.athletesLiteRes.data ?? [])
    setPbAdmins(res.pbAdminsRes.data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    void fetchPengkabBundle(supabase).then((res) => {
      if (active) applyBundle(res)
    })
    return () => {
      active = false
    }
  }, [supabase, applyBundle])

  const refresh = () => {
    void fetchPengkabBundle(supabase).then(applyBundle)
  }

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c.name])), [clubs])
  const athleteCountByClub = useMemo(() => {
    const m = new Map<string, number>()
    for (const a of athletesLite) {
      if (a.club_id) m.set(a.club_id, (m.get(a.club_id) ?? 0) + 1)
    }
    return m
  }, [athletesLite])
  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase()
    return clubs.filter((c) => {
      if (clubScopeFilter !== 'all' && c.club_scope !== clubScopeFilter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        (c.district ?? '').toLowerCase().includes(q) ||
        (c.origin_region ?? '').toLowerCase().includes(q) ||
        (c.chairperson_name ?? '').toLowerCase().includes(q)
      )
    })
  }, [clubs, clubSearch, clubScopeFilter])
  const pendingPengkabMemCount = memberships.filter((m) => m.status === 'pending_pengkab').length
  const pendingClubsCount = clubs.filter((c) => c.status === 'pending').length

  const uploadSquare = async (file: File, folder: string, onDone: (url: string) => void) => {
    setUploading(true)
    setErrorMsg('')
    try {
      const processed = await resizeAndCropSquareImage(file, 512, 0.85)
      const path = `${folder}/${userId}-${Date.now()}.webp`
      const { error } = await supabase.storage
        .from('portal-media')
        .upload(path, processed, { upsert: true, contentType: 'image/webp' })
      if (error) throw error
      const { data } = supabase.storage.from('portal-media').getPublicUrl(path)
      onDone(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah gambar.')
    } finally {
      setUploading(false)
    }
  }

  const uploadBanner = async (file: File, folder: string, onDone: (url: string) => void) => {
    setUploading(true)
    setErrorMsg('')
    try {
      const processed = await resizePreserveAspectImage(file, 1280, 0.85)
      const path = `${folder}/${userId}-${Date.now()}.webp`
      const { error } = await supabase.storage
        .from('portal-media')
        .upload(path, processed, { upsert: true, contentType: 'image/webp' })
      if (error) throw error
      const { data } = supabase.storage.from('portal-media').getPublicUrl(path)
      onDone(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah gambar.')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')
    const { error } = await supabase
      .from('pengkab_settings')
      .upsert({
        id: 1,
        org_name: orgName.trim(),
        short_name: shortName.trim(),
        tagline: tagline.trim(),
        logo_url: logoUrl || null,
        period: period.trim(),
        vision: vision.trim(),
        mission: mission.trim(),
        about: about.trim(),
        address: address.trim() || null,
        email: email.trim() || null,
        whatsapp: whatsapp.trim() || null,
        instagram_url: instagramUrl.trim() || null,
        facebook_url: facebookUrl.trim() || null,
        tournament_app_url: tournamentAppUrl.trim() || 'https://turnamen-pbsipohuwato.vercel.app',
        updated_at: new Date().toISOString(),
      })
    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setSuccessMsg('Pengaturan Website Resmi Pengkab PBSI Pohuwato berhasil disimpan!')
    router.refresh()
  }

  const resetOfficialForm = () => {
    setEditOfficialId(null)
    setOffName('')
    setOffTitle('')
    setOffDivision('Pengurus Inti')
    setOffPeriod(period)
    setOffPhone('')
    setOffBio('')
    setOffPhoto('')
    setOffOrder(officials.length)
  }

  const handleSaveOfficial = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!offName.trim() || !offTitle.trim()) return
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')

    const payload = {
      full_name: offName.trim(),
      position_title: offTitle.trim(),
      division: offDivision.trim() || 'Pengurus Inti',
      period: offPeriod.trim() || '2024–2028',
      phone: offPhone.trim() || null,
      bio: offBio.trim() || null,
      photo_url: offPhoto || null,
      sort_order: Number(offOrder) || 0,
      updated_at: new Date().toISOString(),
    }

    const { error } = editOfficialId
      ? await supabase.from('pengkab_officials').update(payload).eq('id', editOfficialId)
      : await supabase.from('pengkab_officials').insert(payload)

    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setSuccessMsg(
      editOfficialId ? 'Data pengurus Pengkab diperbarui!' : 'Pengurus Pengkab ditambahkan!'
    )
    resetOfficialForm()
    refresh()
  }

  const resetAnnForm = () => {
    setEditAnnId(null)
    setAnnTitle('')
    setAnnCategory('pengumuman')
    setAnnSummary('')
    setAnnContent('')
    setAnnCover('')
    setAnnPinned(false)
    setAnnPublished(true)
  }

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!annTitle.trim() || !annContent.trim()) return
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')

    const payload = {
      title: annTitle.trim(),
      category: annCategory,
      summary: annSummary.trim() || null,
      content: annContent.trim(),
      cover_url: annCover || null,
      is_pinned: annPinned,
      is_published: annPublished,
      updated_at: new Date().toISOString(),
    }

    const { error } = editAnnId
      ? await supabase.from('pengkab_announcements').update(payload).eq('id', editAnnId)
      : await supabase.from('pengkab_announcements').insert(payload)

    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setSuccessMsg(editAnnId ? 'Pengumuman diperbarui!' : 'Pengumuman resmi dipublikasikan!')
    resetAnnForm()
    refresh()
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
      data === 'approved'
        ? 'Validasi berhasil! Atlet resmi terdaftar dan terhubung ke PB tujuan.'
        : data === 'pending_pengkab'
          ? 'Tahap PB disetujui! Silakan lakukan validasi akhir Pengkab.'
          : 'Permohonan keanggotaan ditolak.'
    )
    refresh()
    router.refresh()
  }

  const handleUpdateClubStatus = async (clubId: string, nextStatus: 'active' | 'inactive') => {
    setBusy(true)
    const { error } = await supabase
      .from('clubs')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', clubId)
    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setSuccessMsg(`Status PB berhasil diubah menjadi ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}.`)
    refresh()
  }

  const handleToggleClubScope = async (
    clubId: string,
    nextScope: 'pohuwato_member' | 'pohuwato_non_member' | 'external_guest'
  ) => {
    setBusy(true)
    const { error } = await supabase
      .from('clubs')
      .update({
        club_scope: nextScope,
        origin_region: nextScope === 'external_guest' ? 'Luar Pohuwato' : 'Kab. Pohuwato',
        updated_at: new Date().toISOString(),
      })
      .eq('id', clubId)
    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setSuccessMsg(
      nextScope === 'pohuwato_member'
        ? 'PB disahkan sebagai Anggota Resmi Pengkab PBSI Pohuwato.'
        : nextScope === 'pohuwato_non_member'
          ? 'PB ditandai sebagai PB Lokal Pohuwato (Non-Anggota / Komunitas).'
          : 'PB ditandai sebagai PB Tamu / Luar Daerah.'
    )
    refresh()
  }

  const openClubForm = (existing?: Tables<'clubs'>) => {
    setErrorMsg('')
    setSuccessMsg('')
    if (existing) {
      setEditingClubId(existing.id)
      setClubName(existing.name)
      setClubPbsiId(existing.pbsi_id ?? '')
      setClubLogo(existing.logo_url ?? '')
      setClubStatus(
        existing.status === 'pending' || existing.status === 'inactive'
          ? existing.status
          : 'active'
      )
      setClubScope(
        existing.club_scope === 'external_guest'
          ? 'external_guest'
          : existing.club_scope === 'pohuwato_non_member'
            ? 'pohuwato_non_member'
            : 'pohuwato_member'
      )
      setClubOrigin(existing.origin_region ?? 'Kab. Pohuwato')
      setClubAdminUserId(existing.admin_user_id ?? '')
      setClubChair(existing.chairperson_name ?? '')
      setClubSec(existing.secretary_name ?? '')
      setClubTreas(existing.treasurer_name ?? '')
      setClubCoach(existing.head_coach_name ?? '')
      setClubOfficial(existing.official_name ?? '')
      setClubPhone(existing.phone ?? '')
      setClubEmail(existing.email ?? '')
      setClubDistrict(existing.district ?? '')
      setClubAddress(existing.address ?? '')
      setClubSk(existing.sk_number ?? '')
    } else {
      setEditingClubId(null)
      setClubName('')
      setClubPbsiId('')
      setClubLogo('')
      setClubStatus('active')
      setClubScope('pohuwato_member')
      setClubOrigin('Kab. Pohuwato')
      setClubAdminUserId('')
      setClubChair('')
      setClubSec('')
      setClubTreas('')
      setClubCoach('')
      setClubOfficial('')
      setClubPhone('')
      setClubEmail('')
      setClubDistrict('')
      setClubAddress('')
      setClubSk('')
    }
    setShowClubModal(true)
  }

  const handleSaveClubModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!clubName.trim()) return
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')

    const payload = {
      name: clubName.trim(),
      pbsi_id: clubPbsiId.trim() || null,
      logo_url: clubLogo || null,
      status: clubStatus,
      club_scope: clubScope,
      origin_region:
        clubOrigin.trim() || (clubScope === 'external_guest' ? 'Luar Pohuwato' : 'Kab. Pohuwato'),
      admin_user_id: clubAdminUserId || null,
      chairperson_name: clubChair.trim() || null,
      secretary_name: clubSec.trim() || null,
      treasurer_name: clubTreas.trim() || null,
      head_coach_name: clubCoach.trim() || null,
      official_name: clubOfficial.trim() || null,
      phone: clubPhone.trim() || null,
      email: clubEmail.trim() || null,
      district: clubDistrict.trim() || null,
      address: clubAddress.trim() || null,
      sk_number: clubSk.trim() || null,
      updated_at: new Date().toISOString(),
    }

    const { error } = editingClubId
      ? await supabase.from('clubs').update(payload).eq('id', editingClubId)
      : await supabase.from('clubs').insert({ ...payload, created_by: userId })

    setBusy(false)
    if (error) {
      setErrorMsg(
        error.code === '23505'
          ? `Nama PB "${clubName.trim()}" sudah ada. Gunakan tombol Gabungkan untuk menyatukan PB duplikat.`
          : error.message
      )
      return
    }
    setShowClubModal(false)
    setSuccessMsg(
      editingClubId
        ? `Data PB "${clubName.trim()}" berhasil diperbarui.`
        : `PB baru "${clubName.trim()}" berhasil ditambahkan.`
    )
    refresh()
    router.refresh()
  }

  const handleDeleteClub = (c: Tables<'clubs'>) => {
    const count = athleteCountByClub.get(c.id) ?? 0
    setConfirmDialog({
      title: `Hapus PB "${c.name}" Permanen?`,
      message:
        count > 0
          ? `PB ini memiliki ${count} atlet terhubung. Data atlet tidak ikut terhapus (status PB atlet akan menjadi Tanpa PB). Gunakan tombol Gabungkan jika ingin memindahkan atlet ke PB lain terlebih dahulu.`
          : `PB "${c.name}" akan dihapus permanen dari database bersama.`,
      confirmLabel: 'Ya, Hapus Permanen',
      variant: 'danger',
      onConfirm: async () => {
        setBusy(true)
        const { error } = await supabase.from('clubs').delete().eq('id', c.id)
        setBusy(false)
        if (error) {
          setErrorMsg(`Gagal menghapus PB: ${error.message}`)
          return
        }
        setSuccessMsg(`PB "${c.name}" berhasil dihapus permanen.`)
        refresh()
        router.refresh()
      },
    })
  }

  const handleMergeClubs = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mergeSourceClub || !mergeTargetClubId) return
    setBusy(true)
    setErrorMsg('')
    const { data, error } = await supabase.rpc('admin_merge_clubs', {
      p_source_club_id: mergeSourceClub.id,
      p_target_club_id: mergeTargetClubId,
    })
    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    const targetName = clubMap.get(mergeTargetClubId) ?? 'PB Tujuan'
    setSuccessMsg(
      `PB "${mergeSourceClub.name}" berhasil digabungkan ke "${targetName}" (${data ?? 0} atlet dipindahkan).`
    )
    setMergeSourceClub(null)
    setMergeTargetClubId('')
    refresh()
    router.refresh()
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6 text-sm text-slate-500">
        Memuat manajemen Pengkab PBSI Pohuwato...
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Manajemen Pengkab PBSI Pohuwato
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Kelola website resmi Pengkab, struktur pengurus, berita, validasi keanggotaan atlet, dan
          PB anggota.
        </p>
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
            { id: 'settings', label: '🏛️ Profil & Visi Misi' },
            { id: 'officials', label: `👥 Pengurus Pengkab (${officials.length})` },
            { id: 'announcements', label: `📰 Pengumuman (${announcements.length})` },
            { id: 'analytics', label: '📊 Statistik Berita' },
            { id: 'memberships', label: `🪪 Validasi Atlet Baru (${pendingPengkabMemCount})` },
            { id: 'clubs', label: `🏢 Kelola PB (${clubs.length} • ${pendingClubsCount} baru)` },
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

      {/* TAB 1: PENGATURAN PENGKAB */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center gap-4">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={orgName}
                className="w-16 h-16 rounded-2xl object-cover bg-white border border-slate-200"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#0f2557] text-white font-extrabold flex items-center justify-center">
                PBSI
              </div>
            )}
            <label className="cursor-pointer rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold">
              {uploading ? 'Mengompres...' : '📷 Unggah Logo Pengkab'}
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void uploadSquare(f, 'pengkab', setLogoUrl)
                  e.target.value = ''
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Resmi Organisasi</label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Singkat (Navbar)</label>
              <input
                type="text"
                required
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Periode Masa Bakti</label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Tagline / Slogan Hero</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Tentang Pengkab PBSI</label>
            <textarea
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Visi</label>
              <textarea
                rows={4}
                value={vision}
                onChange={(e) => setVision(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Misi (pisahkan tiap poin dengan baris baru)
              </label>
              <textarea
                rows={4}
                value={mission}
                onChange={(e) => setMission(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Nomor WhatsApp Sekretariat</label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email Resmi</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">URL Aplikasi Turnamen</label>
              <input
                type="url"
                value={tournamentAppUrl}
                onChange={(e) => setTournamentAppUrl(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Alamat Sekretariat</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Instagram URL</label>
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Facebook URL</label>
              <input
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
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
              {busy ? 'Menyimpan...' : 'Simpan Pengaturan Pengkab'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: STRUKTUR PENGURUS PENGKAB */}
      {tab === 'officials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveOfficial}
            className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm h-fit"
          >
            <h2 className="text-base font-extrabold">
              {editOfficialId ? 'Edit Pengurus Pengkab' : 'Tambah Pengurus Pengkab'}
            </h2>
            <input
              type="text"
              required
              value={offName}
              onChange={(e) => setOffName(e.target.value)}
              placeholder="Nama lengkap pengurus *"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={offTitle}
              onChange={(e) => setOffTitle(e.target.value)}
              placeholder="Jabatan (mis. Ketua Umum, Sekretaris Umum) *"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={offDivision}
                onChange={(e) => setOffDivision(e.target.value)}
                placeholder="Bidang (Pengurus Inti / Binpres)"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
              />
              <input
                type="number"
                value={offOrder}
                onChange={(e) => setOffOrder(Number(e.target.value))}
                placeholder="Urutan (0, 1, 2...)"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={offPeriod}
                onChange={(e) => setOffPeriod(e.target.value)}
                placeholder="Periode (2024–2028)"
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
            <textarea
              rows={2}
              value={offBio}
              onChange={(e) => setOffBio(e.target.value)}
              placeholder="Ringkasan profil / tugas (opsional)"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="cursor-pointer rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold">
                {uploading ? 'Mengompres...' : offPhoto ? '✓ Foto siap (Ganti)' : '📷 Upload Foto'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void uploadSquare(f, 'officials', setOffPhoto)
                    e.target.value = ''
                  }}
                  className="hidden"
                />
              </label>
              <div className="flex gap-2">
                {editOfficialId && (
                  <button
                    type="button"
                    onClick={resetOfficialForm}
                    className="rounded-lg bg-slate-200 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                  >
                    Batal
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy || uploading}
                  className="rounded-lg bg-[#0f2557] text-white px-4 py-1.5 text-xs font-bold"
                >
                  {editOfficialId ? 'Simpan' : '+ Tambah'}
                </button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            {officials.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                Belum ada struktur pengurus Pengkab yang ditambahkan.
              </div>
            ) : (
              officials.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {o.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={o.photo_url}
                        alt={o.full_name}
                        className="w-12 h-12 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#0f2557] text-white font-bold flex items-center justify-center shrink-0">
                        {o.full_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{o.full_name}</p>
                      <p className="text-xs font-semibold text-red-700 dark:text-red-400 truncate">
                        {o.position_title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {o.division} • Urutan #{o.sort_order}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditOfficialId(o.id)
                        setOffName(o.full_name)
                        setOffTitle(o.position_title)
                        setOffDivision(o.division)
                        setOffPeriod(o.period)
                        setOffPhone(o.phone ?? '')
                        setOffBio(o.bio ?? '')
                        setOffPhoto(o.photo_url ?? '')
                        setOffOrder(o.sort_order)
                      }}
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: 'Hapus Pengurus?',
                          message: `Hapus ${o.full_name} dari struktur pengurus Pengkab?`,
                          confirmLabel: 'Hapus',
                          variant: 'danger',
                          onConfirm: async () => {
                            await supabase.from('pengkab_officials').delete().eq('id', o.id)
                            refresh()
                          },
                        })
                      }
                      className="rounded-lg bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 px-3 py-1.5 text-xs font-bold"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BERITA & PENGUMUMAN */}
      {tab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveAnnouncement}
            className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm h-fit"
          >
            <h2 className="text-base font-extrabold">
              {editAnnId ? 'Edit Pengumuman' : 'Buat Berita / Pengumuman Resmi'}
            </h2>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Judul pengumuman / berita *"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
            <select
              value={annCategory}
              onChange={(e) =>
                setAnnCategory(
                  e.target.value as 'pengumuman' | 'berita' | 'agenda' | 'regulasi'
                )
              }
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold"
            >
              <option value="pengumuman">Pengumuman</option>
              <option value="berita">Berita</option>
              <option value="agenda">Agenda</option>
              <option value="regulasi">Regulasi / Edaran</option>
            </select>
            <input
              type="text"
              value={annSummary}
              onChange={(e) => setAnnSummary(e.target.value)}
              placeholder="Ringkasan singkat (opsional)"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
            />
            <textarea
              rows={5}
              required
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              placeholder="Isi pengumuman / berita lengkap *"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
            />
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={annPinned}
                  onChange={(e) => setAnnPinned(e.target.checked)}
                />
                <span>Sematkan di atas</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={annPublished}
                  onChange={(e) => setAnnPublished(e.target.checked)}
                />
                <span>Publikasikan</span>
              </label>
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="cursor-pointer rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold">
                {uploading ? 'Mengompres...' : annCover ? '✓ Cover siap' : '🖼️ Cover (Opsional)'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void uploadBanner(f, 'announcements', setAnnCover)
                    e.target.value = ''
                  }}
                  className="hidden"
                />
              </label>
              <div className="flex gap-2">
                {editAnnId && (
                  <button
                    type="button"
                    onClick={resetAnnForm}
                    className="rounded-lg bg-slate-200 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                  >
                    Batal
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy || uploading}
                  className="rounded-lg bg-[#0f2557] text-white px-4 py-1.5 text-xs font-bold"
                >
                  {editAnnId ? 'Simpan' : 'Publikasikan'}
                </button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            {announcements.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                Belum ada pengumuman atau berita.
              </div>
            ) : (
              announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-blue-700 dark:text-blue-400">
                      <span>{a.category}</span>
                      {a.is_pinned && <span className="text-amber-600">📌 Pin</span>}
                      {!a.is_published && <span className="text-slate-400">(Draft)</span>}
                    </div>
                    <h3 className="text-sm font-bold mt-0.5">{a.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                      {a.summary || a.content}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>👁️ {a.views_count} dibuka</span>
                      <span>•</span>
                      <span>📖 {a.reads_count} dibaca</span>
                      <span>•</span>
                      <span>📤 {a.shares_count} dibagikan</span>
                    </div>
                    {a.is_published && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400">
                            Bagikan ke Medsos:
                          </span>
                          <Link
                            href={`/berita/${a.id}`}
                            target="_blank"
                            className="text-[11px] font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
                          >
                            Buka Link Berita ↗
                          </Link>
                        </div>
                        <ShareNewsButtons
                          articleId={a.id}
                          title={a.title}
                          summary={a.summary}
                          compact
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditAnnId(a.id)
                        setAnnTitle(a.title)
                        setAnnCategory(
                          a.category as 'pengumuman' | 'berita' | 'agenda' | 'regulasi'
                        )
                        setAnnSummary(a.summary ?? '')
                        setAnnContent(a.content)
                        setAnnCover(a.cover_url ?? '')
                        setAnnPinned(a.is_pinned)
                        setAnnPublished(a.is_published)
                      }}
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: 'Hapus Pengumuman?',
                          message: `Hapus "${a.title}"?`,
                          confirmLabel: 'Hapus',
                          variant: 'danger',
                          onConfirm: async () => {
                            await supabase.from('pengkab_announcements').delete().eq('id', a.id)
                            refresh()
                          },
                        })
                      }
                      className="rounded-lg bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 px-3 py-1.5 text-xs font-bold"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3B: STATISTIK & GRAFIK PENGUNJUNG BERITA */}
      {tab === 'analytics' && <NewsAnalyticsDashboard announcements={announcements} />}

      {/* TAB 4: VALIDASI KEANGGOTAAN ATLET BARU */}
      {tab === 'memberships' && (
        <div className="space-y-3">
          {memberships.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
              Belum ada permohonan keanggotaan atlet baru.
            </div>
          ) : (
            memberships.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold">{req.full_name}</h3>
                    <p className="text-xs text-slate-500">
                      PB Tujuan: <strong>{clubMap.get(req.club_id) ?? 'PB'}</strong> • ID PBSI:{' '}
                      <strong>{req.pbsi_id}</strong> • NIK: <strong>{req.nik}</strong>
                    </p>
                    {req.club_note && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        Catatan Admin PB: <em>{req.club_note}</em>
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-[11px] font-bold">
                    {req.status === 'pending_club'
                      ? '⏳ Menunggu Verifikasi PB'
                      : req.status === 'pending_pengkab'
                        ? '🏛️ Menunggu Validasi Pengkab'
                        : req.status === 'approved'
                          ? '✅ Sah & Aktif'
                          : '❌ Ditolak'}
                  </span>
                </div>

                {(req.status === 'pending_pengkab' || req.status === 'pending_club') && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <input
                      type="text"
                      value={noteById[req.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Catatan validasi Pengkab (opsional)..."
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
                        ✓{' '}
                        {req.status === 'pending_pengkab'
                          ? 'Validasi & Sahkan Anggota PB'
                          : 'Setujui Tahap PB'}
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

      {/* TAB 5: KELOLA PB ANGGOTA PENUH (TAMBAH, EDIT, GABUNGKAN, HAPUS) */}
      {tab === 'clubs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <input
                type="text"
                value={clubSearch}
                onChange={(e) => setClubSearch(e.target.value)}
                placeholder="Cari nama PB, kecamatan, asal daerah..."
                className="flex-1 min-w-[200px] rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs"
              />
              <select
                value={clubScopeFilter}
                onChange={(e) =>
                  setClubScopeFilter(
                    e.target.value as
                      | 'all'
                      | 'pohuwato_member'
                      | 'pohuwato_non_member'
                      | 'external_guest'
                  )
                }
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold"
              >
                <option value="all">Semua Jenis PB ({clubs.length})</option>
                <option value="pohuwato_member">🏛️ Anggota PBSI Pohuwato</option>
                <option value="pohuwato_non_member">🏸 Lokal Non-Anggota</option>
                <option value="external_guest">✈️ PB Tamu Luar</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => openClubForm()}
              className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-4 py-2 text-xs font-bold shadow-sm"
            >
              + Tambah PB Baru
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredClubs.map((c) => {
              const athCount = athleteCountByClub.get(c.id) ?? 0
              return (
                <div
                  key={c.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold truncate">{c.name}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            c.club_scope === 'external_guest'
                              ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'
                              : c.club_scope === 'pohuwato_non_member'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                : 'bg-blue-100 text-[#0f2557] dark:bg-blue-500/20 dark:text-blue-300'
                          }`}
                        >
                          {c.club_scope === 'external_guest'
                            ? `✈️ Tamu (${c.origin_region || 'Luar'})`
                            : c.club_scope === 'pohuwato_non_member'
                              ? '🏸 Lokal Non-Anggota'
                              : '🏛️ Anggota Pohuwato'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {c.district ? `Kec. ${c.district}` : c.origin_region || 'Kab. Pohuwato'} •
                        Status: <strong className="uppercase">{c.status}</strong>
                      </p>
                      <Link
                        href={`/portal/master-atlet?club=${c.id}`}
                        className="inline-block mt-1.5 text-[11px] font-bold text-[#0f2557] dark:text-blue-400 hover:underline"
                      >
                        🏸 {athCount} Atlet Terdaftar →
                      </Link>
                    </div>
                    <select
                      value={c.club_scope}
                      disabled={busy}
                      onChange={(e) =>
                        void handleToggleClubScope(
                          c.id,
                          e.target.value as
                            | 'pohuwato_member'
                            | 'pohuwato_non_member'
                            | 'external_guest'
                        )
                      }
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2 py-1.5 text-[11px] font-bold shrink-0"
                      title="Ubah klasifikasi PB"
                    >
                      <option value="pohuwato_member">🏛️ Anggota PBSI</option>
                      <option value="pohuwato_non_member">🏸 Lokal Non-Anggota</option>
                      <option value="external_guest">✈️ PB Tamu Luar</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200 dark:border-slate-800">
                    <div>
                      {c.status !== 'active' ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateClubStatus(c.id, 'active')}
                          className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-[11px] font-bold"
                        >
                          ✓ Aktifkan / Sahkan
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateClubStatus(c.id, 'inactive')}
                          className="rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1.5 text-[11px] font-bold"
                        >
                          Nonaktifkan
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => openClubForm(c)}
                        className="rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        ✏️ Edit
                      </button>
                      {clubs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMergeSourceClub(c)
                            const other = clubs.find((x) => x.id !== c.id)
                            setMergeTargetClubId(other?.id ?? '')
                          }}
                          className="rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2.5 py-1.5 text-[11px] font-bold"
                        >
                          🔗 Gabung
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteClub(c)}
                        className="rounded-lg bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        🗑️ Hapus
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit PB */}
      {showClubModal && (
        <div
          onClick={() => setShowClubModal(false)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-2xl w-full p-6 max-h-[92vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                {editingClubId ? 'Edit Data PB & Pengurus' : 'Tambah PB Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowClubModal(false)}
                className="rounded-lg bg-slate-200 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveClubModal} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Nama Resmi PB *</label>
                  <input
                    type="text"
                    required
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={clubStatus}
                    onChange={(e) =>
                      setClubStatus(e.target.value as 'active' | 'pending' | 'inactive')
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  >
                    <option value="active">Aktif / Sah</option>
                    <option value="pending">Menunggu</option>
                    <option value="inactive">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Klasifikasi PB</label>
                  <select
                    value={clubScope}
                    onChange={(e) =>
                      setClubScope(
                        e.target.value as
                          | 'pohuwato_member'
                          | 'pohuwato_non_member'
                          | 'external_guest'
                      )
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold"
                  >
                    <option value="pohuwato_member">🏛️ Anggota Resmi PBSI Pohuwato</option>
                    <option value="pohuwato_non_member">🏸 Lokal Pohuwato (Non-Anggota)</option>
                    <option value="external_guest">✈️ PB Tamu / Luar Daerah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Asal Daerah</label>
                  <input
                    type="text"
                    value={clubOrigin}
                    onChange={(e) => setClubOrigin(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">ID PBSI PB</label>
                  <input
                    type="text"
                    value={clubPbsiId}
                    onChange={(e) => setClubPbsiId(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tautkan Akun Admin PB</label>
                  <select
                    value={clubAdminUserId}
                    onChange={(e) => setClubAdminUserId(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                  >
                    <option value="">-- Belum Ditautkan --</option>
                    {pbAdmins.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.full_name} {a.club_name ? `(${a.club_name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={clubChair}
                  onChange={(e) => setClubChair(e.target.value)}
                  placeholder="Nama Ketua PB"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubSec}
                  onChange={(e) => setClubSec(e.target.value)}
                  placeholder="Nama Sekretaris"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubTreas}
                  onChange={(e) => setClubTreas(e.target.value)}
                  placeholder="Nama Bendahara"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubCoach}
                  onChange={(e) => setClubCoach(e.target.value)}
                  placeholder="Nama Pelatih Kepala"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubOfficial}
                  onChange={(e) => setClubOfficial(e.target.value)}
                  placeholder="Nama Official"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubPhone}
                  onChange={(e) => setClubPhone(e.target.value)}
                  placeholder="No. WhatsApp PB"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubDistrict}
                  onChange={(e) => setClubDistrict(e.target.value)}
                  placeholder="Kecamatan"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubSk}
                  onChange={(e) => setClubSk(e.target.value)}
                  placeholder="Nomor SK PB"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  value={clubEmail}
                  onChange={(e) => setClubEmail(e.target.value)}
                  placeholder="Email PB"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={clubAddress}
                  onChange={(e) => setClubAddress(e.target.value)}
                  placeholder="Alamat / GOR Latihan"
                  className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <label className="cursor-pointer rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold">
                  {uploading ? 'Mengompres...' : clubLogo ? '✓ Logo siap (Ganti)' : '📷 Upload Logo PB'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void uploadSquare(f, 'clubs', setClubLogo)
                      e.target.value = ''
                    }}
                    className="hidden"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowClubModal(false)}
                    className="rounded-xl bg-slate-200 dark:bg-slate-800 px-4 py-2 text-xs font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={busy || uploading}
                    className="rounded-xl bg-[#0f2557] text-white px-5 py-2 text-xs font-bold disabled:opacity-50"
                  >
                    {busy ? 'Menyimpan...' : 'Simpan PB'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Gabungkan PB Duplikat */}
      {mergeSourceClub && (
        <div
          onClick={() => setMergeSourceClub(null)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h2 className="text-base font-extrabold">🔗 Gabungkan PB Duplikat</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Seluruh atlet dari <strong>{mergeSourceClub.name}</strong> akan dipindahkan ke PB
              tujuan, lalu <strong>{mergeSourceClub.name}</strong> akan dihapus.
            </p>
            <form onSubmit={handleMergeClubs} className="space-y-3">
              <select
                required
                value={mergeTargetClubId}
                onChange={(e) => setMergeTargetClubId(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              >
                {clubs
                  .filter((c) => c.id !== mergeSourceClub.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMergeSourceClub(null)}
                  className="rounded-xl bg-slate-200 dark:bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy || !mergeTargetClubId}
                  className="rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 text-xs font-bold"
                >
                  {busy ? 'Menggabungkan...' : 'Ya, Gabungkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  )
}

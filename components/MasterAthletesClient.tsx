'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import type { Gender, Tables } from '@/utils/database.types'
import { prepareDocumentUpload, resizeAndCropSquareImage } from '@/utils/imageUpload'
import ConfirmModal, { type ConfirmDialogState } from '@/components/ConfirmModal'

function makeStoragePath(userId: string, prefix: string, ext: string) {
  return `${userId}/${prefix}-${Date.now()}.${ext}`
}

async function fetchMasterAthletesBundle(supabase: ReturnType<typeof createClient>) {
  const [athletesRes, clubsRes] = await Promise.all([
    supabase.from('athletes').select('*').order('full_name', { ascending: true }),
    supabase.from('clubs').select('*').order('name', { ascending: true }),
  ])
  return { athletesRes, clubsRes }
}

export default function MasterAthletesClient({
  userId,
  initialClubId = 'all',
}: {
  userId: string
  initialClubId?: string
}) {
  const [athletes, setAthletes] = useState<Tables<'athletes'>[]>([])
  const [clubs, setClubs] = useState<Tables<'clubs'>[]>([])

  const [search, setSearch] = useState('')
  const [clubFilter, setClubFilter] = useState<string>(initialClubId)
  const [genderFilter, setGenderFilter] = useState<'all' | Gender>('all')
  const [completenessFilter, setCompletenessFilter] = useState<
    'all' | 'missing_id' | 'missing_docs' | 'complete'
  >('all')
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')

  // Bulk move PB
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkTargetClubId, setBulkTargetClubId] = useState('')

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [uploadingField, setUploadingField] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null)

  // Modal Detail & Form Tambah/Edit
  const [detailAthlete, setDetailAthlete] = useState<Tables<'athletes'> | null>(null)
  const [showFormModal, setShowFormModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [fullName, setFullName] = useState('')
  const [nickname, setNickname] = useState('')
  const [gender, setGender] = useState<Gender>('M')
  const [birthPlace, setBirthPlace] = useState('')
  const [birthDate, setBirthDate] = useState('2005-01-01')
  const [clubId, setClubId] = useState('')
  const [pbsiId, setPbsiId] = useState('')
  const [nik, setNik] = useState('')
  const [ktpAddress, setKtpAddress] = useState('')
  const [domicileAddress, setDomicileAddress] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [ktpPhotoUrl, setKtpPhotoUrl] = useState('')
  const [domicileDocUrl, setDomicileDocUrl] = useState('')
  const [skDocUrl, setSkDocUrl] = useState('')
  const [otherDocUrl, setOtherDocUrl] = useState('')
  const [otherDocLabel, setOtherDocLabel] = useState('')

  const router = useRouter()
  const supabase = createClient()

  const applyBundle = useCallback(
    (res: Awaited<ReturnType<typeof fetchMasterAthletesBundle>>) => {
      if (res.athletesRes.error) {
        setErrorMsg(`Gagal memuat daftar atlet: ${res.athletesRes.error.message}`)
      } else {
        setAthletes(res.athletesRes.data ?? [])
        setClubs(res.clubsRes.data ?? [])
      }
      setLoading(false)
    },
    []
  )

  useEffect(() => {
    let active = true
    void fetchMasterAthletesBundle(supabase).then((res) => {
      if (active) applyBundle(res)
    })
    return () => {
      active = false
    }
  }, [supabase, applyBundle])

  const refresh = () => {
    void fetchMasterAthletesBundle(supabase).then(applyBundle)
  }

  const clubsById = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs])

  const openForm = (existing?: Tables<'athletes'>) => {
    setErrorMsg('')
    setSuccessMsg('')
    if (existing) {
      setEditingId(existing.id)
      setFullName(existing.full_name)
      setNickname(existing.nickname ?? '')
      setGender(existing.gender)
      setBirthPlace(existing.birth_place ?? '')
      setBirthDate(existing.birth_date)
      setClubId(existing.club_id ?? '')
      setPbsiId(existing.pbsi_id ?? '')
      setNik(existing.nik ?? '')
      setKtpAddress(existing.ktp_address ?? '')
      setDomicileAddress(existing.domicile_address ?? '')
      setPhotoUrl(existing.photo_url ?? '')
      setKtpPhotoUrl(existing.ktp_photo_url ?? '')
      setDomicileDocUrl(existing.domicile_doc_url ?? '')
      setSkDocUrl(existing.sk_doc_url ?? '')
      setOtherDocUrl(existing.other_doc_url ?? '')
      setOtherDocLabel(existing.other_doc_label ?? '')
    } else {
      setEditingId(null)
      setFullName('')
      setNickname('')
      setGender('M')
      setBirthPlace('')
      setBirthDate('2005-01-01')
      setClubId(clubFilter !== 'all' && clubFilter !== 'none' ? clubFilter : '')
      setPbsiId('')
      setNik('')
      setKtpAddress('')
      setDomicileAddress('')
      setPhotoUrl('')
      setKtpPhotoUrl('')
      setDomicileDocUrl('')
      setSkDocUrl('')
      setOtherDocUrl('')
      setOtherDocLabel('')
    }
    setShowFormModal(true)
  }

  const handleUploadFacePhoto = async (file: File) => {
    setUploadingField('photo')
    setErrorMsg('')
    try {
      const processed = await resizeAndCropSquareImage(file, 512, 0.85)
      const path = makeStoragePath(userId, 'master-face', 'webp')
      const { error } = await supabase.storage
        .from('athlete-photos')
        .upload(path, processed, { upsert: true, contentType: 'image/webp' })
      if (error) throw error
      const { data } = supabase.storage.from('athlete-photos').getPublicUrl(path)
      setPhotoUrl(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah foto.')
    } finally {
      setUploadingField(null)
    }
  }

  const handleUploadDoc = async (
    file: File,
    field: 'ktp' | 'domicile' | 'sk' | 'other'
  ) => {
    setUploadingField(field)
    setErrorMsg('')
    try {
      const { file: prepared, ext, contentType } = await prepareDocumentUpload(file)
      const path = makeStoragePath(userId, `master-${field}`, ext)
      const { error } = await supabase.storage
        .from('athlete-photos')
        .upload(path, prepared, { upsert: true, contentType })
      if (error) throw error
      const { data } = supabase.storage.from('athlete-photos').getPublicUrl(path)
      if (field === 'ktp') setKtpPhotoUrl(data.publicUrl)
      else if (field === 'domicile') setDomicileDocUrl(data.publicUrl)
      else if (field === 'sk') setSkDocUrl(data.publicUrl)
      else setOtherDocUrl(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah berkas.')
    } finally {
      setUploadingField(null)
    }
  }

  const handleSaveAthlete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim() || !birthDate) {
      setErrorMsg('Nama lengkap dan tanggal lahir wajib diisi.')
      return
    }
    if (!editingId && !pbsiId.trim() && !nik.trim()) {
      setErrorMsg('Untuk atlet baru, wajib mengisi minimal salah satu: ID PBSI atau NIK.')
      return
    }

    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')

    const chosenClub = clubId ? clubsById.get(clubId) : undefined

    const payload = {
      full_name: fullName.trim(),
      nickname: nickname.trim() || null,
      gender,
      birth_place: birthPlace.trim() || null,
      birth_date: birthDate,
      club_id: chosenClub?.id ?? null,
      club_name: chosenClub?.name ?? null,
      club_admin_id: chosenClub?.admin_user_id ?? null,
      pbsi_id: pbsiId.trim() || null,
      nik: nik.trim() || null,
      ktp_address: ktpAddress.trim() || null,
      domicile_address: domicileAddress.trim() || null,
      photo_url: photoUrl || null,
      ktp_photo_url: ktpPhotoUrl || null,
      domicile_doc_url: domicileDocUrl || null,
      sk_doc_url: skDocUrl || null,
      other_doc_url: otherDocUrl || null,
      other_doc_label: otherDocLabel.trim() || null,
    }

    const { error } = editingId
      ? await supabase.from('athletes').update(payload).eq('id', editingId)
      : await supabase.from('athletes').insert({ ...payload, created_by: userId })

    setBusy(false)
    if (error) {
      setErrorMsg(
        error.code === '23505'
          ? 'ID PBSI atau NIK sudah dipakai oleh atlet lain.'
          : `Gagal menyimpan data atlet: ${error.message}`
      )
      return
    }

    setShowFormModal(false)
    setSuccessMsg(
      editingId
        ? `Data atlet "${fullName.trim()}" berhasil diperbarui.`
        : `Atlet baru "${fullName.trim()}" berhasil ditambahkan.`
    )
    refresh()
    router.refresh()
  }

  const handleDeleteAthlete = (a: Tables<'athletes'>) => {
    setConfirmDialog({
      title: `Hapus Atlet "${a.full_name}"?`,
      message:
        'Atlet akan dihapus permanen dari database bersama (Portal PBSI & Badminton Planner), termasuk pendaftaran turnamen yang terikat pada atlet ini.',
      confirmLabel: 'Ya, Hapus Permanen',
      variant: 'danger',
      onConfirm: async () => {
        setBusy(true)
        const { error } = await supabase.from('athletes').delete().eq('id', a.id)
        setBusy(false)
        if (error) {
          setErrorMsg(`Gagal menghapus atlet: ${error.message}`)
          return
        }
        setSelectedIds((prev) => prev.filter((id) => id !== a.id))
        setSuccessMsg(`Atlet "${a.full_name}" berhasil dihapus.`)
        refresh()
        router.refresh()
      },
    })
  }

  const handleBulkMoveClub = async () => {
    if (selectedIds.length === 0 || !bulkTargetClubId) return
    const target = clubsById.get(bulkTargetClubId)
    if (!target) return

    setConfirmDialog({
      title: `Pindahkan ${selectedIds.length} Atlet ke ${target.name}?`,
      message: `Seluruh ${selectedIds.length} atlet terpilih akan dipindahkan ke PB "${target.name}" secara otomatis.`,
      confirmLabel: 'Ya, Pindahkan',
      variant: 'warning',
      onConfirm: async () => {
        setBusy(true)
        const { error } = await supabase
          .from('athletes')
          .update({
            club_id: target.id,
            club_name: target.name,
            club_admin_id: target.admin_user_id ?? null,
          })
          .in('id', selectedIds)
        setBusy(false)
        if (error) {
          setErrorMsg(`Gagal memindahkan PB massal: ${error.message}`)
          return
        }
        setSuccessMsg(`${selectedIds.length} atlet berhasil dipindahkan ke ${target.name}.`)
        setSelectedIds([])
        setBulkTargetClubId('')
        refresh()
      },
    })
  }

  const filteredAthletes = useMemo(() => {
    const q = search.trim().toLowerCase()
    return athletes.filter((a) => {
      if (clubFilter === 'none' && a.club_id) return false
      if (clubFilter !== 'all' && clubFilter !== 'none' && a.club_id !== clubFilter) return false
      if (genderFilter !== 'all' && a.gender !== genderFilter) return false

      const hasId = Boolean(a.pbsi_id?.trim() || a.nik?.trim())
      const hasDocs = Boolean(a.photo_url && a.ktp_photo_url)
      if (completenessFilter === 'missing_id' && hasId) return false
      if (completenessFilter === 'missing_docs' && hasDocs) return false
      if (completenessFilter === 'complete' && (!hasId || !hasDocs)) return false

      if (!q) return true
      return (
        a.full_name.toLowerCase().includes(q) ||
        (a.nickname ?? '').toLowerCase().includes(q) ||
        (a.pbsi_id ?? '').toLowerCase().includes(q) ||
        (a.nik ?? '').toLowerCase().includes(q) ||
        (a.club_name ?? '').toLowerCase().includes(q)
      )
    })
  }, [athletes, clubFilter, genderFilter, completenessFilter, search])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredAthletes.map((a) => a.id)
    const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id))
    if (allChecked) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])))
    }
  }

  const stats = useMemo(() => {
    let withId = 0
    let missingId = 0
    let linkedAccount = 0
    for (const a of athletes) {
      if (a.pbsi_id?.trim() || a.nik?.trim()) withId++
      else missingId++
      if (a.user_id) linkedAccount++
    }
    return { total: athletes.length, withId, missingId, linkedAccount }
  }, [athletes])

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Manajemen Master Atlet (Super Admin)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tambah, edit biodata &amp; 5 berkas, pindah PB massal, dan hapus atlet secara terpusat.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openForm()}
          className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-4 py-2.5 text-xs sm:text-sm font-bold transition shadow-sm"
        >
          + Tambah Atlet Baru
        </button>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Total Atlet</p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Sudah Ada ID PBSI / NIK</p>
          <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
            {stats.withId}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Belum Ada ID / NIK</p>
          <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1">
            {stats.missingId}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Akun Atlet Tersinkron</p>
          <p className="text-2xl font-extrabold text-[#0f2557] dark:text-blue-400 mt-1">
            {stats.linkedAccount}
          </p>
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

      {/* Filter & View Switcher */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, panggilan, ID PBSI, NIK, nama PB..."
          className="md:col-span-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs"
        />
        <select
          value={clubFilter}
          onChange={(e) => setClubFilter(e.target.value)}
          className="md:col-span-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
        >
          <option value="all">Semua PB ({clubs.length})</option>
          <option value="none">Tanpa PB</option>
          {clubs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value as 'all' | Gender)}
          className="md:col-span-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
        >
          <option value="all">Semua Gender</option>
          <option value="M">Putra (M)</option>
          <option value="F">Putri (F)</option>
        </select>
        <select
          value={completenessFilter}
          onChange={(e) =>
            setCompletenessFilter(
              e.target.value as 'all' | 'missing_id' | 'missing_docs' | 'complete'
            )
          }
          className="md:col-span-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
        >
          <option value="all">Semua Data</option>
          <option value="missing_id">Tanpa ID / NIK</option>
          <option value="missing_docs">Belum Lengkap Berkas</option>
          <option value="complete">Lengkap</option>
        </select>
        <div className="md:col-span-1 flex rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`flex-1 rounded-lg py-1 ${
              viewMode === 'table' ? 'bg-[#0f2557] text-white' : 'text-slate-500'
            }`}
            title="Tampilan Tabel"
          >
            ☰
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex-1 rounded-lg py-1 ${
              viewMode === 'grid' ? 'bg-[#0f2557] text-white' : 'text-slate-500'
            }`}
            title="Tampilan Kartu"
          >
            ⊞
          </button>
        </div>
      </div>

      {/* Bar Pindah PB Massal */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold text-[#0f2557] dark:text-blue-200">
            ✓ {selectedIds.length} atlet dipilih
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkTargetClubId}
              onChange={(e) => setBulkTargetClubId(e.target.value)}
              className="rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs"
            >
              <option value="">-- Pilih PB Tujuan --</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!bulkTargetClubId || busy}
              onClick={() => void handleBulkMoveClub()}
              className="rounded-lg bg-[#0f2557] text-white px-3.5 py-1.5 text-xs font-bold disabled:opacity-40"
            >
              Pindah PB Massal
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg bg-slate-200 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Daftar Atlet */}
      {loading ? (
        <p className="text-center text-sm text-slate-500 py-10">Memuat data atlet...</p>
      ) : filteredAthletes.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
          Tidak ada atlet yang cocok dengan filter pencarian.
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={
                      filteredAthletes.length > 0 &&
                      filteredAthletes.every((a) => selectedIds.includes(a.id))
                    }
                    onChange={toggleSelectAllVisible}
                  />
                </th>
                <th className="px-3 py-3">Atlet</th>
                <th className="px-3 py-3">PB / Klub</th>
                <th className="px-3 py-3">ID PBSI / NIK</th>
                <th className="px-3 py-3 text-center">Gender</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredAthletes.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(a.id)}
                      onChange={() => toggleSelect(a.id)}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      {a.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={a.photo_url}
                          alt={a.full_name}
                          className="w-8 h-8 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#0f2557]/10 text-[#0f2557] dark:text-blue-300 font-bold flex items-center justify-center shrink-0">
                          {a.full_name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{a.full_name}</p>
                        <p className="text-[10px] text-slate-500">
                          {a.birth_date}
                          {a.user_id ? ' • ✓ Akun aktif' : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-medium">{a.club_name || '-'}</td>
                  <td className="px-3 py-2.5">
                    <p>PBSI: {a.pbsi_id || '-'}</p>
                    <p className="text-[10px] text-slate-500">NIK: {a.nik || '-'}</p>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-bold">
                      {a.gender === 'M' ? 'Putra' : 'Putri'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setDetailAthlete(a)}
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      Detail
                    </button>
                    <button
                      type="button"
                      onClick={() => openForm(a)}
                      className="rounded-lg bg-[#0f2557] text-white px-2.5 py-1 font-bold hover:bg-blue-900"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAthlete(a)}
                      className="rounded-lg bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 px-2.5 py-1 font-bold hover:bg-red-200"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAthletes.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(a.id)}
                  onChange={() => toggleSelect(a.id)}
                  className="mt-1"
                />
                {a.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={a.photo_url}
                    alt={a.full_name}
                    className="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#0f2557]/10 text-[#0f2557] dark:text-blue-300 font-bold flex items-center justify-center shrink-0">
                    {a.full_name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{a.full_name}</p>
                  <p className="text-xs text-slate-500 truncate">{a.club_name || 'Tanpa PB'}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    ID: {a.pbsi_id || '-'} • NIK: {a.nik || '-'}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-1.5 border-t border-slate-200 dark:border-slate-800 pt-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDetailAthlete(a)}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-bold"
                >
                  Detail
                </button>
                <button
                  type="button"
                  onClick={() => openForm(a)}
                  className="rounded-lg bg-[#0f2557] text-white px-2.5 py-1 font-bold"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteAthlete(a)}
                  className="rounded-lg bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 px-2.5 py-1 font-bold"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Atlet */}
      {showFormModal && (
        <div
          onClick={() => setShowFormModal(false)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-2xl w-full p-6 max-h-[92vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                {editingId ? 'Edit Data Atlet' : 'Tambah Atlet Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded-lg bg-slate-200 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAthlete} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">ID PBSI</label>
                  <input
                    type="text"
                    value={pbsiId}
                    onChange={(e) => setPbsiId(e.target.value)}
                    placeholder="Jika ada"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    NIK (Wajib jika tanpa ID PBSI)
                  </label>
                  <input
                    type="text"
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    placeholder="16 digit NIK"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Panggilan</label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  >
                    <option value="M">Putra (M)</option>
                    <option value="F">Putri (F)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tempat Lahir</label>
                  <input
                    type="text"
                    value={birthPlace}
                    onChange={(e) => setBirthPlace(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Lahir *</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">PB / Klub</label>
                <select
                  value={clubId}
                  onChange={(e) => setClubId(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  <option value="">-- Tanpa PB --</option>
                  {clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Alamat KTP</label>
                  <textarea
                    rows={2}
                    value={ktpAddress}
                    onChange={(e) => setKtpAddress(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Alamat Domisili</label>
                  <textarea
                    rows={2}
                    value={domicileAddress}
                    onChange={(e) => setDomicileAddress(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* 5 Berkas */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 text-xs">
                <p className="font-bold text-[#0f2557] dark:text-blue-300">
                  📎 Foto &amp; 5 Berkas (Kompres Otomatis)
                </p>
                {(
                  [
                    { key: 'photo', label: 'Foto Wajah', url: photoUrl, isFace: true },
                    { key: 'ktp', label: 'Foto KTP', url: ktpPhotoUrl, isFace: false },
                    { key: 'domicile', label: 'Dokumen Domisili', url: domicileDocUrl, isFace: false },
                    { key: 'sk', label: 'Dokumen SK', url: skDocUrl, isFace: false },
                    { key: 'other', label: 'Dokumen Lain', url: otherDocUrl, isFace: false },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-1.5 last:border-0 last:pb-0"
                  >
                    <span>
                      <strong>{item.label}:</strong>{' '}
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                        >
                          ✓ Lihat
                        </a>
                      ) : (
                        <span className="text-slate-400">Belum</span>
                      )}
                    </span>
                    <label className="cursor-pointer rounded-lg bg-[#0f2557] text-white px-2.5 py-1 text-[11px] font-bold">
                      {uploadingField === item.key ? 'Mengompres...' : 'Upload'}
                      <input
                        type="file"
                        accept={item.isFace ? 'image/*' : 'image/*,.pdf'}
                        disabled={uploadingField !== null}
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) {
                            if (item.isFace) void handleUploadFacePhoto(f)
                            else void handleUploadDoc(f, item.key)
                          }
                          e.target.value = ''
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                ))}
                <input
                  type="text"
                  value={otherDocLabel}
                  onChange={(e) => setOtherDocLabel(e.target.value)}
                  placeholder="Keterangan dokumen lain (opsional)"
                  className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="rounded-xl bg-slate-200 dark:bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy || uploadingField !== null}
                  className="rounded-xl bg-[#0f2557] text-white px-5 py-2 text-xs font-bold disabled:opacity-50"
                >
                  {busy ? 'Menyimpan...' : 'Simpan Atlet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Atlet */}
      {detailAthlete && (
        <div
          onClick={() => setDetailAthlete(null)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3.5">
              {detailAthlete.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={detailAthlete.photo_url}
                  alt={detailAthlete.full_name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-[#0f2557]"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#0f2557] text-white text-xl font-extrabold flex items-center justify-center">
                  {detailAthlete.full_name.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-base font-extrabold">{detailAthlete.full_name}</h3>
                <p className="text-xs text-slate-500">PB: {detailAthlete.club_name || '-'}</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1.5">
              <p><strong>ID PBSI:</strong> {detailAthlete.pbsi_id || '-'}</p>
              <p><strong>NIK:</strong> {detailAthlete.nik || '-'}</p>
              <p><strong>Gender:</strong> {detailAthlete.gender === 'M' ? 'Putra' : 'Putri'}</p>
              <p><strong>TTL:</strong> {detailAthlete.birth_place || '-'}, {detailAthlete.birth_date}</p>
              <p><strong>Alamat KTP:</strong> {detailAthlete.ktp_address || '-'}</p>
              <p><strong>Domisili:</strong> {detailAthlete.domicile_address || '-'}</p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  href={`/verifikasi/atlet/${detailAthlete.id}`}
                  target="_blank"
                  className="rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 font-bold"
                >
                  🪪 Cek e-KTA QR ↗
                </Link>
                {detailAthlete.ktp_photo_url && (
                  <a
                    href={detailAthlete.ktp_photo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-slate-200 dark:bg-slate-800 px-2.5 py-1 font-bold"
                  >
                    KTP
                  </a>
                )}
                {detailAthlete.domicile_doc_url && (
                  <a
                    href={detailAthlete.domicile_doc_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-slate-200 dark:bg-slate-800 px-2.5 py-1 font-bold"
                  >
                    Domisili
                  </a>
                )}
                {detailAthlete.sk_doc_url && (
                  <a
                    href={detailAthlete.sk_doc_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-slate-200 dark:bg-slate-800 px-2.5 py-1 font-bold"
                  >
                    SK
                  </a>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = detailAthlete
                  setDetailAthlete(null)
                  openForm(target)
                }}
                className="rounded-xl bg-[#0f2557] text-white px-4 py-2 text-xs font-bold"
              >
                Edit Atlet
              </button>
              <button
                type="button"
                onClick={() => setDetailAthlete(null)}
                className="rounded-xl bg-slate-200 dark:bg-slate-800 px-4 py-2 text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  )
}

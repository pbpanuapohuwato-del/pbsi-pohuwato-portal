'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import type { AppRole, Tables } from '@/utils/database.types'
import { prepareDocumentUpload } from '@/utils/imageUpload'
import { downloadTransferDecisionPdf } from '@/utils/portalPdf'
import ConfirmModal, { type ConfirmDialogState } from '@/components/ConfirmModal'

type TransferStatus =
  | 'pending_target_club'
  | 'pending_origin_club'
  | 'pending_pengkab'
  | 'approved'
  | 'rejected'
  | 'cancelled'

const STATUS_BADGE: Record<TransferStatus, { label: string; style: string }> = {
  pending_target_club: {
    label: 'Tahap 1: Menunggu Persetujuan PB Tujuan',
    style: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300',
  },
  pending_origin_club: {
    label: 'Tahap 2: Menunggu Persetujuan PB Asal',
    style: 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-300',
  },
  pending_pengkab: {
    label: 'Tahap 3: Menunggu Validasi Pengkab PBSI',
    style: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  approved: {
    label: 'Disahkan • Aktif di PB Baru',
    style: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  rejected: {
    label: 'Ditolak',
    style: 'bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-300',
  },
  cancelled: {
    label: 'Dibatalkan',
    style: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  },
}

async function fetchTransfersBundle(
  supabase: ReturnType<typeof createClient>,
  userId: string
) {
  const [transfersRes, clubsRes, athletesRes, myAthleteRes, ownedClubsRes, managedClubsRes] =
    await Promise.all([
      supabase
        .from('athlete_transfer_requests')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('clubs')
        .select('*')
        .eq('status', 'active')
        .eq('club_scope', 'pohuwato_member')
        .order('name', { ascending: true }),
      supabase.from('athletes').select('id, full_name, pbsi_id, nik, club_id, club_name, photo_url'),
      supabase.from('athletes').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('clubs').select('id').eq('admin_user_id', userId),
      supabase.from('club_managers').select('club_id').eq('user_id', userId),
    ])

  return { transfersRes, clubsRes, athletesRes, myAthleteRes, ownedClubsRes, managedClubsRes }
}

export default function TransferPortalClient({
  userId,
  role,
  userClubId,
  orgMeta,
}: {
  userId: string
  role: AppRole
  userClubId: string | null
  orgMeta: {
    orgName: string
    orgAddress: string | null
    orgEmail: string | null
    orgWhatsapp: string | null
    orgLogoUrl: string | null
    chairpersonName: string
    secretaryName: string
  }
}) {
  const [transfers, setTransfers] = useState<Tables<'athlete_transfer_requests'>[]>([])
  const [clubs, setClubs] = useState<Tables<'clubs'>[]>([])
  const [athletesLite, setAthletesLite] = useState<
    {
      id: string
      full_name: string
      pbsi_id: string | null
      nik: string | null
      club_id: string | null
      club_name: string | null
      photo_url: string | null
    }[]
  >([])
  const [myAthlete, setMyAthlete] = useState<Tables<'athletes'> | null>(null)
  const [managedClubIds, setManagedClubIds] = useState<string[]>([])

  // Form mutasi (untuk atlet)
  const [targetClubId, setTargetClubId] = useState('')
  const [reason, setReason] = useState('')
  const [supportingDocUrl, setSupportingDocUrl] = useState('')
  const [uploadingDoc, setUploadingDoc] = useState(false)

  // Review note per request
  const [noteById, setNoteById] = useState<Record<string, string>>({})
  const [filterTab, setFilterTab] = useState<'action' | 'all'>('action')

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [downloadingSkId, setDownloadingSkId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null)

  const router = useRouter()
  const supabase = createClient()

  const applyBundle = useCallback(
    (res: Awaited<ReturnType<typeof fetchTransfersBundle>>) => {
      setTransfers(res.transfersRes.data ?? [])
      setClubs(res.clubsRes.data ?? [])
      setAthletesLite(res.athletesRes.data ?? [])
      setMyAthlete(res.myAthleteRes.data ?? null)
      const ids = new Set<string>()
      if (userClubId) ids.add(userClubId)
      for (const c of res.ownedClubsRes.data ?? []) ids.add(c.id)
      for (const m of res.managedClubsRes.data ?? []) ids.add(m.club_id)
      setManagedClubIds(Array.from(ids))
      setLoading(false)
    },
    [userClubId]
  )

  useEffect(() => {
    let active = true
    void fetchTransfersBundle(supabase, userId).then((res) => {
      if (active) applyBundle(res)
    })
    return () => {
      active = false
    }
  }, [supabase, userId, applyBundle])

  const refresh = () => {
    void fetchTransfersBundle(supabase, userId).then(applyBundle)
  }

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs])
  const athleteMap = useMemo(() => new Map(athletesLite.map((a) => [a.id, a])), [athletesLite])

  const hasActiveTransfer = useMemo(
    () =>
      transfers.some(
        (t) =>
          t.requester_user_id === userId &&
          ['pending_target_club', 'pending_origin_club', 'pending_pengkab'].includes(t.status)
      ),
    [transfers, userId]
  )

  const canReviewRequest = useCallback(
    (t: Tables<'athlete_transfer_requests'>): { canAct: boolean; stageLabel: string } => {
      if (t.status === 'pending_target_club') {
        if (role === 'super_admin' || managedClubIds.includes(t.target_club_id)) {
          return { canAct: true, stageLabel: 'Persetujuan PB Tujuan (Tahap 1)' }
        }
      }
      if (t.status === 'pending_origin_club') {
        if (role === 'super_admin' || managedClubIds.includes(t.origin_club_id)) {
          return { canAct: true, stageLabel: 'Persetujuan Pelepasan PB Asal (Tahap 2)' }
        }
      }
      if (t.status === 'pending_pengkab' && role === 'super_admin') {
        return { canAct: true, stageLabel: 'Validasi Akhir Pengkab PBSI (Tahap 3)' }
      }
      return { canAct: false, stageLabel: '' }
    },
    [role, managedClubIds]
  )

  const displayedTransfers = useMemo(() => {
    if (role === 'athlete' || filterTab === 'all') return transfers
    return transfers.filter((t) => canReviewRequest(t).canAct)
  }, [transfers, role, filterTab, canReviewRequest])

  const handleUploadSupportingDoc = async (file: File) => {
    setErrorMsg('')
    setUploadingDoc(true)
    try {
      const { file: prepared, ext, contentType } = await prepareDocumentUpload(file)
      const path = `transfers/${userId}-${Date.now()}.${ext}`
      const { error } = await supabase.storage
        .from('portal-media')
        .upload(path, prepared, { upsert: true, contentType })
      if (error) throw error
      const { data } = supabase.storage.from('portal-media').getPublicUrl(path)
      setSupportingDocUrl(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah dokumen pendukung.')
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleSubmitTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!myAthlete || !myAthlete.club_id) {
      setErrorMsg('Anda harus terdaftar resmi pada sebuah PB terlebih dahulu.')
      return
    }
    if (!targetClubId || targetClubId === myAthlete.club_id) {
      setErrorMsg('Pilih PB tujuan yang berbeda dari PB asal Anda.')
      return
    }
    if (!reason.trim()) {
      setErrorMsg('Alasan mutasi wajib diisi.')
      return
    }

    setBusy(true)
    const { error } = await supabase.from('athlete_transfer_requests').insert({
      athlete_id: myAthlete.id,
      requester_user_id: userId,
      origin_club_id: myAthlete.club_id,
      target_club_id: targetClubId,
      reason: reason.trim(),
      supporting_doc_url: supportingDocUrl || null,
      status: 'pending_target_club',
    })
    setBusy(false)

    if (error) {
      setErrorMsg(`Gagal mengajukan mutasi PB: ${error.message}`)
      return
    }

    setSuccessMsg(
      'Permohonan mutasi PB berhasil dikirim! Langkah 1: Menunggu persetujuan Ketua/Admin PB Tujuan.'
    )
    setTargetClubId('')
    setReason('')
    setSupportingDocUrl('')
    refresh()
  }

  const executeReview = async (
    requestId: string,
    action: 'approve' | 'reject' | 'cancel',
    note: string
  ) => {
    setErrorMsg('')
    setSuccessMsg('')
    setBusy(true)

    const { data, error } = await supabase.rpc('review_transfer_request', {
      p_request_id: requestId,
      p_action: action,
      p_note: note.trim() || undefined,
    })

    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }

    if (data === 'approved') {
      setSuccessMsg(
        'Mutasi PB DISAHKAN oleh Pengkab PBSI Pohuwato! Data atlet otomatis berpindah ke PB baru.'
      )
    } else if (data === 'pending_origin_club') {
      setSuccessMsg('Disetujui PB Tujuan! Diteruskan ke Tahap 2: Persetujuan PB Asal.')
    } else if (data === 'pending_pengkab') {
      setSuccessMsg(
        'Disetujui PB Asal! Diteruskan ke Tahap 3: Validasi Akhir Pengkab PBSI Pohuwato.'
      )
    } else if (data === 'rejected') {
      setSuccessMsg('Permohonan mutasi ditolak.')
    } else if (data === 'cancelled') {
      setSuccessMsg('Permohonan mutasi berhasil dibatalkan.')
    }

    refresh()
    router.refresh()
  }

  if (loading) {
    return <div className="max-w-5xl mx-auto p-6 text-sm text-slate-500">Memuat layanan mutasi...</div>
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Layanan Mutasi PB Antar-Klub
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Alur resmi perpindahan PB: <strong>1. Permohonan ke PB Tujuan</strong> →{' '}
          <strong>2. Persetujuan PB Asal</strong> →{' '}
          <strong>3. Validasi Akhir Pengkab PBSI Pohuwato</strong>.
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

      {/* FORM PENGAJUAN MUTASI (KHUSUS ATLET) */}
      {role === 'athlete' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          {!myAthlete || !myAthlete.club_id ? (
            <div className="text-sm text-amber-800 dark:text-amber-300 space-y-2">
              <p className="font-bold">Akun Anda belum terdaftar resmi pada sebuah PB.</p>
              <p className="text-xs">
                Silakan sinkronkan ID PBSI &amp; NIK atau ajukan keanggotaan PB terlebih dahulu di
                halaman Data Atlet.
              </p>
              <Link
                href="/portal/atlet"
                className="inline-block rounded-lg bg-[#0f2557] text-white px-4 py-2 text-xs font-bold"
              >
                Ke Halaman Data Atlet →
              </Link>
            </div>
          ) : hasActiveTransfer ? (
            <div className="rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 p-4 text-xs text-blue-900 dark:text-blue-200">
              Anda sedang memiliki permohonan mutasi PB yang masih diproses. Pantau progresnya pada
              daftar di bawah ini.
            </div>
          ) : (
            <form onSubmit={handleSubmitTransfer} className="space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Ajukan Permohonan Mutasi PB Baru
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">PB Asal Saat Ini</label>
                  <input
                    type="text"
                    readOnly
                    value={myAthlete.club_name || '-'}
                    className="w-full rounded-xl bg-slate-200/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-600 dark:text-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">PB Tujuan *</label>
                  <select
                    required
                    value={targetClubId}
                    onChange={(e) => setTargetClubId(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm"
                  >
                    <option value="">-- Pilih PB Tujuan --</option>
                    {clubs
                      .filter((c) => c.id !== myAthlete.club_id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.district ? `(Kec. ${c.district})` : ''}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Alasan Permohonan Mutasi *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Jelaskan alasan pindah PB (misal: pindah domisili, penyesuaian jadwal latihan, dll.)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-xs">
                <span>
                  <strong>Surat / Dokumen Pendukung (Opsional):</strong>{' '}
                  {supportingDocUrl ? (
                    <a
                      href={supportingDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                    >
                      ✓ Lihat Dokumen
                    </a>
                  ) : (
                    <span className="text-slate-400">Belum diunggah</span>
                  )}
                </span>
                <label className="cursor-pointer rounded-lg bg-slate-200 dark:bg-slate-700 px-3 py-1 font-bold hover:bg-slate-300 dark:hover:bg-slate-600">
                  {uploadingDoc ? 'Mengompres...' : 'Upload Dokumen'}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    disabled={uploadingDoc}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void handleUploadSupportingDoc(f)
                      e.target.value = ''
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busy || uploadingDoc}
                className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-6 py-2.5 text-sm font-bold transition disabled:opacity-50"
              >
                {busy ? 'Mengirim...' : 'Kirim Permohonan Mutasi PB'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* FILTER UNTUK ADMIN PB & PENGKAB */}
      {role !== 'athlete' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilterTab('action')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              filterTab === 'action'
                ? 'bg-[#0f2557] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Menunggu Persetujuan Anda ({transfers.filter((t) => canReviewRequest(t).canAct).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              filterTab === 'all'
                ? 'bg-[#0f2557] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Semua Riwayat Mutasi ({transfers.length})
          </button>
        </div>
      )}

      {/* DAFTAR PERMOHONAN MUTASI */}
      {displayedTransfers.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Tidak ada permohonan mutasi pada daftar ini.
        </div>
      ) : (
        <div className="space-y-4">
          {displayedTransfers.map((t) => {
            const athlete = athleteMap.get(t.athlete_id)
            const origin = clubMap.get(t.origin_club_id)
            const target = clubMap.get(t.target_club_id)
            const badge =
              STATUS_BADGE[t.status as TransferStatus] ?? STATUS_BADGE.pending_target_club
            const review = canReviewRequest(t)

            const step1Done = [
              'pending_origin_club',
              'pending_pengkab',
              'approved',
            ].includes(t.status)
            const step2Done = ['pending_pengkab', 'approved'].includes(t.status)
            const step3Done = t.status === 'approved'

            return (
              <div
                key={t.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {athlete?.full_name || 'Atlet'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      <strong>{origin?.name || 'PB Asal'}</strong> ➔{' '}
                      <strong className="text-[#0f2557] dark:text-blue-400">
                        {target?.name || 'PB Tujuan'}
                      </strong>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Diajukan: {new Date(t.created_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${badge.style}`}
                  >
                    {badge.label}
                  </span>
                </div>

                {/* Progress 3 Tahap */}
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div
                    className={`rounded-lg p-2.5 border ${
                      step1Done
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                        : t.status === 'pending_target_club'
                          ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <p className="font-bold">1. PB Tujuan</p>
                    <p className="truncate">{step1Done ? '✓ Disetujui' : target?.name || '-'}</p>
                  </div>
                  <div
                    className={`rounded-lg p-2.5 border ${
                      step2Done
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                        : t.status === 'pending_origin_club'
                          ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-300 dark:border-sky-500/30 text-sky-900 dark:text-sky-300'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <p className="font-bold">2. PB Asal</p>
                    <p className="truncate">{step2Done ? '✓ Dilepas' : origin?.name || '-'}</p>
                  </div>
                  <div
                    className={`rounded-lg p-2.5 border ${
                      step3Done
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                        : t.status === 'pending_pengkab'
                          ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-300 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-300'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <p className="font-bold">3. Pengkab PBSI</p>
                    <p className="truncate">{step3Done ? '✓ Disahkan' : 'Validasi Akhir'}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1.5">
                  <p>
                    <strong>Alasan Mutasi:</strong> {t.reason}
                  </p>
                  {t.supporting_doc_url && (
                    <p>
                      <strong>Dokumen Pendukung:</strong>{' '}
                      <a
                        href={t.supporting_doc_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0f2557] dark:text-blue-400 font-semibold hover:underline"
                      >
                        📎 Lihat Lampiran
                      </a>
                    </p>
                  )}
                  {t.target_club_note && (
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Catatan PB Tujuan:</strong> {t.target_club_note}
                    </p>
                  )}
                  {t.origin_club_note && (
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Catatan PB Asal:</strong> {t.origin_club_note}
                    </p>
                  )}
                  {t.pengkab_note && (
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Catatan Pengkab:</strong> {t.pengkab_note}
                    </p>
                  )}
                </div>

                {/* Tombol Aksi Verifikator */}
                {review.canAct && (
                  <div className="rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 p-3.5 space-y-2.5">
                    <p className="text-xs font-bold text-[#0f2557] dark:text-blue-300">
                      Aksi Anda — {review.stageLabel}
                    </p>
                    <input
                      type="text"
                      value={noteById[t.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      placeholder="Catatan persetujuan / alasan penolakan (opsional)..."
                      className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setConfirmDialog({
                            title: 'Setujui Tahap Mutasi?',
                            message:
                              t.status === 'pending_pengkab'
                                ? `Validasi akhir akan langsung memindahkan ${athlete?.full_name || 'atlet'} dari ${origin?.name || 'PB Asal'} ke ${target?.name || 'PB Tujuan'}.`
                                : `Setujui permohonan mutasi ${athlete?.full_name || 'atlet'} dan teruskan ke tahap berikutnya?`,
                            confirmLabel:
                              t.status === 'pending_pengkab'
                                ? 'Ya, Sahkan & Pindahkan'
                                : 'Ya, Setujui',
                            variant: 'warning',
                            onConfirm: () => executeReview(t.id, 'approve', noteById[t.id] ?? ''),
                          })
                        }
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-xs font-bold transition"
                      >
                        ✓{' '}
                        {t.status === 'pending_pengkab'
                          ? 'Validasi & Sahkan Mutasi'
                          : 'Setujui & Teruskan'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setConfirmDialog({
                            title: 'Tolak Permohonan Mutasi?',
                            message: `Permohonan mutasi ${athlete?.full_name || 'atlet'} akan ditolak.`,
                            confirmLabel: 'Ya, Tolak',
                            variant: 'danger',
                            onConfirm: () => executeReview(t.id, 'reject', noteById[t.id] ?? ''),
                          })
                        }
                        className="rounded-lg bg-red-600 hover:bg-red-500 text-white px-4 py-2 text-xs font-bold transition"
                      >
                        ✕ Tolak
                      </button>
                    </div>
                  </div>
                )}

                {/* Tombol Unduh SK Mutasi PDF (untuk mutasi yang sudah disahkan Pengkab) */}
                {t.status === 'approved' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 p-3.5">
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      ✅ Mutasi resmi disahkan Pengkab PBSI Pohuwato. SK Mutasi siap diunduh.
                    </p>
                    <button
                      type="button"
                      disabled={downloadingSkId === t.id}
                      onClick={() => {
                        setDownloadingSkId(t.id)
                        void downloadTransferDecisionPdf({
                          transferId: t.id,
                          athleteId: t.athlete_id,
                          athleteName: athlete?.full_name || 'Atlet',
                          athletePbsiId: athlete?.pbsi_id ?? null,
                          originClubName: origin?.name || 'PB Asal',
                          targetClubName: target?.name || 'PB Tujuan',
                          reason: t.reason,
                          createdAt: t.created_at,
                          targetReviewedAt: t.target_club_reviewed_at,
                          targetNote: t.target_club_note,
                          originReviewedAt: t.origin_club_reviewed_at,
                          originNote: t.origin_club_note,
                          pengkabReviewedAt: t.pengkab_reviewed_at,
                          pengkabNote: t.pengkab_note,
                          orgName: orgMeta.orgName,
                          orgAddress: orgMeta.orgAddress,
                          orgEmail: orgMeta.orgEmail,
                          orgWhatsapp: orgMeta.orgWhatsapp,
                          orgLogoUrl: orgMeta.orgLogoUrl,
                          chairpersonName: orgMeta.chairpersonName,
                          secretaryName: orgMeta.secretaryName,
                          verifyUrl: `${window.location.origin}/verifikasi/atlet/${t.athlete_id}`,
                        }).finally(() => setDownloadingSkId(null))
                      }}
                      className="rounded-lg bg-[#0f2557] hover:bg-blue-900 text-white px-4 py-2 text-xs font-bold transition disabled:opacity-50"
                    >
                      {downloadingSkId === t.id ? 'Menyiapkan PDF...' : '📜 Unduh SK Mutasi (PDF)'}
                    </button>
                  </div>
                )}

                {/* Tombol Batalkan untuk Atlet (saat masih tahap 1) */}
                {t.requester_user_id === userId && t.status === 'pending_target_club' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setConfirmDialog({
                          title: 'Batalkan Mutasi?',
                          message: 'Permohonan mutasi ini akan dibatalkan.',
                          confirmLabel: 'Ya, Batalkan',
                          variant: 'danger',
                          onConfirm: () => executeReview(t.id, 'cancel', ''),
                        })
                      }
                      className="rounded-lg bg-slate-200 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-red-100 dark:hover:bg-red-500/20 hover:text-red-700"
                    >
                      Batalkan Permohonan
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <ConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  )
}

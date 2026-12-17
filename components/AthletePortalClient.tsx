'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import type { Gender, Tables } from '@/utils/database.types'
import { prepareDocumentUpload, resizeAndCropSquareImage } from '@/utils/imageUpload'
import AthleteKtaCard from '@/components/AthleteKtaCard'

type LookupResult = {
  found: boolean
  athlete_id: string | null
  full_name: string | null
  nickname: string | null
  gender: Gender | null
  birth_date: string | null
  club_id: string | null
  club_name: string | null
  pbsi_id: string | null
  nik: string | null
  photo_url: string | null
  already_claimed: boolean
  claimed_by_self: boolean
}

function makeAthletePath(userId: string, prefix: string, ext: string) {
  return `${userId}/${prefix}-${Date.now()}.${ext}`
}

async function fetchAthletePortalData(
  supabase: ReturnType<typeof createClient>,
  userId: string
) {
  const [athleteRes, clubsRes, requestsRes] = await Promise.all([
    supabase.from('athletes').select('*').eq('user_id', userId).maybeSingle(),
    supabase
      .from('clubs')
      .select('*')
      .eq('status', 'active')
      .eq('club_scope', 'pohuwato_member')
      .order('name', { ascending: true }),
    supabase
      .from('athlete_membership_requests')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ])
  return { athleteRes, clubsRes, requestsRes }
}

const MEM_STATUS_META: Record<string, { label: string; style: string }> = {
  pending_club: {
    label: 'Tahap 1: Menunggu Verifikasi Admin PB',
    style: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300',
  },
  pending_pengkab: {
    label: 'Tahap 2: Disetujui PB • Menunggu Validasi Pengkab PBSI',
    style: 'bg-blue-100 text-blue-900 dark:bg-blue-500/20 dark:text-blue-300',
  },
  approved: {
    label: 'Disetujui & Aktif Sebagai Anggota PB',
    style: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  rejected: {
    label: 'Ditolak',
    style: 'bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-300',
  },
}

export default function AthletePortalClient({
  userId,
  defaultFullName,
  orgName,
  orgLogoUrl,
}: {
  userId: string
  defaultFullName: string
  orgName: string
  orgLogoUrl: string | null
}) {
  const [athlete, setAthlete] = useState<Tables<'athletes'> | null>(null)
  const [clubs, setClubs] = useState<Tables<'clubs'>[]>([])
  const [requests, setRequests] = useState<Tables<'athlete_membership_requests'>[]>([])
  const [loading, setLoading] = useState(true)

  // Step 1: Lookup ID PBSI & NIK
  const [checkPbsiId, setCheckPbsiId] = useState('')
  const [checkNik, setCheckNik] = useState('')
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null)
  const [checking, setChecking] = useState(false)
  const [claiming, setClaiming] = useState(false)

  // Form biodata (dipakai baik untuk ajukan anggota PB baru maupun edit profil atlet)
  const [selectedClubId, setSelectedClubId] = useState('')
  const [fullName, setFullName] = useState(defaultFullName)
  const [nickname, setNickname] = useState('')
  const [gender, setGender] = useState<Gender>('M')
  const [birthPlace, setBirthPlace] = useState('')
  const [birthDate, setBirthDate] = useState('2005-01-01')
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
  const [requestNotes, setRequestNotes] = useState('')

  const [busy, setBusy] = useState(false)
  const [uploadingField, setUploadingField] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const router = useRouter()
  const supabase = createClient()

  const applyData = useCallback(
    (res: Awaited<ReturnType<typeof fetchAthletePortalData>>) => {
      const a = res.athleteRes.data ?? null
      setAthlete(a)
      setClubs(res.clubsRes.data ?? [])
      setRequests(res.requestsRes.data ?? [])
      if (a) {
        setFullName(a.full_name)
        setNickname(a.nickname ?? '')
        setGender(a.gender)
        setBirthPlace(a.birth_place ?? '')
        setBirthDate(a.birth_date)
        setPbsiId(a.pbsi_id ?? '')
        setNik(a.nik ?? '')
        setKtpAddress(a.ktp_address ?? '')
        setDomicileAddress(a.domicile_address ?? '')
        setPhotoUrl(a.photo_url ?? '')
        setKtpPhotoUrl(a.ktp_photo_url ?? '')
        setDomicileDocUrl(a.domicile_doc_url ?? '')
        setSkDocUrl(a.sk_doc_url ?? '')
        setOtherDocUrl(a.other_doc_url ?? '')
        setOtherDocLabel(a.other_doc_label ?? '')
      }
      setLoading(false)
    },
    []
  )

  useEffect(() => {
    let active = true
    void fetchAthletePortalData(supabase, userId).then((res) => {
      if (active) applyData(res)
    })
    return () => {
      active = false
    }
  }, [supabase, userId, applyData])

  const refresh = () => {
    void fetchAthletePortalData(supabase, userId).then(applyData)
  }

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setLookupResult(null)

    if (!checkPbsiId.trim() || !checkNik.trim()) {
      setErrorMsg('ID PBSI dan NIK wajib diisi keduanya untuk pengecekan data atlet.')
      return
    }

    setChecking(true)
    const { data, error } = await supabase.rpc('lookup_athlete_by_identity', {
      p_pbsi_id: checkPbsiId.trim(),
      p_nik: checkNik.trim(),
    })
    setChecking(false)

    if (error) {
      setErrorMsg(error.message)
      return
    }

    const row = Array.isArray(data) ? data[0] : null
    if (row) {
      setLookupResult(row as LookupResult)
      if (!row.found) {
        setPbsiId(checkPbsiId.trim())
        setNik(checkNik.trim())
      }
    }
  }

  const handleClaim = async () => {
    setErrorMsg('')
    setSuccessMsg('')
    setClaiming(true)

    const { error } = await supabase.rpc('claim_athlete_profile', {
      p_pbsi_id: checkPbsiId.trim(),
      p_nik: checkNik.trim(),
    })

    setClaiming(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }

    setSuccessMsg(
      'Alhamdulillah! Data atlet Anda berhasil disinkronkan dan terhubung otomatis ke PB Anda.'
    )
    setLookupResult(null)
    refresh()
    router.refresh()
  }

  const handleUploadFacePhoto = async (file: File) => {
    setErrorMsg('')
    setUploadingField('photo')
    try {
      const processed = await resizeAndCropSquareImage(file, 512, 0.85)
      const path = makeAthletePath(userId, 'athlete-face', 'webp')
      const { error } = await supabase.storage
        .from('athlete-photos')
        .upload(path, processed, { upsert: true, contentType: 'image/webp' })
      if (error) throw error
      const { data } = supabase.storage.from('athlete-photos').getPublicUrl(path)
      setPhotoUrl(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah foto wajah.')
    } finally {
      setUploadingField(null)
    }
  }

  const handleUploadDoc = async (
    file: File,
    field: 'ktp' | 'domicile' | 'sk' | 'other'
  ) => {
    setErrorMsg('')
    setUploadingField(field)
    try {
      const { file: prepared, ext, contentType } = await prepareDocumentUpload(file)
      const path = makeAthletePath(userId, `doc-${field}`, ext)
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
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah dokumen.')
    } finally {
      setUploadingField(null)
    }
  }

  const handleSubmitMembershipRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!selectedClubId) {
      setErrorMsg('Pilih PB resmi tujuan Anda terlebih dahulu.')
      return
    }
    if (!pbsiId.trim() || !nik.trim() || !fullName.trim() || !birthDate) {
      setErrorMsg('ID PBSI, NIK, Nama Lengkap, dan Tanggal Lahir wajib diisi.')
      return
    }

    setBusy(true)
    const { error } = await supabase.from('athlete_membership_requests').insert({
      user_id: userId,
      club_id: selectedClubId,
      pbsi_id: pbsiId.trim(),
      nik: nik.trim(),
      full_name: fullName.trim(),
      nickname: nickname.trim() || null,
      gender,
      birth_place: birthPlace.trim() || null,
      birth_date: birthDate,
      ktp_address: ktpAddress.trim() || null,
      domicile_address: domicileAddress.trim() || null,
      photo_url: photoUrl || null,
      ktp_photo_url: ktpPhotoUrl || null,
      domicile_doc_url: domicileDocUrl || null,
      sk_doc_url: skDocUrl || null,
      other_doc_url: otherDocUrl || null,
      other_doc_label: otherDocLabel.trim() || null,
      notes: requestNotes.trim() || null,
      status: 'pending_club',
    })
    setBusy(false)

    if (error) {
      setErrorMsg(`Gagal mengirim permohonan keanggotaan PB: ${error.message}`)
      return
    }

    setSuccessMsg(
      'Permohonan keanggotaan PB berhasil dikirim! Menunggu verifikasi Admin PB tujuan dan validasi akhir Pengkab PBSI Pohuwato.'
    )
    setLookupResult(null)
    refresh()
  }

  const handleSaveOwnAthlete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!athlete) return
    setErrorMsg('')
    setSuccessMsg('')

    if (!fullName.trim() || !birthDate) {
      setErrorMsg('Nama lengkap dan tanggal lahir wajib diisi.')
      return
    }
    if (!pbsiId.trim() && !nik.trim()) {
      setErrorMsg('Minimal salah satu ID PBSI atau NIK harus terisi.')
      return
    }

    setBusy(true)
    const { error } = await supabase
      .from('athletes')
      .update({
        full_name: fullName.trim(),
        nickname: nickname.trim() || null,
        gender,
        birth_place: birthPlace.trim() || null,
        birth_date: birthDate,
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
      })
      .eq('id', athlete.id)

    setBusy(false)
    if (error) {
      setErrorMsg(`Gagal memperbarui data pribadi: ${error.message}`)
      return
    }

    setSuccessMsg(
      'Data pribadi atlet berhasil diperbarui dan otomatis tersinkron ke sistem Turnamen PBSI Pohuwato!'
    )
    refresh()
    router.refresh()
  }

  const clubNameById = new Map(clubs.map((c) => [c.id, c.name]))
  const hasActivePendingRequest = requests.some(
    (r) => r.status === 'pending_club' || r.status === 'pending_pengkab'
  )

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-sm text-slate-500">
        Memuat data keanggotaan atlet...
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {athlete ? 'Profil & Data Pribadi Atlet' : 'Sinkronisasi & Keanggotaan Atlet PB'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          {athlete
            ? 'Lengkapi biodata dan berkas resmi Anda. Perubahan di sini otomatis tersinkron ke aplikasi Badminton Planner.'
            : 'Masukkan ID PBSI dan NIK untuk menarik data atlet Anda dari PB, atau ajukan permohonan menjadi anggota PB resmi.'}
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

      {/* ================================================================
          KONDISI A: BELUM TERHUBUNG KE DATA ATLET
         ================================================================ */}
      {!athlete && (
        <div className="space-y-6">
          {/* Form Cek ID PBSI & NIK */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0f2557] text-white font-extrabold flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Cek ID PBSI &amp; NIK (Wajib)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Jika Admin PB Anda sudah pernah menginput data Anda, sistem akan langsung menarik
                  dan menghubungkan akun Anda ke PB tersebut.
                </p>
              </div>
            </div>

            <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ID PBSI *
                </label>
                <input
                  type="text"
                  required
                  value={checkPbsiId}
                  onChange={(e) => setCheckPbsiId(e.target.value)}
                  placeholder="Contoh: PBSI-7504-001"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  NIK (16 Digit) *
                </label>
                <input
                  type="text"
                  required
                  value={checkNik}
                  onChange={(e) => setCheckNik(e.target.value)}
                  placeholder="7504xxxxxxxxxxxx"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={checking}
                  className="w-full rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white py-2.5 px-4 text-sm font-bold transition disabled:opacity-50"
                >
                  {checking ? 'Mengecek...' : '🔍 Cek Data Saya'}
                </button>
              </div>
            </form>

            {/* Hasil Lookup: DITEMUKAN */}
            {lookupResult?.found && (
              <div className="rounded-xl border-2 border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 p-4 space-y-3">
                <div className="flex items-center gap-3.5">
                  {lookupResult.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={lookupResult.photo_url}
                      alt={lookupResult.full_name ?? 'Atlet'}
                      className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-emerald-600 text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                      {(lookupResult.full_name ?? '?').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      ✅ Data Atlet Ditemukan di Database!
                    </p>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {lookupResult.full_name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Terdaftar di: <strong>{lookupResult.club_name || 'Tanpa PB'}</strong> • ID
                      PBSI: {lookupResult.pbsi_id || '-'} • NIK: {lookupResult.nik || '-'}
                    </p>
                  </div>
                </div>

                {lookupResult.already_claimed ? (
                  <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                    ⚠️ Data atlet ini sudah ditautkan ke akun pengguna lain. Jika ini benar data
                    Anda, silakan hubungi Admin PB atau Pengkab PBSI Pohuwato.
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={claiming}
                    onClick={() => void handleClaim()}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 text-xs sm:text-sm font-bold transition disabled:opacity-50"
                  >
                    {claiming
                      ? 'Menyinkronkan...'
                      : '✅ Sinkronkan & Tarik Data ke Akun Saya'}
                  </button>
                )}
              </div>
            )}

            {/* Hasil Lookup: TIDAK DITEMUKAN -> Tampilkan Form Pengajuan Anggota PB */}
            {lookupResult && !lookupResult.found && !hasActivePendingRequest && (
              <div className="rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 p-5 space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase text-[#0f2557] dark:text-blue-300">
                    Data Belum Ada di Database PBSI Pohuwato
                  </p>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                    Ajukan Permohonan Menjadi Anggota PB Resmi
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Pilih PB resmi tujuan Anda di bawah ini. Setelah dikirim, permohonan akan
                    diverifikasi oleh <strong>Admin PB tujuan</strong> lalu divalidasi oleh{' '}
                    <strong>Pengkab PBSI Pohuwato</strong>.
                  </p>
                </div>

                <form onSubmit={handleSubmitMembershipRequest} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Pilih PB Resmi Tujuan *
                    </label>
                    <select
                      required
                      value={selectedClubId}
                      onChange={(e) => setSelectedClubId(e.target.value)}
                      className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="">-- Pilih PB Resmi se-Pohuwato --</option>
                      {clubs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.district ? `(Kec. ${c.district})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">ID PBSI *</label>
                      <input
                        type="text"
                        required
                        value={pbsiId}
                        onChange={(e) => setPbsiId(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">NIK *</label>
                      <input
                        type="text"
                        required
                        value={nik}
                        onChange={(e) => setNik(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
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
                        className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Nama Panggilan</label>
                      <input
                        type="text"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Jenis Kelamin</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as Gender)}
                        className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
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
                        className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Tanggal Lahir *</label>
                      <input
                        type="date"
                        required
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Alamat Sesuai KTP</label>
                    <textarea
                      rows={2}
                      value={ktpAddress}
                      onChange={(e) => setKtpAddress(e.target.value)}
                      className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Catatan / Alasan Bergabung (Opsional)
                    </label>
                    <input
                      type="text"
                      value={requestNotes}
                      onChange={(e) => setRequestNotes(e.target.value)}
                      placeholder="Misal: Atlet latihan rutin di GOR Panua"
                      className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                    />
                  </div>

                  {/* Upload 5 berkas */}
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2 text-xs">
                    <p className="font-bold text-[#0f2557] dark:text-blue-300">
                      📎 Unggah Foto &amp; Berkas Persyaratan (Kompres Otomatis)
                    </p>
                    {(
                      [
                        { key: 'photo', label: 'Foto Wajah', url: photoUrl, isFace: true },
                        { key: 'ktp', label: 'Foto KTP / KIA', url: ktpPhotoUrl, isFace: false },
                        { key: 'domicile', label: 'Dokumen Domisili', url: domicileDocUrl, isFace: false },
                        { key: 'sk', label: 'Dokumen SK', url: skDocUrl, isFace: false },
                        { key: 'other', label: 'Dokumen Lain', url: otherDocUrl, isFace: false },
                      ] as const
                    ).map((doc) => (
                      <div
                        key={doc.key}
                        className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2 last:border-0 last:pb-0"
                      >
                        <span>
                          <strong>{doc.label}:</strong>{' '}
                          {doc.url ? (
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                            >
                              ✓ Terunggah
                            </a>
                          ) : (
                            <span className="text-slate-400">Belum diunggah</span>
                          )}
                        </span>
                        <label className="cursor-pointer rounded-lg bg-slate-200 dark:bg-slate-700 px-2.5 py-1 text-[11px] font-bold hover:bg-slate-300 dark:hover:bg-slate-600">
                          {uploadingField === doc.key ? 'Mengompres...' : 'Upload'}
                          <input
                            type="file"
                            accept={doc.isFace ? 'image/*' : 'image/*,.pdf'}
                            disabled={uploadingField !== null}
                            onChange={(e) => {
                              const f = e.target.files?.[0]
                              if (f) {
                                if (doc.isFace) void handleUploadFacePhoto(f)
                                else void handleUploadDoc(f, doc.key)
                              }
                              e.target.value = ''
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={busy || uploadingField !== null}
                    className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-6 py-2.5 text-sm font-bold transition disabled:opacity-50"
                  >
                    {busy ? 'Mengirim Permohonan...' : 'Kirim Permohonan Keanggotaan PB'}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Riwayat Permohonan Keanggotaan PB */}
          {requests.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Status Permohonan Keanggotaan PB Anda
              </h2>
              <div className="space-y-3">
                {requests.map((req) => {
                  const badge = MEM_STATUS_META[req.status] ?? MEM_STATUS_META.pending_club
                  return (
                    <div
                      key={req.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          PB Tujuan: {clubNameById.get(req.club_id) ?? 'PB'}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.style}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Nama: {req.full_name} • ID PBSI: {req.pbsi_id} • NIK: {req.nik}
                      </p>
                      {req.club_note && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Catatan PB: <em>{req.club_note}</em>
                        </p>
                      )}
                      {req.pengkab_note && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Catatan Pengkab: <em>{req.pengkab_note}</em>
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          KONDISI B: SUDAH TERHUBUNG KE DATA ATLET -> FORM UPDATE BIODATA
         ================================================================ */}
      {athlete && (
        <div className="space-y-5">
          {/* Kartu Status Keanggotaan Resmi */}
          <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow">
            <div className="flex items-center gap-4">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt={athlete.full_name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-white/50 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-extrabold shrink-0">
                  {athlete.full_name.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                  ✅ Atlet Terverifikasi PBSI Pohuwato
                </span>
                <h2 className="text-lg font-extrabold mt-1">{athlete.full_name}</h2>
                <p className="text-xs text-emerald-100">
                  PB Aktif: <strong>{athlete.club_name || 'Tanpa PB'}</strong> • ID PBSI:{' '}
                  {athlete.pbsi_id || '-'}
                </p>
              </div>
            </div>
            <Link
              href="/portal/mutasi"
              className="rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 px-4 py-2 text-xs font-extrabold text-center shrink-0 transition"
            >
              🔄 Ajukan Mutasi PB
            </Link>
          </div>

          <AthleteKtaCard athlete={athlete} orgName={orgName} orgLogoUrl={orgLogoUrl} />

          <form
            onSubmit={handleSaveOwnAthlete}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4"
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Perbarui Data Pribadi &amp; Berkas Atlet
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">ID PBSI</label>
                <input
                  type="text"
                  value={pbsiId}
                  onChange={(e) => setPbsiId(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">NIK</label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Panggilan</label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Jenis Kelamin</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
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
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tanggal Lahir *</label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                PB / Klub Resmi (Terkunci — pindah PB melalui menu Mutasi PB)
              </label>
              <input
                type="text"
                readOnly
                value={athlete.club_name || 'Tanpa PB'}
                className="w-full rounded-xl bg-slate-200/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-600 dark:text-slate-400 cursor-not-allowed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Alamat Sesuai KTP</label>
                <textarea
                  rows={2}
                  value={ktpAddress}
                  onChange={(e) => setKtpAddress(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Alamat Domisili</label>
                <textarea
                  rows={2}
                  value={domicileAddress}
                  onChange={(e) => setDomicileAddress(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            {/* Berkas */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs">
              <p className="font-bold text-[#0f2557] dark:text-blue-300">
                📎 Foto &amp; 5 Berkas Atlet (Kompres Otomatis)
              </p>
              {(
                [
                  { key: 'photo', label: 'Foto Wajah', url: photoUrl, isFace: true },
                  { key: 'ktp', label: 'Foto KTP / KIA', url: ktpPhotoUrl, isFace: false },
                  { key: 'domicile', label: 'Dokumen Domisili', url: domicileDocUrl, isFace: false },
                  { key: 'sk', label: 'Dokumen SK', url: skDocUrl, isFace: false },
                  { key: 'other', label: 'Dokumen Lain', url: otherDocUrl, isFace: false },
                ] as const
              ).map((doc) => (
                <div
                  key={doc.key}
                  className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 last:border-0 last:pb-0"
                >
                  <span>
                    <strong>{doc.label}:</strong>{' '}
                    {doc.url ? (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                      >
                        ✓ Lihat Berkas
                      </a>
                    ) : (
                      <span className="text-slate-400">Belum diunggah</span>
                    )}
                  </span>
                  <label className="cursor-pointer rounded-lg bg-[#0f2557] text-white px-3 py-1 text-[11px] font-semibold hover:bg-blue-900">
                    {uploadingField === doc.key ? 'Mengompres...' : 'Upload'}
                    <input
                      type="file"
                      accept={doc.isFace ? 'image/*' : 'image/*,.pdf'}
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) {
                          if (doc.isFace) void handleUploadFacePhoto(f)
                          else void handleUploadDoc(f, doc.key)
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
                placeholder="Keterangan dokumen lain (opsional, mis. Akta Lahir / KK)"
                className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy || uploadingField !== null}
                className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-6 py-2.5 text-sm font-bold transition disabled:opacity-50"
              >
                {busy ? 'Menyimpan...' : 'Simpan Perubahan Data Pribadi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

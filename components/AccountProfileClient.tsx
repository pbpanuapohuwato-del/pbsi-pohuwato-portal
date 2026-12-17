'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { resizeAndCropSquareImage } from '@/utils/imageUpload'

export default function AccountProfileClient({
  userId,
  email,
  roleText,
  initialName,
  initialPhone,
  initialAvatar,
}: {
  userId: string
  email: string
  roleText: string
  initialName: string
  initialPhone: string
  initialAvatar: string
}) {
  const [fullName, setFullName] = useState(initialName)
  const [phone, setPhone] = useState(initialPhone)
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const router = useRouter()
  const supabase = createClient()

  const handleUploadAvatar = async (file: File) => {
    setUploading(true)
    setErrorMsg('')
    try {
      const processed = await resizeAndCropSquareImage(file, 360, 0.85)
      const path = `avatars/${userId}-${Date.now()}.webp`
      const { error } = await supabase.storage
        .from('portal-media')
        .upload(path, processed, { upsert: true, contentType: 'image/webp' })
      if (error) throw error
      const { data } = supabase.storage.from('portal-media').getPublicUrl(path)
      setAvatarUrl(data.publicUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah foto profil.')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        avatar_url: avatarUrl || null,
      })
      .eq('id', userId)

    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setSuccessMsg('Profil akun berhasil diperbarui!')
    router.refresh()
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    if (newPassword.length < 6) {
      setErrorMsg('Password baru minimal 6 karakter.')
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setBusy(false)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    setNewPassword('')
    setConfirmPassword('')
    setSuccessMsg('Password berhasil diubah!')
  }

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Profil Akun &amp; Keamanan
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Perubahan akun berlaku bersama untuk Portal Pengkab PBSI Pohuwato &amp; Badminton Planner.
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

      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-16 h-16 rounded-full object-cover border-2 border-[#0f2557]"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#0f2557] text-white text-xl font-extrabold flex items-center justify-center">
              {(fullName || email).charAt(0).toUpperCase()}
            </div>
          )}
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-500">{roleText}</p>
            <label className="inline-block cursor-pointer rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold">
              {uploading ? 'Mengompres...' : '📷 Ganti Foto Profil'}
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void handleUploadAvatar(f)
                  e.target.value = ''
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Email Akun</label>
            <input
              type="email"
              readOnly
              value={email}
              className="w-full rounded-xl bg-slate-200/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-600 dark:text-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Nama Tampilan *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Nomor WhatsApp</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xxxxxxxxxx"
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy || uploading}
            className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-5 py-2 text-xs sm:text-sm font-bold disabled:opacity-50"
          >
            {busy ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </div>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm"
      >
        <h2 className="text-base font-extrabold">Ubah Password</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Password Baru</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Ulangi Password Baru</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-5 py-2 text-xs sm:text-sm font-bold disabled:opacity-50"
          >
            Perbarui Password
          </button>
        </div>
      </form>
    </div>
  )
}

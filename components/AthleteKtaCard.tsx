'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Tables } from '@/utils/database.types'
import { downloadAthleteKtaPdf, generateQrDataUrl } from '@/utils/portalPdf'

export default function AthleteKtaCard({
  athlete,
  orgName,
  orgLogoUrl,
}: {
  athlete: Tables<'athletes'>
  orgName: string
  orgLogoUrl: string | null
}) {
  const [qrUrl, setQrUrl] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    let active = true
    const verifyUrl = `${window.location.origin}/verifikasi/atlet/${athlete.id}`
    void generateQrDataUrl(verifyUrl).then((url) => {
      if (active) setQrUrl(url)
    })
    return () => {
      active = false
    }
  }, [athlete.id])

  const handleDownloadPdf = async () => {
    setDownloading(true)
    try {
      const verifyUrl = `${window.location.origin}/verifikasi/atlet/${athlete.id}`
      await downloadAthleteKtaPdf({
        athleteId: athlete.id,
        fullName: athlete.full_name,
        nickname: athlete.nickname,
        pbsiId: athlete.pbsi_id,
        clubName: athlete.club_name,
        gender: athlete.gender,
        birthPlace: athlete.birth_place,
        birthDate: athlete.birth_date,
        photoUrl: athlete.photo_url,
        orgName,
        orgLogoUrl,
        verifyUrl,
      })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            🪪 Kartu Tanda Anggota Digital (e-KTA)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tunjukkan QR Code ini saat registrasi ulang turnamen untuk verifikasi keanggotaan resmi.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/verifikasi/atlet/${athlete.id}`}
            target="_blank"
            className="rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            🔍 Cek Halaman QR ↗
          </Link>
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
            className="rounded-xl bg-[#0f2557] hover:bg-blue-900 text-white px-4 py-2 text-xs font-bold transition disabled:opacity-50"
          >
            {downloading ? 'Membuat PDF...' : '📄 Unduh e-KTA (PDF)'}
          </button>
        </div>
      </div>

      {/* Pratinjau Kartu e-KTA Visual */}
      <div className="max-w-lg mx-auto rounded-2xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900">
        {/* Header Kartu */}
        <div className="bg-gradient-to-r from-[#0f2557] via-[#17367a] to-[#7f1d1d] px-4 py-3 text-white flex items-center gap-3 border-b-4 border-amber-400">
          {orgLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={orgLogoUrl}
              alt={orgName}
              className="w-10 h-10 rounded-lg object-cover bg-white p-0.5 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center text-xs font-extrabold shrink-0">
              PBSI
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-extrabold tracking-wide uppercase truncate">{orgName}</p>
            <p className="text-[10px] font-bold text-amber-300 tracking-wider">
              KARTU TANDA ANGGOTA ATLET DIGITAL (e-KTA)
            </p>
          </div>
        </div>

        {/* Body Kartu */}
        <div className="p-4 flex items-center gap-4">
          {/* Foto */}
          {athlete.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={athlete.photo_url}
              alt={athlete.full_name}
              className="w-20 h-24 rounded-xl object-cover border-2 border-[#0f2557] shrink-0"
            />
          ) : (
            <div className="w-20 h-24 rounded-xl bg-slate-100 border-2 border-[#0f2557] flex items-center justify-center text-2xl font-extrabold text-[#0f2557] shrink-0">
              {athlete.full_name.charAt(0).toUpperCase()}
            </div>
          )}

          {/* Data */}
          <div className="min-w-0 flex-1 space-y-1 text-xs">
            <p className="text-sm font-extrabold text-[#0f2557] uppercase leading-tight truncate">
              {athlete.full_name}
            </p>
            <p className="text-[11px] text-slate-600">
              ID PBSI: <strong className="text-slate-900">{athlete.pbsi_id || '-'}</strong>
            </p>
            <p className="text-[11px] text-slate-600 truncate">
              PB Resmi: <strong className="text-slate-900">{athlete.club_name || '-'}</strong>
            </p>
            <p className="text-[11px] text-slate-600">
              Gender:{' '}
              <strong className="text-slate-900">
                {athlete.gender === 'M' ? 'Putra' : 'Putri'}
              </strong>
            </p>
            <p className="text-[11px] text-slate-600 truncate">
              TTL: <strong className="text-slate-900">{athlete.birth_place || '-'}, {athlete.birth_date}</strong>
            </p>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center shrink-0">
            {qrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrUrl}
                alt="QR Verifikasi e-KTA"
                className="w-20 h-20 rounded-lg border border-slate-200 p-1 bg-white"
              />
            ) : (
              <div className="w-20 h-20 rounded-lg bg-slate-100 animate-pulse" />
            )}
            <span className="text-[9px] font-bold text-slate-500 mt-1">SCAN QR</span>
          </div>
        </div>

        {/* Footer Kartu */}
        <div className="bg-slate-100 px-4 py-2 flex items-center justify-between text-[10px]">
          <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 font-bold">
            ✓ AKTIF RESMI
          </span>
          <span className="text-slate-500 font-medium">Terverifikasi Pengkab PBSI Pohuwato</span>
        </div>
      </div>
    </div>
  )
}

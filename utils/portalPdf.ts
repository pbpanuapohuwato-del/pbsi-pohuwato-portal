import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'

async function loadImageAsPngDataUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null
  try {
    const res = await fetch(url, { mode: 'cors' })
    if (!res.ok) return null
    const blob = await res.blob()
    const objUrl = URL.createObjectURL(blob)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image()
        el.crossOrigin = 'anonymous'
        el.onload = () => resolve(el)
        el.onerror = () => reject(new Error('Image load failed'))
        el.src = objUrl
      })
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth || 256
      canvas.height = img.naturalHeight || 256
      const ctx = canvas.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL('image/png')
    } finally {
      URL.revokeObjectURL(objUrl)
    }
  } catch {
    return null
  }
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 1,
    color: { dark: '#0f2557', light: '#ffffff' },
  })
}

export type KtaPdfPayload = {
  athleteId: string
  fullName: string
  nickname: string | null
  pbsiId: string | null
  clubName: string | null
  gender: 'M' | 'F'
  birthPlace: string | null
  birthDate: string
  photoUrl: string | null
  orgName: string
  orgLogoUrl: string | null
  verifyUrl: string
}

export async function downloadAthleteKtaPdf(payload: KtaPdfPayload) {
  // Ukuran kartu ID standar diperbesar sedikit agar tajam saat dicetak (105mm x 66mm)
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [105, 66],
  })

  // Background putih bersih
  doc.setFillColor(255, 255, 255)
  doc.rect(0, 0, 105, 66, 'F')

  // Header Navy PBSI
  doc.setFillColor(15, 37, 87)
  doc.rect(0, 0, 105, 16, 'F')

  // Garis aksen merah & emas
  doc.setFillColor(185, 28, 28)
  doc.rect(0, 16, 105, 1.5, 'F')
  doc.setFillColor(245, 158, 11)
  doc.rect(0, 17.5, 105, 0.8, 'F')

  // Logo Pengkab
  const logoPng = await loadImageAsPngDataUrl(payload.orgLogoUrl)
  if (logoPng) {
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(4, 2.5, 11, 11, 1.5, 1.5, 'F')
    doc.addImage(logoPng, 'PNG', 4.5, 3, 10, 10)
  }

  // Judul Header
  const headerX = logoPng ? 17.5 : 5
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.text(payload.orgName.toUpperCase(), headerX, 7.5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.5)
  doc.setTextColor(253, 224, 71)
  doc.text('KARTU TANDA ANGGOTA ATLET DIGITAL (e-KTA)', headerX, 12.2)

  // Foto Wajah Atlet (kiri)
  const photoPng = await loadImageAsPngDataUrl(payload.photoUrl)
  doc.setDrawColor(15, 37, 87)
  doc.setLineWidth(0.4)
  doc.roundedRect(5, 21.5, 22, 26, 2, 2, 'S')
  if (photoPng) {
    doc.addImage(photoPng, 'PNG', 5.4, 21.9, 21.2, 25.2)
  } else {
    doc.setFillColor(226, 232, 240)
    doc.roundedRect(5.4, 21.9, 21.2, 25.2, 1.5, 1.5, 'F')
    doc.setTextColor(15, 37, 87)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text(payload.fullName.charAt(0).toUpperCase(), 16, 36.5, { align: 'center' })
  }

  // Biodata Tengah
  const infoX = 30
  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  const nameLines = doc.splitTextToSize(payload.fullName.toUpperCase(), 48)
  doc.text(nameLines.slice(0, 2), infoX, 25.5)

  let y = nameLines.length > 1 ? 33.5 : 30.5
  doc.setFontSize(6.5)
  doc.setTextColor(100, 116, 139)
  doc.setFont('helvetica', 'bold')
  doc.text('ID PBSI', infoX, y)
  doc.setTextColor(15, 37, 87)
  doc.setFontSize(7.5)
  doc.text(payload.pbsiId || '-', infoX + 16, y)

  y += 4.8
  doc.setFontSize(6.5)
  doc.setTextColor(100, 116, 139)
  doc.text('PB RESMI', infoX, y)
  doc.setTextColor(15, 23, 42)
  doc.setFontSize(7.5)
  const clubLines = doc.splitTextToSize(payload.clubName || 'Belum terdaftar', 32)
  doc.text(clubLines[0] || '-', infoX + 16, y)

  y += 4.8
  doc.setFontSize(6.5)
  doc.setTextColor(100, 116, 139)
  doc.text('GENDER', infoX, y)
  doc.setTextColor(15, 23, 42)
  doc.setFontSize(7.5)
  doc.text(payload.gender === 'M' ? 'Putra (Laki-laki)' : 'Putri (Perempuan)', infoX + 16, y)

  y += 4.8
  doc.setFontSize(6.5)
  doc.setTextColor(100, 116, 139)
  doc.text('TTL', infoX, y)
  doc.setTextColor(15, 23, 42)
  doc.setFontSize(7)
  const ttl = `${payload.birthPlace || '-'}, ${payload.birthDate}`
  doc.text(doc.splitTextToSize(ttl, 33)[0] || ttl, infoX + 16, y)

  // QR Code Verifikasi (kanan)
  const qrDataUrl = await generateQrDataUrl(payload.verifyUrl)
  doc.setDrawColor(203, 213, 225)
  doc.roundedRect(80, 21.5, 21, 21, 1.5, 1.5, 'S')
  doc.addImage(qrDataUrl, 'PNG', 80.8, 22.3, 19.4, 19.4)
  doc.setFontSize(5.2)
  doc.setTextColor(71, 85, 105)
  doc.setFont('helvetica', 'bold')
  doc.text('SCAN VERIFIKASI', 90.5, 45.2, { align: 'center' })

  // Footer Bar
  doc.setFillColor(241, 245, 249)
  doc.rect(0, 54, 105, 12, 'F')
  doc.setFillColor(16, 185, 129)
  doc.roundedRect(5, 56.5, 26, 5.5, 1.5, 1.5, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(6)
  doc.setFont('helvetica', 'bold')
  doc.text('STATUS: AKTIF RESMI', 18, 60.2, { align: 'center' })

  doc.setTextColor(71, 85, 105)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(5.8)
  doc.text(
    `Dicetak: ${new Date().toLocaleDateString('id-ID')} • Terverifikasi Sistem Pengkab PBSI Pohuwato`,
    100,
    60.2,
    { align: 'right' }
  )

  const safeName = payload.fullName.replace(/[^a-zA-Z0-9]+/g, '_')
  doc.save(`eKTA_PBSI_Pohuwato_${safeName}.pdf`)
}

export type TransferPdfPayload = {
  transferId: string
  athleteId: string
  athleteName: string
  athletePbsiId: string | null
  originClubName: string
  targetClubName: string
  reason: string
  createdAt: string
  targetReviewedAt: string | null
  targetNote: string | null
  originReviewedAt: string | null
  originNote: string | null
  pengkabReviewedAt: string | null
  pengkabNote: string | null
  orgName: string
  orgAddress: string | null
  orgEmail: string | null
  orgWhatsapp: string | null
  orgLogoUrl: string | null
  chairpersonName: string
  secretaryName: string
  verifyUrl: string
}

function fmtDate(iso: string | null | undefined) {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export async function downloadTransferDecisionPdf(payload: TransferPdfPayload) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const year = payload.pengkabReviewedAt
    ? new Date(payload.pengkabReviewedAt).getFullYear()
    : new Date().getFullYear()
  const skCode = payload.transferId.slice(0, 6).toUpperCase()
  const skNumber = `SK-MUTASI/${skCode}/PBSI-PHW/${year}`

  // Kop Surat Resmi
  const logoPng = await loadImageAsPngDataUrl(payload.orgLogoUrl)
  if (logoPng) {
    doc.addImage(logoPng, 'PNG', 18, 14, 22, 22)
  }

  doc.setTextColor(15, 37, 87)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('PERSATUAN BULUTANGKIS SELURUH INDONESIA', 112, 19, { align: 'center' })
  doc.setFontSize(14)
  doc.text(payload.orgName.toUpperCase(), 112, 26, { align: 'center' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105)
  const contactLine = [
    payload.orgAddress || 'Kabupaten Pohuwato, Provinsi Gorontalo',
    payload.orgWhatsapp ? `WA: ${payload.orgWhatsapp}` : null,
    payload.orgEmail ? `Email: ${payload.orgEmail}` : null,
  ]
    .filter(Boolean)
    .join('  •  ')
  doc.text(doc.splitTextToSize(contactLine, 145), 112, 32, { align: 'center' })

  // Garis Kop Ganda
  doc.setDrawColor(15, 37, 87)
  doc.setLineWidth(1)
  doc.line(18, 39, 192, 39)
  doc.setLineWidth(0.3)
  doc.line(18, 40.5, 192, 40.5)

  // Judul Surat Keputusan
  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('SURAT KEPUTUSAN PENGESAHAN MUTASI ATLET', 105, 51, { align: 'center' })
  doc.setFontSize(9.5)
  doc.setFont('helvetica', 'normal')
  doc.text(`Nomor: ${skNumber}`, 105, 57, { align: 'center' })

  // Pembuka
  let y = 68
  doc.setFontSize(10)
  const intro = `Berdasarkan permohonan mutasi atlet antar Persatuan Bulutangkis (PB) serta persetujuan resmi dari PB Tujuan dan PB Asal yang tercatat pada Portal Resmi ${payload.orgName}, dengan ini Pengurus Kabupaten PBSI Pohuwato MENETAPKAN DAN MENGESAHKAN perpindahan keanggotaan atlet sebagai berikut:`
  const introLines = doc.splitTextToSize(intro, 174)
  doc.text(introLines, 18, y)
  y += introLines.length * 5.2 + 5

  // Kotak Data Atlet & Mutasi
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(203, 213, 225)
  doc.roundedRect(18, y, 174, 48, 2, 2, 'FD')

  const rows: [string, string][] = [
    ['Nama Lengkap Atlet', payload.athleteName],
    ['ID PBSI', payload.athletePbsiId || '-'],
    ['PB Asal (Lama)', payload.originClubName],
    ['PB Tujuan (Baru)', payload.targetClubName],
    ['Alasan Mutasi', payload.reason],
  ]

  let rowY = y + 8
  for (const [label, val] of rows) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(71, 85, 105)
    doc.text(label, 23, rowY)
    doc.text(':', 66, rowY)
    doc.setFont('helvetica', label === 'PB Tujuan (Baru)' ? 'bold' : 'normal')
    doc.setTextColor(label === 'PB Tujuan (Baru)' ? 15 : 15, label === 'PB Tujuan (Baru)' ? 37 : 23, label === 'PB Tujuan (Baru)' ? 87 : 42)
    const valLines = doc.splitTextToSize(val, 118)
    doc.text(valLines.slice(0, 2), 70, rowY)
    rowY += valLines.length > 1 ? 10 : 8
  }

  y += 56

  // Kronologi Persetujuan Berjenjang
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.setTextColor(15, 37, 87)
  doc.text('RIWAYAT VERIFIKASI & PERSETUJUAN BERJENJANG', 18, y)
  y += 6

  const steps: { title: string; date: string; note: string }[] = [
    {
      title: `1. Persetujuan PB Tujuan (${payload.targetClubName})`,
      date: fmtDate(payload.targetReviewedAt),
      note: payload.targetNote || 'Disetujui menerima atlet sebagai anggota baru.',
    },
    {
      title: `2. Persetujuan Pelepasan PB Asal (${payload.originClubName})`,
      date: fmtDate(payload.originReviewedAt),
      note: payload.originNote || 'Disetujui melepas atlet ke PB tujuan.',
    },
    {
      title: `3. Validasi Akhir ${payload.orgName}`,
      date: fmtDate(payload.pengkabReviewedAt),
      note: payload.pengkabNote || 'Disahkan dan berlaku efektif pada sistem PBSI Pohuwato.',
    },
  ]

  for (const s of steps) {
    doc.setDrawColor(226, 232, 240)
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(18, y, 174, 15, 1.5, 1.5, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)
    doc.text(s.title, 22, y + 5.5)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(16, 128, 80)
    doc.text(`Disetujui: ${s.date}`, 188, y + 5.5, { align: 'right' })
    doc.setTextColor(71, 85, 105)
    doc.text(doc.splitTextToSize(`Catatan: ${s.note}`, 166)[0] || '', 22, y + 11.5)
    y += 18
  }

  y += 4
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(15, 23, 42)
  const closing = `Demikian Surat Keputusan Pengesahan Mutasi ini diterbitkan secara resmi melalui sistem digital ${payload.orgName}. Terhitung sejak tanggal pengesahan, atlet tersebut resmi tercatat sebagai anggota aktif ${payload.targetClubName} dan berhak mewakili PB tersebut pada seluruh turnamen resmi PBSI Pohuwato.`
  const closingLines = doc.splitTextToSize(closing, 174)
  doc.text(closingLines, 18, y)
  y += closingLines.length * 5 + 10

  // Blok Pengesahan & QR Code
  const qrDataUrl = await generateQrDataUrl(payload.verifyUrl)
  doc.addImage(qrDataUrl, 'PNG', 18, y, 26, 26)
  doc.setFontSize(7)
  doc.setTextColor(71, 85, 105)
  doc.text('Scan QR untuk cek', 31, y + 29.5, { align: 'center' })
  doc.text('keaslian status atlet', 31, y + 32.8, { align: 'center' })

  doc.setFontSize(9.5)
  doc.setTextColor(15, 23, 42)
  doc.text(`Ditetapkan di Pohuwato, ${fmtDate(payload.pengkabReviewedAt)}`, 190, y + 4, {
    align: 'right',
  })
  doc.setFont('helvetica', 'bold')
  doc.text(payload.orgName.toUpperCase(), 190, y + 10, { align: 'right' })

  const sigY = y + 32
  doc.setFont('helvetica', 'bold')
  doc.text(payload.chairpersonName, 110, sigY, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text('Ketua Umum', 110, sigY + 4.5, { align: 'center' })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.text(payload.secretaryName, 168, sigY, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text('Sekretaris Umum', 168, sigY + 4.5, { align: 'center' })

  const safeName = payload.athleteName.replace(/[^a-zA-Z0-9]+/g, '_')
  doc.save(`SK_Mutasi_PBSI_${safeName}_${skCode}.pdf`)
}

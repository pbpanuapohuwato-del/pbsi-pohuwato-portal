import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Pengkab PBSI Pohuwato — Website Resmi & Portal Anggota',
  description:
    'Website resmi Pengurus Kabupaten PBSI Pohuwato: struktur pengurus, direktori PB dan atlet se-Pohuwato, layanan keanggotaan & mutasi PB, ruang obrolan komunitas, dan integrasi turnamen.',
}

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('pbsi-portal-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id" suppressHydrationWarning className={geistSans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  )
}

import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import Navbar from '@/components/Navbar';
import { AuthProvider } from '@/context/AuthContext';
import { MaintenanceBanner } from '@/components/MaintenanceBanner';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'KesempatanKita — Portal Peluang Karir & Prestasi Mahasiswa',
  description:
    'Ruang informasi terstruktur untuk magang industri, beasiswa, kompetisi nasional, dan program MBKM resmi bagi mahasiswa Indonesia.',
  icons: {
    icon: '/kesempatankita-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`dark ${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans bg-[#0C0D12] text-zinc-100 antialiased min-h-screen flex flex-col selection:bg-amber-400/20 selection:text-amber-300">
        <AuthProvider>
          <MaintenanceBanner />
          <Navbar />
          <main className="flex-1">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}

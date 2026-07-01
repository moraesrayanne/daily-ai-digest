import type { Metadata } from 'next';
import Script from 'next/script';
import { Instrument_Serif, DM_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '@/lib/providers';
import { ThemeProvider } from '@/lib/ThemeProvider';

// Key must match STORAGE_KEY in lib/ThemeProvider.tsx — kept as a literal since
// this runs as a raw inline script, before any JS module graph is available.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('digest-theme');
    var dark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.setAttribute('data-dark', '1');
  } catch (e) {}
})();
`;

const instrumentSerif = Instrument_Serif({
  weight: ['400'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-instrument-serif',
});

const dmSans = DM_Sans({
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-dm-sans',
});

export const metadata: Metadata = {
  title: 'Daily AI Digest',
  description:
    'Os 10 artigos mais relevantes sobre inteligência artificial, curados todo dia às 07:00.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${instrumentSerif.variable} ${dmSans.variable}`}>
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <Providers>
          <ThemeProvider>{children}</ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}

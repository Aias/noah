import './globals.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import type { ReactNode } from 'react';
import { FrontMatterPopover } from './front-matter-popover';
import { SITE } from './lib/site';

const webster = localFont({
  src: [
    { path: './fonts/OldStandard-Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/OldStandard-Italic.woff2', weight: '400', style: 'italic' },
    { path: './fonts/Besley-SemiBold-Capitals.woff2', weight: '600', style: 'normal' },
    { path: './fonts/Besley-ExtraBold.woff2', weight: '700', style: 'normal' },
    { path: './fonts/OldStandard-BoldItalic.woff2', weight: '700', style: 'italic' },
  ],
  variable: '--font-webster',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Webster’s 1913 Dictionary', template: '%s – Webster’s 1913 Dictionary' },
  description:
    'Webster’s Revised Unabridged Dictionary of 1913, corrected against scans of the printed pages, with its pronunciations and about 3,600 engravings.',
  alternates: { canonical: './' },
  openGraph: { type: 'website', siteName: 'Noah', locale: 'en_US', url: './' },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-theme="auto" className={webster.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch{}`,
          }}
        />
        {process.env.NODE_ENV === 'development' && (
          <Script
            src="//unpkg.com/react-grab/dist/index.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
        )}
      </head>
      <body className="bg-background font-serif text-foreground antialiased">
        {children}
        <FrontMatterPopover />
      </body>
    </html>
  );
}

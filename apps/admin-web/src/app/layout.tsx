import type { ReactNode } from 'react';
import { Inter, Noto_Sans_Devanagari } from 'next/font/google';
import { cssVariableDeclaration } from '@sabkuch/design-tokens';

import './globals.css';
import './shell.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--sk-font-inter',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  display: 'swap',
  variable: '--sk-font-devanagari',
});

export const metadata = {
  title: 'SabKuch Admin',
  description: 'SabKuch Wholesaler Admin portal shell',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${notoDevanagari.variable}`}>
      <head>
        <style>{`:root { ${cssVariableDeclaration()} --sk-font-family: var(--sk-font-inter), var(--sk-font-devanagari), "Noto Sans Devanagari", sans-serif; }`}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}

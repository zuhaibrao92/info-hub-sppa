// This is a server component, so it can export metadata
import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Inter } from 'next/font/google';


const inter = Inter({ subsets: ['latin'], weight: ['400','500','600','700','800'] });

export const metadata: Metadata = {
  title: 'VTO-SPPAP Info Hub',
  description: 'Key Matrics for SPPAP Training Components',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
      </head>
      <body className={`${inter.className} font-body antialiased bg-background`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import { Lora, Manrope } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { CartToast } from '@/components/CartToast';
import { CityModal } from '@/components/CityModal';
import { NotifyStockModal } from '@/components/NotifyStockModal';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';

const lora = Lora({
  subsets: ['cyrillic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-lora',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['cyrillic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${SITE_CONFIG.brandName} — Натуральный костромской лён для дома`,
  description:
    'Семейный магазин натурального костромского льна: льняные одеяла, подушки, постельное бельё, пледы и столовый текстиль. Доставка по всей России.',
  icons: {
    icon: assetPath('/favicon.png'),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${lora.variable} ${manrope.variable}`}>
      <body className="min-h-screen flex flex-col bg-linen text-ink antialiased">
        <StoreProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <CartToast />
          <CityModal />
          <NotifyStockModal />
        </StoreProvider>
      </body>
    </html>
  );
}

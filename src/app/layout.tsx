import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { Toaster } from "sonner";

import "./globals.css";

const manrope = Manrope({ variable: "--font-ui", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "Тайный Санта — подарки и жеребьёвка",
  description: "Подбор идей подарка и жеребьёвка участников для игры «Тайный Санта»",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-(--color-bg) text-(--color-text)">
        {children}
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}

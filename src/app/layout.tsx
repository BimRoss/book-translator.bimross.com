import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Book Translator — EPUB → переведённый EPUB",
  description: "Загрузи EPUB, выбери язык, переведи через свой DeepL ключ. Оформление сохраняется.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <header className="px-6 py-4 border-b border-slate-200">
          <h1 className="text-2xl font-black tracking-tight">📖 Book Translator</h1>
        </header>
        <main className="flex-1 px-6 py-8 max-w-3xl w-full mx-auto">{children}</main>
        <footer className="px-6 py-4 text-xs text-slate-500 border-t border-slate-200">
          v0 · EPUB only · BYOK DeepL · ключ в твоём localStorage, сервер только проксирует · BimRoss
        </footer>
      </body>
    </html>
  );
}

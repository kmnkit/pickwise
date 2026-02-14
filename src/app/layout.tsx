import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth-context";
import { Header } from "@/components/layout/header";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PickWise - 실구매자 추천 쇼핑 가이드",
  description: "광고 없는 실구매자 인증 기반 쇼핑 추천 랭킹",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen`}
      >
        {/* Glassmorphism Mesh Gradient Background */}
        <div className="mesh-gradient-bg" aria-hidden="true">
          <div className="mesh-orb-1" />
          <div className="mesh-orb-2" />
        </div>

        <AuthProvider>
          <Header />
          <main className="relative max-w-5xl mx-auto px-4 py-6">{children}</main>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}

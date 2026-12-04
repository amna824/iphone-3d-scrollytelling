import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SOLIS PRO — Forged in Titanium. Driven by Light.",
  description:
    "Explore the internal architecture of the Solis Pro flagship smartphone in an interactive scroll-driven exploded teardown.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="bg-[#000000] font-sans text-white/90 antialiased selection:bg-[#F26B2B]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}

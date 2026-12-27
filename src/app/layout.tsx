import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { EVENT_CONFIG } from "@/config/event";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${EVENT_CONFIG.title} · ${EVENT_CONFIG.badge}`,
  description: EVENT_CONFIG.subtitle,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className={plusJakartaSans.variable}>
      <body>{children}</body>
    </html>
  );
}

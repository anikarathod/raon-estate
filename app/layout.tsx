
import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";

import "./globals.css";

import Navbar from "@/components/Navbar";
import WhatsAppButton from "@/components/WhatsAppButton";

/* ==========================================
   RAON ESTATE — WEBSITE FONTS
========================================== */

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

/* ==========================================
   WEBSITE METADATA
========================================== */

export const metadata: Metadata = {
  title: "RAON ESTATE | Premium Real Estate",

  description:
    "Discover exceptional properties in Hyderabad, Goa and Bangalore with RAON ESTATE.",
};

/* ==========================================
   RESPONSIVE MOBILE VIEWPORT
========================================== */

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
  themeColor: "#F7F4ED",
};

/* ==========================================
   ROOT WEBSITE LAYOUT
========================================== */

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      style={{ colorScheme: "only light" }}
    >
      <body
        className={`
          ${inter.variable}
          ${playfair.variable}
          min-h-dvh
          w-full
          bg-background
          text-foreground
          font-sans
          antialiased
        `}
      >
        <Navbar />

        {children}

        <WhatsAppButton />
      </body>
    </html>
  );
}

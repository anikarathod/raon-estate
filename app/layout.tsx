
import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";

import "./globals.css";

import Navbar from "@/components/Navbar";
import WhatsAppButton from "@/components/WhatsAppButton";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: "RAON ESTATE | Premium Real Estate",

  description:
    "Discover exceptional properties in Hyderabad, Goa and Bangalore with RAON ESTATE.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ colorScheme: "light" }}>

      <body
        className={`${inter.variable} ${playfair.variable} font-sans antialiased`}
      >

        <Navbar />

        {children}

        <WhatsAppButton />

      </body>

    </html>
  );
}

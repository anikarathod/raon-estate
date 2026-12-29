import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";

import "./globals.css";

import Navbar from "@/components/Navbar";
import WhatsAppButton from "@/components/WhatsAppButton";
import VercelAnalytics from "@/components/VercelAnalytics";
import LeadAttribution from "@/components/LeadAttribution";

/* ==========================================
   WEBSITE FONTS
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
   GLOBAL SEO
========================================== */

const siteUrl = "https://www.raonestate.in";

const siteTitle =
  "RAON Estate | Properties in Hyderabad, Goa & Bangalore";

const siteDescription =
  "Find properties for sale in Hyderabad, Goa and Bangalore with RAON Estate. Explore luxury apartments, villas, residential plots, commercial properties, leading builders and new residential projects. Compare properties and request site visits.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: siteTitle,
    template: "%s | RAON Estate",
  },

  description: siteDescription,

  applicationName: "RAON Estate",

  authors: [
    {
      name: "RAON Estate",
      url: siteUrl,
    },
  ],

  creator: "RAON Estate",

  publisher: "RAON Estate",

  category: "Real Estate",

  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "RAON Estate",
    title: siteTitle,
    description: siteDescription,
  },

  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
};

/* ==========================================
   MOBILE VIEWPORT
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
      lang="en-IN"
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

        {/* PRIVACY-FRIENDLY VERCEL ANALYTICS */}

        <VercelAnalytics />

        {/* MARKETING CAMPAIGN ATTRIBUTION */}

        <LeadAttribution />
      </body>
    </html>
  );
}
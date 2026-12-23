import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = "https://www.raonestate.in";
const ABOUT_URL = `${SITE_URL}/about`;

const title =
  "About RAON Estate | Real Estate in Hyderabad, Goa & Bangalore";

const description =
  "Learn about RAON Estate, our real estate consultancy, developer network and personalised property buying assistance in Hyderabad, Goa and Bangalore.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: ABOUT_URL },

  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "RAON Estate",
    url: ABOUT_URL,
    title,
    description,
  },

  twitter: {
    card: "summary",
    title,
    description,
  },
};

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": `${ABOUT_URL}#webpage`,
      url: ABOUT_URL,
      name: "About RAON Estate",
      description,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` },
      breadcrumb: { "@id": `${ABOUT_URL}#breadcrumb` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${ABOUT_URL}#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: `${SITE_URL}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "About Us",
          item: ABOUT_URL,
        },
      ],
    },
  ],
};

export default function AboutLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      {children}
    </>
  );
}

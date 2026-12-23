export default function SeoSchema() {
  const siteUrl = "https://www.raonestate.in";

  const schema = {
    "@context": "https://schema.org",

    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,

        name: "RAON ESTATE",
        alternateName: "Raon Estate",

        url: `${siteUrl}/`,

        logo: {
          "@type": "ImageObject",
          "@id": `${siteUrl}/#logo`,
          url: `${siteUrl}/raon-logo.webp`,
          contentUrl: `${siteUrl}/raon-logo.webp`,
          caption: "RAON ESTATE Logo",
        },

        slogan: "A Dream Home With Us For You",

        description:
          "RAON ESTATE is a real estate consultancy offering apartments, luxury villas, residential plots and commercial properties for sale across Hyderabad, Goa and Bangalore.",

        telephone: "+91 6305370324",

        email: "raonestate@gmail.com",

        areaServed: [
          {
            "@type": "City",
            name: "Hyderabad",
          },
          {
            "@type": "State",
            name: "Goa",
          },
          {
            "@type": "City",
            name: "Bengaluru",
          },
        ],

        contactPoint: {
          "@type": "ContactPoint",
          telephone: "+91 6305370324",
          email: "raonestate@gmail.com",
          contactType: "sales",
          areaServed: "IN",
        },
      },

      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,

        name: "RAON ESTATE",
        alternateName: "Raon Estate",

        url: `${siteUrl}/`,

        inLanguage: "en-IN",

        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(
          /</g,
          "\\u003c"
        ),
      }}
    />
  );
}
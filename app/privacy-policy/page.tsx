import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how RAON Estate collects, uses and handles personal information submitted through our website and advertising campaigns.",
  alternates: {
    canonical: "https://www.raonestate.in/privacy-policy",
  },
};

const sections = [
  {
    title: "1. Information We Collect",
    content: [
      "We may collect your full name, mobile number, email address, property preferences, purchase timeline and other information you voluntarily provide when submitting a property enquiry.",
      "We may also receive information through Facebook and Instagram lead forms, WhatsApp, telephone calls and our website forms.",
      "Website usage information may include browser type, device information, pages visited and interactions with our website.",
    ],
  },
  {
    title: "2. How We Use Your Information",
    content: [
      "To respond to property enquiries and provide relevant project information, pricing, brochures and floor plans.",
      "To arrange site visits, provide property consultation and assist with purchase-related enquiries.",
      "To communicate with you through telephone, email or WhatsApp regarding your enquiry.",
      "To maintain and improve our website, services and advertising performance.",
    ],
  },
  {
    title: "3. Sharing of Information",
    content: [
      "Where necessary to assist with your enquiry, we may share relevant information with authorised team members, property developers, channel partners and service providers.",
      "Third-party services may process information to support website hosting, analytics, advertising, communication and lead management.",
      "We may disclose information where required or authorised by applicable law.",
    ],
  },
  {
    title: "4. Cookies and Analytics",
    content: [
      "Our website may use cookies and analytics technologies to understand website usage, improve functionality and measure advertising performance.",
      "You may manage cookies and relevant privacy preferences through your browser settings.",
    ],
  },
  {
    title: "5. Social Media and Advertising",
    content: [
      "Information submitted through Meta platforms, including Facebook and Instagram lead forms, may be received by RAON Estate for responding to your enquiry.",
      "Third-party platforms may also process information according to their own privacy policies.",
    ],
  },
  {
    title: "6. Data Security and Retention",
    content: [
      "We aim to use appropriate safeguards to protect personal information against unauthorised access, disclosure or misuse.",
      "Personal information is retained as reasonably necessary for the purpose for which it was collected, legitimate business requirements and applicable legal obligations.",
      "No method of electronic storage or transmission can guarantee absolute security.",
    ],
  },
  {
    title: "7. Your Privacy Choices",
    content: [
      "You may contact us to request access to, correction or deletion of your personal information, subject to applicable law.",
      "You may withdraw consent where consent is the basis of processing, request that we stop contacting you, or raise a privacy-related concern through our Contact Us page.",
    ],
  },
  {
    title: "8. Third-Party Links",
    content: [
      "Our website may contain links to external websites and services. Their collection and handling of personal information are governed by their respective privacy policies.",
    ],
  },
  {
    title: "9. Changes to This Privacy Policy",
    content: [
      "We may update this Privacy Policy to reflect changes in our services, data handling practices or applicable legal requirements.",
      "The updated version will be published on this page.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#F7F4ED] text-[#24302B] dark:bg-[#111714] dark:text-[#ECE8DE]">
      <section className="border-b border-[#B49A64]/30">
        <div className="mx-auto max-w-5xl px-5 py-16 text-center sm:px-8 sm:py-24">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#A78B50]">
            RAON ESTATE
          </p>

          <h1 className="font-serif text-4xl font-medium sm:text-6xl">
            Privacy Policy
          </h1>

          <div className="mx-auto my-6 h-px w-20 bg-[#B49A64]" />

          <p className="mx-auto max-w-2xl text-sm leading-7 opacity-75 sm:text-base">
            Understand how RAON Estate collects,
            uses and handles your personal information.
          </p>

          <p className="mt-5 text-xs opacity-60">
            Last updated: 30 December 2026
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-10 px-5 py-12 sm:px-8 sm:py-16">
        <div className="text-sm leading-8 opacity-85 sm:text-base">
          RAON Estate is a real estate consultancy
          assisting customers with property purchases
          in Hyderabad, Goa and Bengaluru.

          <br />
          <br />

          This Privacy Policy applies to information
          collected through our website, social media
          advertisements, enquiry forms and customer
          communications.
        </div>

        {sections.map((section) => (
          <article
            key={section.title}
            className="border-b border-[#B49A64]/20 pb-8"
          >
            <h2 className="mb-4 font-serif text-2xl font-medium sm:text-3xl">
              {section.title}
            </h2>

            <div className="space-y-3">
              {section.content.map((paragraph) => (
                <p
                  key={paragraph}
                  className="text-sm leading-8 opacity-85 sm:text-base"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </article>
        ))}

        <article className="rounded-2xl border border-[#B49A64]/40 bg-[#B49A64]/5 p-6 sm:p-10">
          <h2 className="mb-4 font-serif text-3xl">
            10. Contact Us
          </h2>

          <p className="text-sm leading-8 opacity-85 sm:text-base">
            If you have questions about this Privacy
            Policy, wish to withdraw consent, or would
            like to make a request regarding your
            personal information, please contact
            RAON Estate.
          </p>

          <Link
            href="/contact"
            className="mt-6 inline-flex rounded-lg bg-[#A78B50] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8F7541]"
          >
            Contact RAON Estate
          </Link>
        </article>
      </section>
    </main>
  );
}
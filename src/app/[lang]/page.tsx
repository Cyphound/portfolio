import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "./dictionaries";
import { SOCIALS } from "@/lib/site";
import Site from "@/components/Site";

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  // both languages ship with the page so the switch is instant
  const [es, en] = await Promise.all([getDictionary("es"), getDictionary("en")]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: "Bayron Gómez",
      alternateName: "Cyphound",
      jobTitle: lang === "es" ? "Desarrollador frontend y UI/UX" : "Frontend and UI/UX developer",
      address: { "@type": "PostalAddress", addressLocality: "Calama", addressCountry: "CL" },
      alumniOf: { "@type": "CollegeOrUniversity", name: "INACAP" },
      sameAs: [SOCIALS.github, SOCIALS.linkedin, SOCIALS.telegram],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Site dicts={{ es, en }} initial={lang} />
    </>
  );
}

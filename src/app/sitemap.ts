import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cyphound.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["es", "en"].map((l) => ({
    url: `${SITE}/${l}`,
    changeFrequency: "monthly",
    priority: l === "es" ? 1 : 0.8,
    alternates: { languages: { es: `${SITE}/es`, en: `${SITE}/en` } },
  }));
}

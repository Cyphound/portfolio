import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/instrument-sans/400.css";
import "@fontsource/instrument-sans/500.css";
import "@fontsource/instrument-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "../globals.css";
import { getDictionary, hasLocale, locales } from "./dictionaries";
import SmoothScroll from "@/components/SmoothScroll";
import Topo from "@/components/Topo";
import Preloader from "@/components/Preloader";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cyphound.vercel.app";

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const d = await getDictionary(lang);
  return {
    metadataBase: new URL(SITE),
    title: d.meta.title,
    description: d.meta.description,
    alternates: { canonical: `/${lang}`, languages: { es: "/es", en: "/en" } },
    openGraph: {
      title: d.meta.title,
      description: d.meta.description,
      url: `/${lang}`,
      siteName: "Bayron Gómez",
      locale: lang === "es" ? "es_CL" : "en_US",
      type: "profile",
    },
    icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "48x48" }], apple: "/apple-icon.png" },
  };
}

export const viewport: Viewport = { themeColor: "#efe6d8" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        {/* apply the saved desert-night theme before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(JSON.parse(localStorage.getItem('noche')))document.documentElement.dataset.theme='night'}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen overflow-x-hidden">
        <Preloader label={d.preloader.label} />
        <Topo />
        <div className="grain" aria-hidden />
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}

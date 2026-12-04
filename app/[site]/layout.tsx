import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/sites";
import { themeCss } from "@/lib/theme";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Analytics } from "@/components/Analytics";
import { CookieNotice } from "@/components/CookieNotice";
// Self-hosted fonts (no request to Google): only the files a page actually
// uses are downloaded by the browser.
import "@fontsource-variable/open-sans/wght.css";
import "@fontsource-variable/open-sans/wght-italic.css";
import "../globals.css";
import "../site-styles/cityquest.css";

type Props = { children: React.ReactNode; params: Promise<{ site: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = getSite((await params).site);
  if (!site) return {};
  return {
    metadataBase: new URL(`https://${site.domains[0]}`),
    title: { default: site.name, template: `%s` },
    description: site.tagline,
    robots: process.env.SITE_NOINDEX === "1" ? { index: false, follow: false } : undefined,
  };
}

export default async function SiteLayout({ children, params }: Props) {
  const site = getSite((await params).site);
  if (!site) notFound();

  const { layout, theme } = site;
  return (
    <html lang={site.locale}>
      <head>
        {theme.fonts.stylesheet && (
          <>
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href={theme.fonts.stylesheet} />
          </>
        )}
        <style dangerouslySetInnerHTML={{ __html: themeCss(site) }} />
      </head>
      <body
        data-site={site.id}
        data-header={layout.header}
        data-home={layout.home}
        data-card={layout.card}
        data-article={layout.article}
      >
        <Header site={site} />
        <main className="container main">{children}</main>
        <Footer site={site} />
        {site.ga4Id && (
          <Analytics
            ga4Id={site.ga4Id}
            domain={site.domains[0]}
            consentRequired={site.cookieNotice?.mode === "consent"}
          />
        )}
        {site.cookieNotice && <CookieNotice notice={site.cookieNotice} />}
      </body>
    </html>
  );
}

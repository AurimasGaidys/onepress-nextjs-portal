import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/sites";
import { themeCss } from "@/lib/theme";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Analytics } from "@/components/Analytics";
import { CookieNotice } from "@/components/CookieNotice";
// Self-hosted font (no request to Google), limited to the character sets
// the sites need. See app/fonts/open-sans.css.
import "../fonts/open-sans.css";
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
    // Large image previews are what Google Discover needs; without this meta
    // Google may show only a thumbnail. Test hosts still get the noindex
    // X-Robots-Tag header from proxy.ts, which wins over this meta.
    robots:
      process.env.SITE_NOINDEX === "1"
        ? { index: false, follow: false }
        : {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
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
        {/* Lets Google (Discover "Follow") and feed readers find the RSS feed,
            which proxy.ts re-serves from WordPress. */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title={site.name}
          href={`https://${site.domains[0]}/feed/`}
        />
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

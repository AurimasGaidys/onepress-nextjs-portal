import Script from "next/script";

/**
 * Google Analytics 4. The tag only reports when the page is viewed on the
 * site's canonical domain, so test addresses and localhost do not pollute
 * the statistics.
 */
export function Analytics({ ga4Id, domain }: { ga4Id: string; domain: string }) {
  if (!/^G-[A-Z0-9]+$/.test(ga4Id)) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`if (location.hostname === ${JSON.stringify(domain)}) {
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', ${JSON.stringify(ga4Id)});
}`}
      </Script>
    </>
  );
}

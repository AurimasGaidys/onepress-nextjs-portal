import Script from "next/script";

const CONSENT_KEY = "cookie-consent";

/**
 * Google Analytics 4. The tag only reports when the page is viewed on the
 * site's canonical domain, so test addresses and localhost do not pollute
 * the statistics. With `consentRequired`, analytics cookies stay off until
 * the visitor accepts in the cookie banner (Google Consent Mode).
 */
export function Analytics({
  ga4Id,
  domain,
  consentRequired,
}: {
  ga4Id: string;
  domain: string;
  consentRequired: boolean;
}) {
  if (!/^G-[A-Z0-9]+$/.test(ga4Id)) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`if (location.hostname === ${JSON.stringify(domain)}) {
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  window.gtag = gtag;
  if (${consentRequired ? "true" : "false"}) {
    var choice = null;
    try { choice = localStorage.getItem(${JSON.stringify(CONSENT_KEY)}); } catch (e) {}
    gtag('consent', 'default', {
      analytics_storage: choice === 'granted' ? 'granted' : 'denied',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
  }
  gtag('js', new Date());
  gtag('config', ${JSON.stringify(ga4Id)});
}`}
      </Script>
    </>
  );
}

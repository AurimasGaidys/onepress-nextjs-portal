"use client";

import { useEffect, useState } from "react";
import type { SiteConfig } from "@/sites/types";

const CONSENT_KEY = "cookie-consent";

type Notice = NonNullable<SiteConfig["cookieNotice"]>;

function read(): string | null {
  try {
    return window.localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
}

function save(value: string) {
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* private mode: the banner will simply show again next visit */
  }
}

/** Cookie banner shown until the visitor makes a choice. */
export function CookieNotice({ notice }: { notice: Notice }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Decided after mount, so the server-rendered (cached) HTML is the same for everyone.
    setVisible(read() === null);
  }, []);

  if (!visible) return null;

  const choose = (value: "granted" | "denied") => {
    save(value);
    setVisible(false);
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
    if (notice.mode === "consent" && gtag) {
      gtag("consent", "update", { analytics_storage: value });
    }
  };

  return (
    <div className="cookie-notice" role="region" aria-label="Slapukai">
      <p>
        {notice.text}
        {notice.moreHref && notice.moreLabel && (
          <>
            {" "}
            <a href={notice.moreHref}>{notice.moreLabel}</a>
          </>
        )}
      </p>
      <div className="cookie-actions">
        {notice.mode === "consent" && notice.reject && (
          <button type="button" className="cookie-reject" onClick={() => choose("denied")}>
            {notice.reject}
          </button>
        )}
        <button type="button" className="cookie-accept" onClick={() => choose("granted")}>
          {notice.accept}
        </button>
      </div>
    </div>
  );
}

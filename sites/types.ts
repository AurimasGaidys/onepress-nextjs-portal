export type NavItem = { label: string; href: string; children?: NavItem[] };

/** Design tokens: become CSS variables, so every component follows them. */
export type ThemeTokens = {
  colors: {
    background: string;
    surface: string;
    text: string;
    heading: string;
    muted: string;
    border: string;
    accent: string;
    accentText: string;
    link: string;
    headerBg: string;
    headerText: string;
    footerBg: string;
    footerText: string;
  /**
   * Removed sections: any path starting with `from` is permanently
   * redirected to `to` (so old URLs never return 404).
   */
  redirects?: { from: string; to: string }[];
  /** Yoast sitemap files to leave out of the sitemap index, by name prefix. */
  sitemapExclude?: string[];
  /** Author archive URLs (/author/{slug}/) that existed on the WordPress site. */
  authors?: Record<string, { id: number; name: string }>;
  };
  fonts: {
    body: string;
    heading: string;
    /**
     * External stylesheet that loads the fonts (optional). It blocks rendering,
     * so prefer a font bundled with the app where one is available.
     */
    stylesheet?: string;
  };
  fontSize: { base: string; h1: string; h2: string; cardTitle: string };
  radius: string;
  containerWidth: string;
  headerHeight: string;
};

/** Layout variants: pick a different structure per site without new code. */
export type LayoutVariants = {
  header: "inline" | "centered";
  home: "grid" | "featured";
  card: "bordered" | "flat" | "overlay";
  columns: 2 | 3 | 4;
  article: "narrow" | "wide";
};

export type SiteConfig = {
  id: string;
  /** Hostnames that serve this site (first one is canonical). */
  domains: string[];
  /** WordPress base URL (no trailing slash). */
  wpUrl: string;
  name: string;
  tagline: string;
  locale: string;
  logo: { src: string; alt: string; height: number };
  nav: NavItem[];
  home: {
    /** Fallback heading and intro when no WordPress block is configured or found. */
    title: string;
    intro: string;
    newsTitle: string;
    /** WordPress page whose content holds the hand-written landing block. */
    wpPageId?: number;
    /** Class of the element to lift out of that page (e.g. "cq"). */
    wpBlockClass?: string;
    /** Show news only from this WordPress category id. */
    newsCategoryId?: number;
    newsCount?: number;
    newsMore?: { label: string; href: string };
  };
  footerText: string;
  /**
   * Removed sections: any path starting with `from` is permanently
   * redirected to `to` (so old URLs never return 404).
   */
  redirects?: { from: string; to: string }[];
  /** Yoast sitemap files to leave out of the sitemap index, by name prefix. */
  sitemapExclude?: string[];
  /** Author archive URLs (/author/{slug}/) that existed on the WordPress site. */
  authors?: Record<string, { id: number; name: string }>;
  theme: ThemeTokens;
  layout: LayoutVariants;
  /** Fallback meta descriptions for pages where WordPress (Yoast) has none. */
  descriptions?: { home?: string; archive?: string };
  /** Google Analytics 4 measurement id (G-...). Loaded only on the canonical domain. */
  ga4Id?: string;
  /**
   * Cookie banner. "consent": analytics cookies are off until the visitor
   * accepts (what EU law expects). "notice": information only, analytics runs
   * regardless. Omit to show nothing.
   */
  cookieNotice?: {
    mode: "consent" | "notice";
    text: string;
    accept: string;
    reject?: string;
    /** Optional link to a privacy policy page. */
    moreHref?: string;
    moreLabel?: string;
  };
  /** Env var name holding the Cloudflare zone id for purges. */
  cfZoneEnv?: string;
};

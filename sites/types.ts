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
  };
  fonts: {
    body: string;
    heading: string;
    /** Stylesheet URL that loads the fonts (optional). */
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
  home: { title: string; intro: string; newsTitle: string };
  footerText: string;
  theme: ThemeTokens;
  layout: LayoutVariants;
  /** Env var name holding the Cloudflare zone id for purges. */
  cfZoneEnv?: string;
};

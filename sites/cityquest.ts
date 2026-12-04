import type { SiteConfig } from "./types";

const cities = [
  ["Anykščiai", "anyksciuose"],
  ["Biržai", "birzuose"],
  ["Druskininkai", "druskininkuose"],
  ["Ignalina", "ignalinoje"],
  ["Kėdainiai", "kedainiuose"],
  ["Klaipėda", "klaipedoje"],
  ["Kretinga", "kretingoje"],
  ["Marijampolė", "marijampoleje"],
  ["Molėtai", "moletuose"],
  ["Neringa", "neringoje"],
  ["Pakruojis", "pakruojyje"],
  ["Palanga", "palangoje"],
  ["Panevėžys", "panevezyje"],
  ["Šiauliai", "siauliuose"],
  ["Trakai", "trakuose"],
] as const;

// NOTE: city slugs above follow the pattern seen on the live site
// (/ka-veikti-anyksciuose/, /renginiai-anyksciuose/). Verify each one
// against the live menu before launch.

export const cityquest: SiteConfig = {
  id: "cityquest",
  domains: ["cityquest.lt", "www.cityquest.lt", "next.cityquest.lt"],
  wpUrl: process.env.CITYQUEST_WP_URL ?? "https://cityquest.lt",
  name: "CityQuest.lt",
  tagline: "didingų nuotykių namai",
  locale: "lt",
  logo: {
    src: "https://cityquest.lt/wp-content/uploads/2025/03/logo_main.png",
    alt: "CityQuest",
    height: 30,
  },
  nav: [
    {
      label: "Ką veikti",
      href: "#",
      children: cities.map(([label, slug]) => ({ label, href: `/ka-veikti-${slug}/` })),
    },
    {
      label: "Šventės ir mugės",
      href: "#",
      children: [
        ...cities.map(([label, slug]) => ({ label, href: `/renginiai-${slug}/` })),
        { label: "Kaziuko mugė", href: "/kaziuko-muge/" },
        { label: "Užgavėnės", href: "/uzgavenes/" },
      ],
    },
    { label: "Renginių naujienos", href: "/category/idomus-renginiai/" },
  ],
  home: {
    title: "Kas vyksta Lietuvos miestuose",
    intro:
      "Miestų šventės, mugės ir festivaliai su datomis, kurias patikrinome. Ir penkiolika gidų, ką veikti tuose pačiuose miestuose likusias metų dienas.",
    newsTitle: "Renginių naujienos",
  },
  footerText: "© CityQuest",
  // Values measured from the live site (Open Sans, grey text, white header,
  // bordered 3-column cards, gold accent link).
  theme: {
    colors: {
      background: "#ffffff",
      surface: "#ffffff",
      text: "#666666",
      heading: "#333333",
      muted: "#8a8a8a",
      border: "#e2e2e2",
      accent: "#2b2b2b",
      accentText: "#ffffff",
      link: "#a8791c",
      headerBg: "#ffffff",
      headerText: "rgba(0,0,0,0.6)",
      footerBg: "#222222",
      footerText: "#bbbbbb",
    },
    fonts: {
      body: '"Open Sans", Arial, sans-serif',
      heading: '"Open Sans", Arial, sans-serif',
      stylesheet:
        "https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700&display=swap",
    },
    fontSize: { base: "15px", h1: "34px", h2: "24px", cardTitle: "17px" },
    radius: "3px",
    containerWidth: "1080px",
    headerHeight: "80px",
  },
  layout: {
    header: "inline",
    home: "grid",
    card: "bordered",
    columns: 3,
    article: "narrow",
  },
  cfZoneEnv: "CITYQUEST_CF_ZONE_ID",
};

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

// Slugs copied from the live menu (2026-12-04). eventSlug lists the cities
// whose events page does not follow the /renginiai-{slug}/ pattern.
const eventSlug: Record<string, string> = { pakruojyje: "pakruojo-kraste" };

export const cityquest: SiteConfig = {
  id: "cityquest",
  domains: ["cityquest.lt", "www.cityquest.lt"],
  // WordPress admin and API live on the cms. subdomain; the public domain
  // is served by this app.
  wpUrl: process.env.CITYQUEST_WP_URL ?? "https://cms.cityquest.lt",
  name: "CityQuest.lt",
  tagline: "didingų nuotykių namai",
  locale: "lt",
  logo: {
    src: "/wp-content/uploads/2025/03/logo_main.png",
    alt: "CityQuest",
    height: 30,
  },
  nav: [
    {
      label: "Ką veikti",
      href: "/ka-veikti/",
      children: cities.map(([label, slug]) => ({ label, href: `/ka-veikti-${slug}/` })),
    },
    {
      label: "Šventės ir mugės",
      href: "/miestu-sventes/",
      children: [
        ...cities.map(([label, slug]) => ({
          label,
          href: `/renginiai-${eventSlug[slug] ?? slug}/`,
        })),
        { label: "Kaziuko mugė", href: "/kaziuko-muge-2027/" },
        { label: "Derliaus šventės", href: "/derliaus-sventes/" },
        { label: "Kalėdų eglės įžiebimas", href: "/kaledines-eglutes-iziebimas/" },
        { label: "Kalėdų mugės", href: "/kaledu-muges/" },
        { label: "Užgavėnės", href: "/uzgavenes-2027/" },
      ],
    },
    { label: "Renginių naujienos", href: "/category/idomus-renginiai/" },
    { label: "Patarimai", href: "/category/gyvenimiski-patarimai/" },
    { label: "EU parama", href: "/eu-parama/" },
  ],
  home: {
    title: "Kas vyksta Lietuvos miestuose",
    intro:
      "Miestų šventės, mugės ir festivaliai su datomis, kurias patikrinome. Ir penkiolika gidų, ką veikti tuose pačiuose miestuose likusias metų dienas.",
    newsTitle: "Renginių naujienos",
    // The live homepage is WordPress page 15393; its hand-written "cq" block
    // (search, city picker, upcoming festivals) is rendered as-is, so editors
    // keep maintaining it in WordPress.
    wpPageId: 15393,
    wpBlockClass: "cq",
    newsCategoryId: 27,
    newsCount: 6,
    newsMore: { label: "Visos renginių naujienos", href: "/category/idomus-renginiai/" },
  },
  footerText: "© CityQuest",
  // Shop and events calendar were removed (2026-12-04): their old URLs go to
  // the closest living page instead of returning 404.
  redirects: [
    { from: "/product/", to: "/ghosts/" },
    { from: "/product-category/", to: "/ghosts/" },
    { from: "/shop/", to: "/ghosts/" },
    { from: "/event/", to: "/miestu-sventes/" },
    { from: "/events/", to: "/miestu-sventes/" },
    // Page 13762 renamed to the year-specific slug (Aurimas, 2026-12-30).
    { from: "/kaziuko-muge/", to: "/kaziuko-muge-2027/" },
    // Evergreen pages 19272-19275 renamed to year slugs (Aurimas, 2026-12-30).
    { from: "/jonines/", to: "/jonines-2027/" },
    { from: "/juros-svente/", to: "/juros-svente-2027/" },
    { from: "/vilniaus-dienos/", to: "/vilniaus-dienos-2027/" },
    { from: "/kauno-diena/", to: "/kauno-diena-2027/" },
    // Older 2027 event pages moved to year slugs as well (Aurimas, 2026-12-30).
    { from: "/uzgavenes/", to: "/uzgavenes-2027/" },
    { from: "/sartu-lenktynes/", to: "/sartu-lenktynes-2027/" },
    { from: "/tramtatulis/", to: "/tramtatulis-2027/" },
    { from: "/traku-vasara/", to: "/traku-vasara-2027/" },
    { from: "/mazeikiu-miesto-svente/", to: "/mazeikiu-miesto-svente-2027/" },
    { from: "/taurages-miesto-svente/", to: "/taurages-miesto-svente-2027/" },
    { from: "/zapyskio-jonines/", to: "/zapyskio-jonines-2027/" },
    { from: "/moletu-miesto-svente/", to: "/moletu-miesto-svente-2027/" },
    { from: "/ignalinos-miesto-svente/", to: "/ignalinos-miesto-svente-2027/" },
    { from: "/birzu-miesto-svente/", to: "/birzu-miesto-svente-2027/" },
    { from: "/pakruojo-miesto-svente/", to: "/pakruojo-miesto-svente-2027/" },
    // One-off 2026 posts consolidated into the -2027 evergreen pages (option B, Aurimas 2026-12-30).
    { from: "/vilniaus-dienos-grizta-ko-laukti-didziausioje-sostines-sventeje/", to: "/vilniaus-dienos-2027/" },
    { from: "/viena-naktis-keturi-klubai-i-vilniaus-dienas-atkeliauja-audringos-vilniaus-naktys/", to: "/vilniaus-dienos-2027/" },
    { from: "/muzikos-pasauliai-susidurs-vilniaus-dienos-atidaryma-drebins-kamaniu-silelis-ir-free-finga/", to: "/vilniaus-dienos-2027/" },
    { from: "/vilniaus-dienu-startas-katedros-aikste-sudrebins-kamaniu-silelis-ir-free-finga/", to: "/vilniaus-dienos-2027/" },
    { from: "/galingas-vilniaus-dienu-akordas-katedros-aiksteje-jarucio-ir-montvydo-sou/", to: "/vilniaus-dienos-2027/" },
    { from: "/vilniaus-dienos-grizta-laukia-dronu-sou-naujos-scenos-ir-naktinis-selsmas/", to: "/vilniaus-dienos-2027/" },
    { from: "/vilniaus-dienos-grizta-su-trenksmu-ko-tiketis-didziausiame-sostines-festivalyje/", to: "/vilniaus-dienos-2027/" },
    { from: "/vilniaus-dienos-2026-trys-dienos-pramogu-kurias-privalai-patirti/", to: "/vilniaus-dienos-2027/" },
    { from: "/vilniaus-dienos-drebins-sostine-svarbiausia-informacija-lankytojams/", to: "/vilniaus-dienos-2027/" },
    { from: "/vilniaus-dienos-drebins-sostine-pasiruoskite-didziausiam-metu-festivaliui/", to: "/vilniaus-dienos-2027/" },
    { from: "/vilniaus-dienos-jau-rytoj-ka-svarbu-zinoti-pries-prasidedant-didziausiai-miesto-sventei/", to: "/vilniaus-dienos-2027/" },
    { from: "/juros-svente-2026-didziausiu-renginiu-gidas-kuriu-negalima-praleisti/", to: "/juros-svente-2027/" },
    { from: "/pakruojo-svente-2026-laukia-ispudingas-pasimatymas-su-kultura-ir-sportu/", to: "/pakruojo-miesto-svente-2027/" },
    { from: "/pakruojo-svente-atidaro-jautrus-festivalis-scenoje-vejo-balade/", to: "/pakruojo-miesto-svente-2027/" },
    { from: "/japoniski-akcentai-pakruojo-sventeje-minejo-lietuvos-ir-japonijos-draugyste/", to: "/pakruojo-miesto-svente-2027/" },
    { from: "/miesto-svente-birzai-sostine-mano-2026-nepamirstamo-savaitgalio-programa/", to: "/birzu-miesto-svente-2027/" },
    { from: "/birzu-miesto-svente-2026-nepamirstamo-savaitgalio-programa/", to: "/birzu-miesto-svente-2027/" },
    { from: "/zvaigzdziu-ir-ezeru-apsuptyje-arteja-didzioji-moletu-miesto-svente-2026/", to: "/moletu-miesto-svente-2027/" },
    { from: "/moletu-miesto-svente-tarp-zvaigzdziu-ezeru-2026-dvieju-dienu-pramogu-ir-renginiu-gidas/", to: "/moletu-miesto-svente-2027/" },
    { from: "/jubiliejine-ignalinos-miesto-svente-160-valandu-pramogu-kurias-privalote-patirti/", to: "/ignalinos-miesto-svente-2027/" },
    { from: "/mazeikiu-miesto-svente-miestas-vingyje-ventos-laukia-trys-dienos-varzybu-ir-pramogu/", to: "/mazeikiu-miesto-svente-2027/" },
    { from: "/arteja-taurages-miesto-svente-kvieciami-muges-prekybininkai/", to: "/taurages-miesto-svente-2027/" },
    { from: "/traku-vasara-2026-atskleista-pilna-festivalio-programa/", to: "/traku-vasara-2027/" },
    { from: "/nemuno-mitai-atgyja-kauno-gimtadienio-festivalis-sveskime-upe-kviecia-i-ispudinga-kelione/", to: "/kauno-diena-2027/" },
    { from: "/legendinis-ziemos-greitis-sugrizta-prasidejo-pasirengimas-sartu-2027-lenktynems/", to: "/sartu-lenktynes-2027/" },
    { from: "/atskleiskite-savo-talenta-startuoja-registracija-i-konkursa-tramtatulis-2027/", to: "/tramtatulis-2027/" },
    { from: "/stai-ir-uzgavenes/", to: "/uzgavenes-2027/" },
  ],
  // Products and events no longer exist. (Author pages are real archives now
  // that the headless-revalidate plugin is installed, so they stay listed.)
  sitemapExclude: ["product", "product_cat", "tribe_events", "tribe_events_cat"],
  // From the live author sitemap (2026-12-04).
  authors: {
    "functions-bot": { id: 2, name: "Ponas Botas" },
    "kasparas-turkslys": { id: 9, name: "Kasparas Turkšlys" },
    "mblinasurgagmail-com": { id: 1, name: "News Editor" },
    aurimas: { id: 3, name: "Aurimas Gaidys" },
    "rimas-grybutis": { id: 7, name: "Rimo mintys" },
    "kristina-tamsimova": { id: 8, name: "Kristina Tamsimova" },
  },
  // Values measured from the live site (Open Sans, grey text, white header,
  // bordered 3-column cards, gold accent link).
  theme: {
    colors: {
      background: "#ffffff",
      surface: "#ffffff",
      text: "#666666",
      heading: "#333333",
      muted: "#6b6b6b",
      border: "#e2e2e2",
      accent: "#2b2b2b",
      accentText: "#ffffff",
      link: "#8f6412",
      headerBg: "#ffffff",
      headerText: "rgba(0,0,0,0.6)",
      footerBg: "#222222",
      footerText: "#bbbbbb",
    },
    fonts: {
      // "Open Sans Variable" is bundled with the app (see app/[site]/layout.tsx).
      body: '"Open Sans Variable", "Open Sans", Arial, sans-serif',
      heading: '"Open Sans Variable", "Open Sans", Arial, sans-serif',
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
  // Used when Yoast has no meta description. {title} is the archive name.
  descriptions: {
    home: "Miestų šventės, mugės ir festivaliai Lietuvoje su patikrintomis datomis bei gidai, ką veikti penkiolikoje Lietuvos miestų.",
    archive: "{title}: naujausi straipsniai, renginiai ir naujienos svetainėje CityQuest.lt.",
  },
  // Same property the WordPress site used (MonsterInsights).
  ga4Id: "G-0775CLGDYE",
  cookieNotice: {
    mode: "consent",
    text: "Naudojame slapukus svetainės lankomumui matuoti. Ar sutinkate?",
    accept: "Sutinku",
    reject: "Atmesti",
    moreHref: "/privacy-policy/",
    moreLabel: "Privatumo politika",
  },
  cfZoneEnv: "CITYQUEST_CF_ZONE_ID",
};

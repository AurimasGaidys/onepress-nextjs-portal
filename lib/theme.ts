import type { SiteConfig } from "@/sites/types";

/** Turns a site's design tokens into CSS variables for the <html> element. */
export function themeCss(site: SiteConfig): string {
  const { colors, fonts, fontSize, radius, containerWidth, headerHeight } = site.theme;
  const vars: Record<string, string> = {
    "--bg": colors.background,
    "--surface": colors.surface,
    "--text": colors.text,
    "--heading": colors.heading,
    "--muted": colors.muted,
    "--border": colors.border,
    "--accent": colors.accent,
    "--accent-text": colors.accentText,
    "--link": colors.link,
    "--header-bg": colors.headerBg,
    "--header-text": colors.headerText,
    "--footer-bg": colors.footerBg,
    "--footer-text": colors.footerText,
    "--font-body": fonts.body,
    "--font-heading": fonts.heading,
    "--fs-base": fontSize.base,
    "--fs-h1": fontSize.h1,
    "--fs-h2": fontSize.h2,
    "--fs-card": fontSize.cardTitle,
    "--radius": radius,
    "--container": containerWidth,
    "--header-h": headerHeight,
    "--columns": String(site.layout.columns),
  };
  const body = Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  return `:root{${body}}`;
}

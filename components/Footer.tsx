import type { SiteConfig } from "@/sites/types";

export function Footer({ site }: { site: SiteConfig }) {
  return (
    <footer className="site-footer">
      <div className="container">{site.footerText}</div>
    </footer>
  );
}

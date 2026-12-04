import type { SiteConfig } from "@/sites/types";

export function Header({ site }: { site: SiteConfig }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="logo" href="/" aria-label={site.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={site.logo.src}
            alt={site.logo.alt}
            height={site.logo.height}
            style={{ height: site.logo.height }}
          />
        </a>
        {/* Menu switch for small screens: a real, focusable checkbox with a
            name; the burger icon is only its visual label. */}
        <input type="checkbox" id="nav-toggle" className="nav-toggle" aria-label="Meniu" />
        <label htmlFor="nav-toggle" className="nav-burger" aria-hidden="true">
          <span />
        </label>
        <nav className="nav" aria-label="Pagrindinis meniu">
          <ul>
            {site.nav.map((item) => (
              <li key={item.label} className={item.children ? "has-children" : undefined}>
                {item.children ? (
                  <>
                    <a className="nav-link" href={item.href}>
                      {item.label}
                    </a>
                    <ul className="submenu">
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <a href={child.href}>{child.label}</a>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <a className="nav-link" href={item.href}>
                    {item.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

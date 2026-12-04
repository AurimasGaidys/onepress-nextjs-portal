import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/sites";
import { searchSite } from "@/lib/wp";

type Props = {
  params: Promise<{ site: string }>;
  searchParams: Promise<{ s?: string | string[] }>;
};

export const metadata: Metadata = {
  title: "Paieška",
  robots: { index: false, follow: true },
};

/** Search reads the query string, so this page is rendered per request (not edge cached). */
export default async function SearchPage({ params, searchParams }: Props) {
  const site = getSite((await params).site);
  if (!site) notFound();

  const raw = (await searchParams).s;
  const term = (Array.isArray(raw) ? raw[0] : raw ?? "").trim();
  const hits = term.length >= 2 ? await searchSite(site, term) : [];

  return (
    <section className="search-page">
      <h1>Paieška</h1>
      <form className="search-form" action="/search/" method="get" role="search">
        <input type="search" name="s" defaultValue={term} placeholder="Ieškoti..." aria-label="Ieškoti" />
        <button type="submit">Ieškoti</button>
      </form>
      {term.length >= 2 && hits.length === 0 && <p>Pagal užklausą „{term}“ nieko nerasta.</p>}
      {hits.length > 0 && (
        <ul className="search-results">
          {hits.map((hit) => (
            <li key={hit.id}>
              <a href={hit.path}>{hit.title}</a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

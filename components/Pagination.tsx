/** WordPress-style pagination: /base/ for page 1, /base/page/N/ after that. */
export function Pagination({
  basePath,
  page,
  totalPages,
}: {
  basePath: string;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const href = (n: number) => (n <= 1 ? basePath : `${basePath}page/${n}/`);

  // First, last and a window around the current page.
  const numbers = new Set<number>([1, totalPages]);
  for (let n = page - 2; n <= page + 2; n++) if (n >= 1 && n <= totalPages) numbers.add(n);
  const sorted = [...numbers].sort((a, b) => a - b);

  return (
    <nav className="pagination" aria-label="Puslapiai">
      {page > 1 && (
        <a href={href(page - 1)} rel="prev">
          ← Ankstesnis
        </a>
      )}
      {sorted.map((n, i) => (
        <span key={n}>
          {i > 0 && n - sorted[i - 1] > 1 && <span className="pagination-gap">…</span>}
          {n === page ? (
            <span className="pagination-current" aria-current="page">
              {n}
            </span>
          ) : (
            <a href={href(n)}>{n}</a>
          )}
        </span>
      ))}
      {page < totalPages && (
        <a href={href(page + 1)} rel="next">
          Kitas →
        </a>
      )}
    </nav>
  );
}

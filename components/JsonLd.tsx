import type { ReactElement } from "react";

/** Structured data (schema.org JSON-LD) passed through from Yoast or the article body. */
export function JsonLd({ schema }: { schema: unknown }): ReactElement | null {
  if (schema == null) return null;
  let json: string;
  try {
    json = JSON.stringify(schema).replace(/</g, "\\u003c");
  } catch {
    // A structure too deep to serialise must not take the whole page down.
    return null;
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

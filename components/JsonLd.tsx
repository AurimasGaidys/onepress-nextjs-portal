import type { ReactElement } from "react";

/** Structured data (schema.org JSON-LD) passed through from Yoast. */
export function JsonLd({ schema }: { schema: unknown }): ReactElement | null {
  if (schema == null) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
    />
  );
}

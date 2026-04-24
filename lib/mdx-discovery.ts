import { readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Walk content/ for .mdx files and return their slugs (relative path,
 * minus the extension). Used by both the dynamic guide route's
 * generateStaticParams and the sitemap builder so they stay in sync.
 */
export function discoverMdxSlugs(): string[] {
  const root = join(process.cwd(), "content");
  const out: string[] = [];
  walk(root, "");
  return out;

  function walk(dir: string, relBase: string): void {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;
      const full = join(dir, entry.name);
      const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, rel);
      } else if (entry.isFile() && rel.endsWith(".mdx")) {
        out.push(rel.replace(/\.mdx$/, ""));
      }
    }
  }
}

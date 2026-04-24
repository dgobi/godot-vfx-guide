import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findNavEntry } from "@/lib/navigation";
import { PageNav } from "@/components/layout/PageNav";
import "@/components/mdx/prose.css";
import styles from "./page.module.css";

export const dynamicParams = false;

/**
 * Walk content/ for .mdx files and return their slugs (relative path,
 * minus the extension). Only existing files are prerendered — slugs
 * declared in _navigation.ts but not yet written stay 404 until they
 * land, which keeps HMR workers from re-trying failing dynamic imports
 * on every save.
 */
function discoverMdxSlugs(): string[] {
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

export function generateStaticParams() {
  return discoverMdxSlugs().map((slug) => ({ slug: slug.split("/") }));
}

type Frontmatter = {
  title?: string;
  description?: string;
  group?: string;
  demo?: string;
};

type MDXModule = {
  default: React.ComponentType;
  frontmatter?: Frontmatter;
};

async function loadPost(slug: string): Promise<MDXModule | null> {
  try {
    return (await import(`@/content/${slug}.mdx`)) as MDXModule;
  } catch {
    return null;
  }
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const joined = slug.join("/");
  const post = await loadPost(joined);
  if (!post) return {};
  const fm = post.frontmatter ?? {};
  return {
    title: fm.title,
    description: fm.description,
  };
}

export default async function GuidePage(props: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await props.params;
  const joined = slug.join("/");
  const post = await loadPost(joined);
  if (!post) notFound();

  const location = findNavEntry(joined);
  const Body = post.default;
  const fm = post.frontmatter ?? {};
  const title = fm.title ?? location?.current.title ?? "Untitled";
  const group = fm.group ?? location?.group ?? "Guide";

  return (
    <article className={styles.article}>
      <div className={styles.crumb}>
        {group} <span className={styles.sep}>/</span>{" "}
        <span className={styles.on}>Guide</span>
      </div>

      <h1 className={styles.title}>{renderTitle(title)}</h1>

      <div className={styles.bars} aria-hidden>
        <span />
        <span />
        <span />
      </div>

      <div className="mdx-prose">
        <Body />
      </div>

      {location ? <PageNav prev={location.prev} next={location.next} /> : null}
    </article>
  );
}

// Render the last word (or first <em>-wrapped text if present) in italics.
// If the title already contains `*word*` via markdown-ish syntax, honor that.
// Otherwise, italicize the last word for the signature cyan accent.
function renderTitle(title: string): React.ReactNode {
  const emMatch = /\*([^*]+)\*/.exec(title);
  if (emMatch) {
    const [full, emText] = emMatch;
    const i = title.indexOf(full);
    return (
      <>
        {title.slice(0, i)}
        <em>{emText}</em>
        {title.slice(i + full.length)}
      </>
    );
  }
  const words = title.split(" ");
  if (words.length === 1) return <em>{title}</em>;
  const last = words[words.length - 1];
  return (
    <>
      {words.slice(0, -1).join(" ")} <em>{last}</em>
    </>
  );
}

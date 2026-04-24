import type { MetadataRoute } from "next";
import { discoverMdxSlugs } from "@/lib/mdx-discovery";

const BASE_URL = "https://godot-vfx-field-guide.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
  ];

  for (const slug of discoverMdxSlugs()) {
    entries.push({
      url: `${BASE_URL}/guide/${slug}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  return entries;
}

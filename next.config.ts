import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { mdxTheme } from "./lib/mdx-theme";

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "mdx"],
};

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [
      "remark-gfm",
      "remark-frontmatter",
      ["remark-mdx-frontmatter", { name: "frontmatter" }],
    ],
    rehypePlugins: [
      [
        "rehype-pretty-code",
        {
          theme: mdxTheme,
          keepBackground: false,
          defaultLang: "plaintext",
          bypassInlineCode: true,
        },
      ],
    ],
  },
});

export default withMDX(nextConfig);

import type { MDXComponents } from "mdx/types";
import {
  Lede,
  KeyPoints,
  KeyPoint,
  Callout,
  DemoFrame,
  CodeBlockFigure,
  RecipeCard,
  ShaderFrame,
} from "@/components/mdx";

const components = {
  Lede,
  KeyPoints,
  KeyPoint,
  Callout,
  DemoFrame,
  RecipeCard,
  ShaderFrame,

  // rehype-pretty-code wraps every fenced block in
  //   <figure data-rehype-pretty-code-figure>...</figure>
  // so routing figure through CodeBlockFigure catches them all.
  figure: CodeBlockFigure,
} satisfies MDXComponents;

export function useMDXComponents(): MDXComponents {
  return components;
}

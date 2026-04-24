import type { ReactNode, ReactElement } from "react";

/**
 * Recursively join the text content of any React children tree.
 * Used by CodeBlock to produce clipboard-ready source text from the
 * deeply nested token spans rehype-pretty-code emits.
 */
export function childrenToText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(childrenToText).join("");
  if (typeof node === "object" && "props" in node) {
    const el = node as ReactElement<{ children?: ReactNode }>;
    return childrenToText(el.props?.children);
  }
  return "";
}

import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { childrenToText } from "@/lib/children-to-text";
import { CopyButton } from "./CopyButton";
import styles from "./CodeBlock.module.css";

type FigureProps = {
  "data-rehype-pretty-code-figure"?: string;
  children?: ReactNode;
};

type PreProps = {
  "data-language"?: string;
  children?: ReactNode;
};

type CodeProps = {
  className?: string;
  "data-language"?: string;
  "data-theme"?: string;
  children?: ReactNode;
};

/**
 * Wraps the <figure> rehype-pretty-code emits and restyles it into
 * the prototype's code block: header bar with LANG badge + path + copy,
 * then the numbered-line pre body.
 *
 * Runs as a Server Component so it can inspect the MDX-compiled children
 * directly (client boundaries would strip the element metadata it needs).
 * The copy button lives in a separate Client Component.
 */
export function CodeBlockFigure(props: FigureProps) {
  const { children } = props;

  let captionText: ReactNode = null;
  let preNode: ReactElement<PreProps> | null = null;
  let language: string | undefined;

  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const el = child as ReactElement<
      PreProps & { "data-rehype-pretty-code-title"?: string }
    >;
    const type = el.type;
    const typeName = typeof type === "string" ? type : "";

    if (typeName === "figcaption") {
      captionText = el.props?.children ?? null;
      return;
    }
    if (typeName === "pre") {
      preNode = el as ReactElement<PreProps>;
      language = el.props?.["data-language"];

      if (!language) {
        // Fall back to the inner <code>'s className="language-xxx"
        const codeChild = el.props?.children;
        if (isValidElement(codeChild)) {
          const codeEl = codeChild as ReactElement<CodeProps>;
          language = codeEl.props?.["data-language"];
          if (!language) {
            const m = /language-(\w+)/.exec(codeEl.props?.className ?? "");
            language = m?.[1];
          }
        }
      }
    }
  });

  // If no pre was detected (should never happen under rehype-pretty-code,
  // but guards against surprise AST shapes), fall through and render raw.
  if (!preNode) {
    return <figure>{children}</figure>;
  }

  const sourceText = childrenToText(preNode);

  return (
    <div className={styles.block}>
      <div className={styles.head}>
        <div className={styles.headLeft}>
          {language ? (
            <span className={styles.lang}>{language.toUpperCase()}</span>
          ) : null}
          {captionText ? (
            <span className={styles.path}>{captionText}</span>
          ) : null}
        </div>
        <CopyButton text={sourceText} />
      </div>
      <div className={styles.body}>{preNode}</div>
    </div>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import styles from "./ShaderFrame.module.css";

type Tab = "shader" | "fragment";

export function ShaderFrame({
  label,
  preview,
  shaderCode,
  fragmentCode,
}: {
  label: string;
  preview: ReactNode;
  shaderCode: ReactNode;
  fragmentCode?: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("shader");
  const hasFragmentView = fragmentCode != null;

  return (
    <figure className={styles.frame}>
      <header className={styles.head}>
        <div className={styles.label}>
          Shader: <strong>{label}</strong>
        </div>
        <div className={styles.live}>
          <span className={styles.pulse} aria-hidden />
          WebGL preview
        </div>
      </header>
      <div className={styles.split}>
        <div className={styles.preview}>{preview}</div>
        <div className={styles.code}>
          {hasFragmentView ? (
            <div className={styles.tabs} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "shader"}
                onClick={() => setTab("shader")}
                className={`${styles.tab} ${tab === "shader" ? styles.tabActive : ""}`}
              >
                Godot shader
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "fragment"}
                onClick={() => setTab("fragment")}
                className={`${styles.tab} ${tab === "fragment" ? styles.tabActive : ""}`}
              >
                Fragment only
              </button>
            </div>
          ) : null}
          <div className={styles.codeBody}>
            {tab === "shader" ? shaderCode : fragmentCode}
          </div>
        </div>
      </div>
    </figure>
  );
}

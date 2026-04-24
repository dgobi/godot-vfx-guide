"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigation } from "@/content/_navigation";
import styles from "./Sidebar.module.css";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <Link href="/" className={styles.brand}>
        <div className={styles.brandMark} aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 L14.5 10 L21 12 L14.5 14 L12 21 L9.5 14 L3 12 L9.5 10 Z" />
          </svg>
        </div>
        <div className={styles.brandName}>
          Godot VFX
          <br />
          <em>Field Guide</em>
        </div>
      </Link>

      <nav className={styles.nav} aria-label="Guide sections">
        {navigation.map((group) => (
          <div key={group.label} className={styles.group}>
            <div className={styles.groupLabel}>{group.label}</div>
            {group.items.map((item) => {
              const href = `/guide/${item.slug}`;
              const active = pathname === href;
              return (
                <Link
                  key={item.slug}
                  href={href}
                  className={`${styles.item} ${active ? styles.itemActive : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.title}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className={styles.foot}>
        Designed for <strong>Godot 4.6+</strong>
        <br />
        Make it move. Make it sparkle.
      </div>
    </aside>
  );
}

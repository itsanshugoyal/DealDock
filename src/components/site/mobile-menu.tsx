"use client";
import { useRef } from "react";
import { List } from "@phosphor-icons/react/dist/ssr/List";
import styles from "./site.module.css";

/** The phone menu: a native popover, so tapping outside or Escape closes it; a tapped link closes it too. */
export function MobileMenu({ links }: { links: [label: string, href: string][] }) {
  const panel = useRef<HTMLDivElement>(null);
  return (
    <>
      <button type="button" className={styles.menuButton} popoverTarget="site-menu" aria-label="Menu"><List size={22} weight="bold" aria-hidden="true" /></button>
      <div id="site-menu" popover="auto" ref={panel} className={styles.menuPanel} onClick={event => { if ((event.target as Element).closest("a")) panel.current?.hidePopover(); }}>
        <nav aria-label="Menu">
          <ul>{links.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </nav>
      </div>
    </>
  );
}

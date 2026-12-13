"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { WEBSITE_TABS } from "./websiteContent";
import styles from "./MarketingWebsite.module.css";

/** Phone only: the ☰ button top right; the tabs (Home–FAQs) drop down from it. Tapping a tab closes it. */
export function WebsiteMenu({ active }: { active: string }) {
  const [open, setOpen] = useState(false);
  return <div className={styles.phoneMenu}>
    <button type="button" className={styles.menuButton} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="website-menu" onClick={() => setOpen(!open)}>
      {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
    </button>
    {open && <div id="website-menu" className={styles.menuDrop}>
      {WEBSITE_TABS.map((tab) => <Link key={tab.label} href={active === "Home" && tab.href.startsWith("/website#") ? tab.href.slice("/website".length) : tab.href} aria-current={tab.label === active && !tab.href.includes("#") ? "page" : undefined} onClick={() => setOpen(false)}>{tab.label}</Link>)}
    </div>}
  </div>;
}

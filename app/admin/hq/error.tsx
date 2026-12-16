"use client";
import { EmptyState } from "@/components/admin/hq/HqUi";
import s from "@/components/admin/hq/hq.module.css";
export default function Error({ reset }: { reset: () => void }) {
  return <section className={s.panel}><EmptyState title="This view could not be loaded" description="Try again to request a fresh view. No figures are shown until the request succeeds." /><div className={s.panelFooter}><button className={s.button} onClick={reset}>Try again</button></div></section>;
}

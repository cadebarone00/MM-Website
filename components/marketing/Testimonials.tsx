import styles from "./Testimonials.module.css";

/** One approved testimonial, as the website receives it (no account details). The marketing folder never imports lib code. */
export type WebsiteTestimonial = { id: string; name: string; role: string | null; quote: string; rating: number | null };

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join("") || "B";

/**
 * Testimonials (owner 2026-12-14): last section of the website, below the invite envelope. Real, approved quotes only
 * (project_specs.md "Feature: Testimonial collector"); the page hides the whole section until there are enough.
 * Three cards: quote on top, avatar + name + role below.
 */
export function Testimonials({ items }: { items: readonly WebsiteTestimonial[] }) {
  return <section id="testimonials" className={styles.section} aria-label="Testimonials">
    <h2>Testimonials</h2>
    <p className={styles.sub}>What groups say after a season on Balata.</p>
    <div className={styles.grid}>{items.slice(0, 6).map((t) => <figure className={styles.card} key={t.id}>
      <blockquote>{t.quote}</blockquote>
      <figcaption>
        <span className={styles.avatar} aria-hidden="true">{initials(t.name)}</span>
        <span className={styles.who}><b>{t.name}</b>{t.role && <small>{t.role}</small>}</span>
      </figcaption>
    </figure>)}</div>
  </section>;
}

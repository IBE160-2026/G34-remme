import { INTRO_HEADLINE, INTRO_LEDE, PRINCIPLES } from "@/lib/messages";

/** Left column of the input page: what the app does, in four principles. */
export function Intro() {
  return (
    <section aria-labelledby="intro-headline">
      <h1 id="intro-headline" className="font-serif text-display text-ink">
        {INTRO_HEADLINE}
      </h1>
      <p className="mt-5 font-serif text-lede text-ink-muted">{INTRO_LEDE}</p>
      <ul className="mt-7 border-t border-rule">
        {PRINCIPLES.map((principle) => (
          <li key={principle.title} className="border-b border-rule py-4">
            <p className="font-serif text-title text-ink">{principle.title}</p>
            <p className="mt-1 text-body text-ink-muted">{principle.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

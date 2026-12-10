import { Check } from "lucide-react";
import { EYEBROW_CLASS } from "../../styles/uiClasses";
import { Brand } from "../Brand";
import { ThemeToggle } from "../layout/ThemeToggle";

/** Title + lead at the top of an auth card. */
export function AuthCardHeader({ title, lead }) {
  return (
    <div className="grid gap-1.5">
      <h2 className="font-display text-2xl font-bold tracking-tight text-label">{title}</h2>
      {lead ? <p className="text-sm leading-relaxed text-secondary-label">{lead}</p> : null}
    </div>
  );
}

/**
 * Two-column auth page: marketing copy on the left, card on the right.
 * @param {object} props
 * @param {React.ReactNode} props.eyebrow
 * @param {React.ReactNode} props.title - h1
 * @param {React.ReactNode} props.lead
 * @param {string[]} [props.features] - check-marked bullet list
 * @param {React.ReactNode} props.children - card content
 */
export function AuthShell({ eyebrow, title, lead, features, children }) {
  return (
    <div className="relative grid min-h-dvh items-center gap-10 bg-canvas px-5 py-14 sm:px-8 lg:grid-cols-[1.1fr_minmax(380px,0.9fr)] lg:gap-16 lg:px-[max(32px,calc((100%-1180px)/2))]">
      <ThemeToggle className="absolute right-4 top-4" tooltipSide="left" />
      <section className="grid max-w-xl content-center gap-5 animate-slide-up motion-reduce:animate-none">
        <Brand size="lg" />
        <p className={EYEBROW_CLASS}>{eyebrow}</p>
        <h1 className="font-display text-[clamp(30px,4.6vw,52px)] font-bold leading-[1.05] tracking-tight text-label">{title}</h1>
        <p className="max-w-lg text-[17px] leading-relaxed text-secondary-label">{lead}</p>
        {features?.length ? (
          <ul className="flex flex-wrap gap-2">
            {features.map((feature) => (
              <li key={feature} className="inline-flex items-center gap-1.5 rounded-full border border-separator bg-surface px-3 py-1.5 text-[13px] font-semibold text-label">
                <Check aria-hidden="true" className="size-3.5 text-tint" />
                {feature}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      <section className="w-full max-w-[460px] justify-self-center rounded-xl border border-separator bg-surface p-6 shadow-card animate-scale-in motion-reduce:animate-none sm:p-8 lg:justify-self-end">
        {children}
      </section>
    </div>
  );
}

import { cn } from "../lib/cn";

const SIZE = {
  sm: { mark: "size-8", name: "text-base" },
  md: { mark: "size-[38px]", name: "text-lg" },
  lg: { mark: "size-12", name: "text-2xl" },
};

/**
 * BioSafe Pest logo (shield + wordmark).
 * @param {{ size?: "sm"|"md"|"lg", className?: string }} props
 */
export function Brand({ size = "md", className }) {
  const preset = SIZE[size] ?? SIZE.md;
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-bold text-brand-deep dark:text-label", className)}>
      <img className={cn("shrink-0 object-contain", preset.mark)} src="/biosafe-shield.png" alt="" />
      <span className={cn("font-display leading-none tracking-tight", preset.name)}>
        BioSafe <em className="font-semibold not-italic text-tint">Pest</em>
      </span>
    </span>
  );
}

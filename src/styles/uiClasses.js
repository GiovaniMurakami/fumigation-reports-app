/**
 * Shared Tailwind class strings. Import from here instead of re-declaring in
 * components. Tokens live in `src/index.css` (@theme); dark mode swaps the
 * CSS variables, so these presets need no `dark:` variants.
 */

/** Keyboard focus ring for custom controls (buttons, pills, triggers). */
export const FOCUS_RING =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tint-ring";

/** Text input / select / textarea. Error state is driven by `aria-invalid`. */
export const INPUT_CLASS =
  "block w-full min-w-0 min-h-11 rounded-sm border border-line bg-control px-3 py-2.5 text-[15px] leading-tight text-control-text shadow-xs transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-placeholder hover:border-line-strong focus:border-tint focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-control-muted disabled:opacity-60 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:shadow-danger-focus";

/** Textarea variant of INPUT_CLASS. */
export const TEXTAREA_CLASS = `${INPUT_CLASS} min-h-24 resize-y`;

/** Native select variant (keeps the OS arrow, adds right padding). */
export const SELECT_CLASS = `${INPUT_CLASS} cursor-pointer pr-9`;

/** Label above a field. */
export const LABEL_CLASS = "text-[13px] font-semibold text-field-label";

/** Required marker appended to labels. */
export const REQUIRED_MARK_CLASS = "ml-0.5 text-danger";

/** Help text below a field. */
export const HINT_CLASS = "text-xs leading-snug text-secondary-label";

/** Field error text below a field. */
export const ERROR_TEXT_CLASS = "text-xs font-semibold leading-snug text-danger";

/** Vertical stack wrapping label + control + hint/error. */
export const FIELD_WRAPPER_CLASS = "grid min-w-0 content-start gap-1.5";

/** Two-column responsive grid for form fields. */
export const FIELD_GRID_CLASS = "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5";

/** Elevated surface card. */
export const CARD_CLASS =
  "rounded-lg border border-separator bg-surface p-5 shadow-card sm:p-6";

/** Flat section block inside a card/page. */
export const SECTION_CLASS =
  "grid gap-4 rounded-lg border border-separator bg-surface p-5 sm:p-7";

/** Muted inset panel (repeatable items, chip editors, help boxes). */
export const PANEL_CLASS =
  "rounded-md border border-separator bg-surface-muted p-4";

/** Section title (h2). */
export const SECTION_TITLE_CLASS =
  "font-display text-lg font-semibold tracking-tight text-label";

/** Page title (h1). */
export const PAGE_TITLE_CLASS =
  "font-display text-[clamp(28px,4vw,40px)] font-bold leading-tight tracking-tight text-label";

/** Small uppercase label above titles. */
export const EYEBROW_CLASS =
  "text-xs font-bold uppercase tracking-[0.08em] text-tint";

/** Secondary/muted paragraph text. */
export const MUTED_TEXT_CLASS = "text-sm text-secondary-label";

/** Small pill/badge. */
export const BADGE_CLASS =
  "inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-secondary-label";

/** Text-style link button. */
export const LINK_CLASS =
  `inline-flex items-center gap-1 rounded-sm font-semibold text-tint underline-offset-2 hover:underline ${FOCUS_RING}`;

/** Base button (layout + motion). Variants/sizes are composed in Button.jsx. */
export const BUTTON_BASE_CLASS =
  `inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-md border font-semibold transition-[background-color,border-color,color,transform,box-shadow] duration-150 active:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-55 ${FOCUS_RING}`;

export const BUTTON_VARIANT_CLASS = {
  primary: "border-transparent bg-tint text-on-tint shadow-xs hover:bg-tint-pressed",
  secondary: "border-line bg-surface text-label shadow-xs hover:border-line-strong hover:bg-surface-muted",
  ghost: "border-transparent bg-transparent text-secondary-label hover:bg-fill hover:text-label",
  danger: "border-transparent bg-danger text-white shadow-xs hover:bg-danger-pressed dark:text-[#2a0906]",
  whatsapp: "border-transparent bg-whatsapp text-on-whatsapp shadow-xs hover:bg-whatsapp-pressed",
};

export const BUTTON_SIZE_CLASS = {
  sm: "min-h-9 px-3 text-[13px]",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-5 text-[15px]",
};

export const ICON_BUTTON_SIZE_CLASS = {
  sm: "size-8 text-[13px]",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
};

/** Surface for floating content (popover, tooltip-like menus). */
export const POPOVER_SURFACE_CLASS =
  "z-50 rounded-md border border-separator bg-surface text-label shadow-lg outline-none data-[state=open]:animate-popover-in data-[state=closed]:animate-popover-out motion-reduce:animate-none";

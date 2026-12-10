const PULSE_CLASS = "animate-highlight-pulse";
const FOCUSABLE = "input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex='-1'])";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function scrollBehavior() {
  return prefersReducedMotion() ? "auto" : "smooth";
}

/** Briefly pulses an element (used to point at the field that has an error). */
export function pulse(element) {
  if (!element) return;
  element.classList.remove(PULSE_CLASS);
  void element.offsetWidth;
  element.classList.add(PULSE_CLASS);
  const done = () => element.classList.remove(PULSE_CLASS);
  element.addEventListener("animationend", done, { once: true });
  window.setTimeout(done, 1400);
}

/**
 * Scrolls to and focuses the control with `fieldId` (or the first focusable
 * element inside it), then pulses its `[data-field]` wrapper.
 * @returns {boolean} whether the field was found
 */
export function focusField(fieldId) {
  if (!fieldId || typeof document === "undefined") return false;
  const target = document.getElementById(fieldId)
    || document.querySelector(`[data-field="${String(fieldId).replace(/["\\]/g, "\\$&")}"]`);
  if (!target) return false;
  const focusable = target.matches(FOCUSABLE) ? target : target.querySelector(FOCUSABLE);
  target.scrollIntoView?.({ behavior: scrollBehavior(), block: "center" });
  focusable?.focus({ preventScroll: true });
  pulse(target.closest("[data-field]") || target);
  return true;
}

/** Scrolls a section into view and focuses its first control (or its heading). */
export function focusSection(sectionId) {
  const section = typeof document !== "undefined" ? document.getElementById(sectionId) : null;
  if (!section) return false;
  section.scrollIntoView?.({ behavior: scrollBehavior(), block: "start" });
  const focusable = section.querySelector(FOCUSABLE);
  const heading = section.querySelector("h2, h3, [data-section-heading]");
  if (focusable) focusable.focus({ preventScroll: true });
  else if (heading) {
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
  return true;
}

/**
 * Normalizes `["a", { value, label, description, disabled }]` into option objects.
 * @returns {Array<{ value: string, label: string, description?: string, disabled?: boolean }>}
 */
export function normalizeOptions(options = []) {
  return options.map((option) =>
    typeof option === "object" && option !== null
      ? {
          value: String(option.value),
          label: option.label ?? String(option.value),
          description: option.description,
          disabled: option.disabled,
        }
      : { value: String(option), label: String(option) },
  );
}

/** Lowercases and strips accents/extra spaces, for search matching. */
export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Default combobox filter: every query word must appear in label or description. */
export function matchesQuery(option, query) {
  const words = normalizeText(query).split(" ").filter(Boolean);
  if (!words.length) return true;
  const haystack = normalizeText(`${option.label} ${option.description || ""}`);
  return words.every((word) => haystack.includes(word));
}

export const formatDate = (value) => {
  const raw = String(value || "");
  const normalized =
    /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? `${raw}T12:00:00`
      : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)
        ? `${raw}:00`
        : raw;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value || "";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
};

export const formatDateOnly = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(date);
};

export const valueOf = (values, entryId) => values[entryId] || "";

const looksLikeDateTime = (value) =>
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:?\d{2})?)?)?$/.test(
    String(value),
  );

export const formatValue = (value) => {
  if (value == null || value === "") return "";
  if (Array.isArray(value)) return value.map((item, index) => {
    if (item && typeof item === "object" && !item.nome && !item.url) {
      const entries = Object.entries(item).filter(([key, val]) => key !== "Item" && formatValue(val));
      if (!entries.length) return "";
      return `${item.Item || item.Ponto || `Item ${index + 1}`}: ${entries.map(([key, val]) => `${key}: ${formatValue(val)}`).join("; ")}`;
    }
    return formatValue(item);
  }).filter(Boolean).join(" | ");
  if (typeof value === "object") {
    if (value.nome) return value.nome;
    if (value.url) return value.url;
    return Object.entries(value).map(([key, val]) => `${key}: ${formatValue(val)}`).filter(Boolean).join("; ");
  }
  if (looksLikeDateTime(value)) return formatDate(value);
  return String(value);
};

/** dd/mm/aaaa for a calendar day ("YYYY-MM-DD" is read at local noon to avoid TZ shifts) or any date value. */
export const formatCalendarDate = (value) => {
  const raw = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatDateOnly(`${raw}T12:00:00`);
  return formatDateOnly(value);
};

/** "01/02/2026 – 07/02/2026", a single date when both ends match, or "Sem data". */
export const formatDateRange = (inicio, fim) => {
  const start = formatCalendarDate(inicio);
  const end = formatCalendarDate(fim);
  if (!start && !end) return "Sem data";
  if (start === end) return start;
  return `${start} – ${end}`;
};

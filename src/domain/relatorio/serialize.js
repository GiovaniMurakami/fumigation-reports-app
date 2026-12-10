import { dateToIso } from "../../utils/dateTime";
import { formatValue } from "../../utils/formatters";

const pad = (value) => String(value).padStart(2, "0");

/** Multi-select values are stored by the create form as "A | B". */
export const MULTI_SEPARATOR = " | ";

export const trimString = (value) => (value == null ? "" : String(value).trim());

/** Fumigação lots: trimmed, empty rows dropped. */
export function cleanLotes(lotes) {
  return (Array.isArray(lotes) ? lotes : []).map((lote) => trimString(lote)).filter(Boolean);
}

/** Carregamento rows: trimmed; rows with both cells empty dropped (partial rows kept for validation). */
export function cleanLotesQuantidades(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({ lote: trimString(row?.lote), quantidade: trimString(row?.quantidade) }))
    .filter((row) => row.lote || row.quantidade);
}

/**
 * Repeatable items as stored by the create form: 1-based `indexKey` first, then
 * the item keys; items with no filled value are dropped.
 */
export function buildRepeatable(items, indexKey) {
  return (Array.isArray(items) ? items : [])
    .map((item, index) => ({ [indexKey]: index + 1, ...item }))
    .filter((item) => Object.entries(item).some(([key, value]) => key !== indexKey && formatValue(value)));
}

/**
 * Report date (ISO with Z/offset, or naive local string) -> local input value
 * "YYYY-MM-DDTHH:mm". Unlike `toDateTimeInputValue`, ISO strings with an
 * offset are converted to local time instead of being sliced.
 */
export function isoToLocalInput(value) {
  if (!value) return "";
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return `${raw}T00:00`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(raw)) return raw.slice(0, 16);
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Local input value -> ISO string (UTC), or undefined when empty/invalid. */
export const localInputToIso = (value) => dateToIso(value);

/** Structural equality for plain JSON values. */
export function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key]));
}

/** Converts a stored scalar to an input string without losing information. */
export function scalarToInput(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return formatValue(value);
}

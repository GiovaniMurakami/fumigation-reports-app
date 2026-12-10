import { AlertCircle } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { cn } from "../../lib/cn";
import { focusField } from "../../lib/focus";
import { FOCUS_RING } from "../../styles/uiClasses";

/** Accepts `{ fieldId: message }` or `[{ id, message, label? }]`. */
function toList(errors, labels) {
  if (!errors) return [];
  const list = Array.isArray(errors)
    ? errors
    : Object.entries(errors).map(([id, message]) => ({ id, message }));
  return list
    .filter((item) => item && item.message)
    .map((item) => ({ ...item, label: item.label ?? labels?.[item.id] }));
}

/**
 * Error summary shown after a failed submit. Moves focus to itself when it
 * mounts (and whenever `focusKey` changes); each entry links to its field,
 * focusing it and pulsing its wrapper.
 * @param {object} props
 * @param {Record<string, string>|Array<{ id: string, message: string, label?: string }>} props.errors
 * @param {Record<string, string>} [props.labels] - field id -> human label
 * @param {React.ReactNode} [props.title] - defaults to "Revise N campo(s)"
 * @param {unknown} [props.focusKey] - change it (e.g. submit count) to re-focus
 * @param {string} [props.className]
 */
export function ErrorSummary({ errors, labels, title, focusKey, className }) {
  const ref = useRef(null);
  const titleId = `es${useId().replace(/[^\w-]/g, "")}`;
  const list = toList(errors, labels);
  const hasErrors = list.length > 0;

  useEffect(() => {
    if (hasErrors) ref.current?.focus();
  }, [hasErrors, focusKey]);

  if (!hasErrors) return null;
  const heading = title ?? `Revise ${list.length} ${list.length === 1 ? "campo" : "campos"} antes de salvar`;

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby={titleId}
      className={cn(
        "grid animate-slide-up gap-2 rounded-lg border border-danger/40 bg-danger-soft p-4 text-danger-text outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-danger/40 motion-reduce:animate-none",
        className,
      )}
    >
      <p id={titleId} className="flex items-center gap-2 text-sm font-bold">
        <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
        {heading}
      </p>
      <ul className="grid gap-1 pl-6 text-sm">
        {list.map((item) => (
          <li key={item.id} className="list-disc">
            <a
              href={`#${item.id}`}
              onClick={(event) => {
                event.preventDefault();
                focusField(item.id);
              }}
              className={cn("rounded-sm font-semibold text-danger-text underline underline-offset-2 hover:no-underline", FOCUS_RING)}
            >
              {item.label ? `${item.label}: ` : ""}{item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

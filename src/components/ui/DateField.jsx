import { cn } from "../../lib/cn";
import { nowDateTimeInputValue } from "../../utils/dateTime";
import { DateInput } from "../DateInput";
import { Button } from "./Button";
import { FieldShell } from "./FormField";

const pad = (value) => String(value).padStart(2, "0");
const todayInputValue = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/**
 * Date (and optional time) field with the Brazilian dd/mm/aaaa mask and calendar
 * popup from `DateInput`. Values are local strings: "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm".
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.withTime] - adds the time input
 * @param {boolean} [props.showNow] - adds an "Agora" button (sets now; today when !withTime)
 * @param {string} [props.nowLabel="Agora"]
 * @param {React.ReactNode} [props.hint] / [props.error] / [props.tooltip]
 * @param {boolean} [props.required] / [props.disabled]
 * @param {string} [props.id] / [props.name]
 * @param {string} [props.className]
 */
export function DateField({
  label,
  value,
  onChange,
  withTime = false,
  showNow = false,
  nowLabel = "Agora",
  hint,
  error,
  required,
  tooltip,
  disabled,
  id,
  name,
  className,
}) {
  return (
    <FieldShell label={label} id={id} hint={hint} error={error} required={required} tooltip={tooltip} className={className}>
      {({ labelId: _labelId, ...control }) => (
        <div className={cn("grid items-center gap-2", showNow && "grid-cols-[minmax(0,1fr)_auto]")}>
          <DateInput
            {...control}
            name={name}
            disabled={disabled}
            value={value || ""}
            withTime={withTime}
            onChange={(next) => onChange?.(next)}
          />
          {showNow ? (
            <Button
              variant="secondary"
              disabled={disabled}
              className="self-start text-tint"
              onClick={() => onChange?.(withTime ? nowDateTimeInputValue() : todayInputValue())}
            >
              {nowLabel}
            </Button>
          ) : null}
        </div>
      )}
    </FieldShell>
  );
}

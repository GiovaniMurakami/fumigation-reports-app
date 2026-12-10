import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/cn";
import { FOCUS_RING, INPUT_CLASS, POPOVER_SURFACE_CLASS } from "../styles/uiClasses";
import { Tooltip } from "./ui/Tooltip";

const CALENDAR_NAV_CLASS = `grid size-[34px] place-items-center rounded-sm text-tint transition-colors duration-150 hover:bg-fill ${FOCUS_RING}`;

const pad = (value) => String(value).padStart(2, "0");

const splitDateTimeValue = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return { date: "", time: "" };

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return { date: raw, time: "" };
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)) {
    return { date: raw.slice(0, 10), time: raw.slice(11, 16) };
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return { date: "", time: "" };

  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
  };
};

const isoToBrazilianDate = (value) => {
  const { date } = splitDateTimeValue(value);
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  return `${match[3]}/${match[2]}/${match[1]}`;
};

const maskBrazilianDate = (value) => {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

const brazilianDateToIso = (value) => {
  const match = String(value || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "";
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const isValid =
    date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day);
  return isValid ? `${year}-${month}-${day}` : "";
};

const isoToDate = (value) => {
  const { date } = splitDateTimeValue(value);
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const dateToIso = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const currentTimeValue = () => {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

const combineDateTime = (date, time, withTime) => {
  if (!date) return "";
  if (!withTime) return date;
  return `${date}T${time || "00:00"}`;
};

const monthLabel = (date) =>
  new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(date);

const calendarDays = (monthDate) => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7;
  return [
    ...Array.from({ length: leadingEmptyDays }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(year, month, index + 1)),
  ];
};

export function DateInput({
  value,
  onChange,
  onBlur,
  placeholder = "dd/mm/aaaa",
  withTime = false,
  ...props
}) {
  const parts = splitDateTimeValue(value);
  const [displayValue, setDisplayValue] = useState(isoToBrazilianDate(value));
  const [timeValue, setTimeValue] = useState(parts.time || "");
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => isoToDate(value) || new Date());
  const [synced, setSynced] = useState({ value, focused, open, withTime });

  if (
    synced.value !== value ||
    synced.focused !== focused ||
    synced.open !== open ||
    synced.withTime !== withTime
  ) {
    const valueChanged = synced.value !== value;
    setSynced({ value, focused, open, withTime });
    if ((valueChanged || synced.focused !== focused) && !focused) {
      setDisplayValue(isoToBrazilianDate(value));
    }
    if ((valueChanged || synced.withTime !== withTime) && withTime) {
      setTimeValue(splitDateTimeValue(value).time || "");
    }
    if (valueChanged || synced.open !== open) {
      const selectedDate = isoToDate(value);
      if (selectedDate && !open) setVisibleMonth(selectedDate);
    }
  }

  const emitChange = (nextDate, nextTime = timeValue) => {
    onChange(combineDateTime(nextDate, nextTime, withTime));
  };

  const handleChange = (event) => {
    const nextDisplayValue = maskBrazilianDate(event.target.value);
    setDisplayValue(nextDisplayValue);

    if (!nextDisplayValue) {
      onChange("");
      return;
    }

    const nextValue = brazilianDateToIso(nextDisplayValue);
    if (nextValue) {
      const nextTime = withTime ? timeValue || currentTimeValue() : "";
      if (withTime && !timeValue) setTimeValue(nextTime);
      emitChange(nextValue, nextTime);
      setVisibleMonth(isoToDate(nextValue));
    }
  };

  const handleTimeChange = (event) => {
    const nextTime = event.target.value;
    setTimeValue(nextTime);
    if (!parts.date) return;
    emitChange(parts.date, nextTime);
  };

  const selectDate = (date) => {
    const nextValue = dateToIso(date);
    setDisplayValue(isoToBrazilianDate(nextValue));
    setVisibleMonth(date);
    setOpen(false);
    const nextTime = withTime ? timeValue || currentTimeValue() : "";
    if (withTime && !timeValue) setTimeValue(nextTime);
    emitChange(nextValue, nextTime);
  };

  const moveMonth = (amount) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  const selectedValue = parts.date;
  const days = calendarDays(visibleMonth);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className={cn("grid grid-cols-1 items-center gap-2", withTime && "sm:grid-cols-[minmax(0,1.35fr)_minmax(110px,0.85fr)]")}>
        <Popover.Anchor className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center overflow-hidden rounded-sm border border-line bg-control shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus-within:border-tint focus-within:shadow-focus has-[input[aria-invalid=true]]:border-danger has-[input:disabled]:bg-control-muted has-[input:disabled]:opacity-60">
          <input
            {...props}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            pattern="\d{2}/\d{2}/\d{4}"
            placeholder={placeholder}
            value={displayValue}
            className="w-full min-w-0 bg-transparent px-3 py-2.5 text-[15px] leading-tight text-control-text outline-none placeholder:text-placeholder disabled:cursor-not-allowed"
            onFocus={() => setFocused(true)}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onChange={handleChange}
          />
          <Tooltip content={open ? "Fechar calendário" : "Abrir calendário"}>
            <Popover.Trigger
              aria-label={open ? "Fechar calendário" : "Abrir calendário"}
              disabled={props.disabled}
              className={cn(
                "grid min-w-12 place-items-center self-stretch border-l border-line bg-control-muted text-tint transition-colors duration-150 hover:bg-fill disabled:pointer-events-none",
                FOCUS_RING,
                "focus-visible:-outline-offset-3",
              )}
            >
              <CalendarDays aria-hidden="true" className="size-[18px]" />
            </Popover.Trigger>
          </Tooltip>
        </Popover.Anchor>
        {withTime && (
          <input
            className={INPUT_CLASS}
            type="time"
            value={timeValue}
            aria-label="Horário"
            disabled={props.disabled}
            onChange={handleTimeChange}
          />
        )}
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={8}
          aria-label="Calendário"
          className={cn(POPOVER_SURFACE_CLASS, "z-[80] w-[min(310px,calc(100vw-40px))] rounded-lg p-3")}
        >
          <div className="mb-2.5 grid grid-cols-[34px_minmax(0,1fr)_34px] items-center gap-2">
            <Tooltip content="Mês anterior">
              <button type="button" aria-label="Mês anterior" className={CALENDAR_NAV_CLASS} onClick={() => moveMonth(-1)}>
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
            </Tooltip>
            <b className="truncate text-center text-sm font-extrabold first-letter:uppercase">{monthLabel(visibleMonth)}</b>
            <Tooltip content="Próximo mês">
              <button type="button" aria-label="Próximo mês" className={CALENDAR_NAV_CLASS} onClick={() => moveMonth(1)}>
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </Tooltip>
          </div>
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-tertiary-label" aria-hidden="true">
            {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((date, index) => {
              if (!date) return <span key={`empty-${index}`} />;
              const selected = dateToIso(date) === selectedValue;
              return (
                <button
                  key={dateToIso(date)}
                  type="button"
                  aria-pressed={selected}
                  className={cn(
                    "aspect-square rounded-sm text-sm font-bold transition-colors duration-150",
                    selected ? "bg-tint text-on-tint" : "text-label hover:bg-fill",
                    FOCUS_RING,
                  )}
                  onClick={() => selectDate(date)}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

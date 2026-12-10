import { Plus, X } from "lucide-react";
import { lotRowFieldId } from "../../../domain/relatorio";
import { cn } from "../../../lib/cn";
import { ERROR_TEXT_CLASS, HINT_CLASS, LABEL_CLASS, REQUIRED_MARK_CLASS } from "../../../styles/uiClasses";
import { StockLotPicker } from "../../StockLotPicker";
import { Button, FormField, IconButton } from "../../ui";
import { nextKey, useStableKeys } from "./useStableKeys";
import { useAnimatedRemoval } from "./useAnimatedRemoval";

/**
 * Lot rows: Fumigação (single "lote" column, values are strings) and
 * Carregamento (lote + quantidade objects, optional stock picker).
 * @param {object} props
 * @param {object} props.field - FieldDefinition of type "lotRows"
 * @param {Array<string|{ lote: string, quantidade: string }>} props.value
 * @param {(next: any[] | ((rows: any[]) => any[])) => void} props.onChange
 * @param {Record<string, string>} [props.errors] - form errors (group id and `lotRowFieldId` cells)
 * @param {(item: object) => void} [props.onStockPick] - when set and `field.stockPicker`, shows the stock picker
 * @param {boolean} [props.disabled]
 */
export function LotRows({ field, value, onChange, errors = {}, onStockPick, disabled }) {
  const single = field.columns.length === 1;
  const emptyRow = () => (single ? "" : Object.fromEntries(field.columns.map((column) => [column.key, ""])));
  const rows = Array.isArray(value) && value.length ? value : [emptyRow()];
  const [keys, setKeys] = useStableKeys(rows.length, field.id);
  const { leaving, remove } = useAnimatedRemoval(keys, (index, key) => {
    setKeys((current) => current.filter((item) => item !== key));
    onChange((current) => {
      const next = (Array.isArray(current) ? current : []).filter((_, rowIndex) => rowIndex !== index);
      return next.length ? next : [emptyRow()];
    });
  });
  const groupError = errors[field.id];
  const errorId = groupError ? `${field.id}-error` : undefined;
  const hintId = field.hint ? `${field.id}-hint` : undefined;

  const updateCell = (index, columnKey, next) => {
    onChange((current) => {
      const list = Array.isArray(current) && current.length ? current : [emptyRow()];
      return list.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        return single ? next : { ...row, [columnKey]: next };
      });
    });
  };

  const add = () => {
    setKeys((current) => [...current, nextKey(field.id)]);
    onChange([...rows, emptyRow()]);
  };

  return (
    <div
      id={field.id}
      role="group"
      aria-labelledby={`${field.id}-label`}
      aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
      data-field={field.id}
      className="grid gap-3 rounded-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id={`${field.id}-label`} className={cn(LABEL_CLASS, "text-sm")}>
          {field.label}
          {field.required ? <span aria-hidden="true" className={REQUIRED_MARK_CLASS}>*</span> : null}
        </span>
        {field.stockPicker && onStockPick ? <StockLotPicker onPick={onStockPick} disabled={disabled} /> : null}
      </div>
      {groupError ? <p id={errorId} className={ERROR_TEXT_CLASS}>{groupError}</p> : null}
      <ol className="grid gap-3">
        {rows.map((row, index) => {
          const key = keys[index];
          return (
            <li
              key={key}
              className={cn(
                "grid items-start gap-3",
                single ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]",
                leaving.has(key) ? "pointer-events-none animate-fade-out" : "animate-slide-up",
                "motion-reduce:animate-none",
              )}
            >
              {field.columns.map((column, columnIndex) => {
                const cellId = lotRowFieldId(field.id, index, column.key);
                return (
                  <FormField
                    key={column.key}
                    id={cellId}
                    label={columnIndex === 0 ? `${column.label} ${index + 1}` : column.label}
                    placeholder={column.placeholder}
                    value={single ? row : row?.[column.key]}
                    onChange={(next) => updateCell(index, column.key, next)}
                    error={errors[cellId]}
                    disabled={disabled}
                    className={columnIndex === 0 ? "col-start-1 row-start-1" : "col-start-1 sm:col-start-auto sm:row-start-1"}
                  />
                );
              })}
              <IconButton
                label={`Remover lote ${index + 1}`}
                disabled={disabled || rows.length === 1}
                onClick={() => remove(key)}
                className={cn("col-start-2 row-start-1 mt-6 hover:text-danger", !single && "sm:col-start-3")}
              >
                <X className="size-4" />
              </IconButton>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" iconLeft={<Plus className="size-4" />} disabled={disabled} onClick={add}>
          {field.addLabel || "Adicionar lote"}
        </Button>
        {field.hint ? <p id={hintId} className={HINT_CLASS}>{field.hint}</p> : null}
      </div>
    </div>
  );
}

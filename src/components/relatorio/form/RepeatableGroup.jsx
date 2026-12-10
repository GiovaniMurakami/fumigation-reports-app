import { Copy, Plus, Trash2 } from "lucide-react";
import { repeatableItemFieldId } from "../../../domain/relatorio";
import { cn } from "../../../lib/cn";
import { HINT_CLASS, PANEL_CLASS } from "../../../styles/uiClasses";
import { Button, IconButton } from "../../ui";
import { FieldControl } from "./FieldControl";
import { nextKey, useStableKeys } from "./useStableKeys";
import { useAnimatedRemoval } from "./useAnimatedRemoval";

const WIDE_TYPES = new Set(["textarea", "multiselect"]);

/**
 * Repeatable group (ninhos, pontos de isca, armadilhas). Items are plain objects
 * keyed by the item fields' stored keys; React keys are kept separately so
 * the serialized items stay clean.
 * @param {object} props
 * @param {object} props.field - FieldDefinition of type "repeatable"
 * @param {object[]} props.value - items
 * @param {(next: object[] | ((items: object[]) => object[])) => void} props.onChange
 * @param {Record<string, string>} [props.errors] - form errors (cell ids from `repeatableItemFieldId`)
 * @param {boolean} [props.disabled]
 */
export function RepeatableGroup({ field, value, onChange, errors = {}, disabled }) {
  const items = Array.isArray(value) && value.length ? value : [{}];
  const [keys, setKeys] = useStableKeys(items.length, field.id);
  const { leaving, remove } = useAnimatedRemoval(keys, (index, key) => {
    setKeys((current) => current.filter((item) => item !== key));
    onChange((current) => {
      const next = (Array.isArray(current) ? current : []).filter((_, itemIndex) => itemIndex !== index);
      return next.length ? next : [{}];
    });
  });

  const updateItem = (index, key, next) => {
    onChange((current) => {
      const list = Array.isArray(current) && current.length ? current : [{}];
      return list.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: next } : item));
    });
  };

  const add = () => {
    setKeys((current) => [...current, nextKey(field.id)]);
    onChange([...items, {}]);
  };

  const duplicate = (index) => {
    setKeys((current) => [...current.slice(0, index + 1), nextKey(field.id), ...current.slice(index + 1)]);
    onChange([...items.slice(0, index + 1), { ...items[index] }, ...items.slice(index + 1)]);
  };

  return (
    <div className="grid gap-3" id={field.id} role="group" aria-label={field.label}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-label">{field.label}</h3>
        <span className={HINT_CLASS}>
          {items.length} {items.length === 1 ? field.itemLabel.toLowerCase() : `${field.itemLabel.toLowerCase()}s`}
        </span>
      </div>
      {field.legend?.length ? (
        <ul className={cn(PANEL_CLASS, "grid gap-0.5 py-3 text-xs text-secondary-label")}>
          {field.legend.map((line) => <li key={line}>{line}</li>)}
        </ul>
      ) : null}
      <ol className="grid gap-3">
        {items.map((item, index) => {
          const key = keys[index];
          const isLeaving = leaving.has(key);
          const label = `${field.itemLabel} ${index + 1}`;
          return (
            <li
              key={key}
              aria-label={label}
              className={cn(
                PANEL_CLASS,
                "grid gap-4 bg-surface-muted/70",
                isLeaving ? "pointer-events-none animate-fade-out" : "animate-slide-up",
                "motion-reduce:animate-none",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-label">
                  <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-tint-soft text-[11px] font-extrabold text-tint">
                    {index + 1}
                  </span>
                  {label}
                </span>
                <span className="flex items-center gap-1">
                  <IconButton size="sm" label={`Duplicar ${label.toLowerCase()}`} disabled={disabled} onClick={() => duplicate(index)}>
                    <Copy className="size-4" />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label={`Remover ${label.toLowerCase()}`}
                    disabled={disabled || items.length === 1}
                    onClick={() => remove(key)}
                    className="hover:text-danger"
                  >
                    <Trash2 className="size-4" />
                  </IconButton>
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {field.itemFields.map((itemField) => {
                  const cellId = repeatableItemFieldId(field.id, index, itemField.id);
                  return (
                    <FieldControl
                      key={itemField.id}
                      field={itemField}
                      id={cellId}
                      value={item?.[itemField.key] ?? (itemField.type === "multiselect" ? [] : "")}
                      onChange={(next) => updateItem(index, itemField.key, next)}
                      error={errors[cellId]}
                      disabled={disabled}
                      className={WIDE_TYPES.has(itemField.type) ? "sm:col-span-2" : undefined}
                    />
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      <div>
        <Button variant="secondary" size="sm" iconLeft={<Plus className="size-4" />} disabled={disabled} onClick={add}>
          {field.addLabel || "Adicionar"}
        </Button>
      </div>
    </div>
  );
}

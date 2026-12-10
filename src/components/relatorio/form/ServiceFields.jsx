import { getActivityFields } from "../../../domain/relatorio";
import { FIELD_GRID_CLASS, MUTED_TEXT_CLASS } from "../../../styles/uiClasses";
import { FieldControl } from "./FieldControl";
import { fillLotFromStock, isBlank } from "./formHelpers";
import { LotRows } from "./LotRows";
import { RepeatableGroup } from "./RepeatableGroup";

const WIDE_TYPES = new Set(["textarea", "multiselect", "repeatable", "lotRows"]);

/**
 * Activity ("Dados do serviço") fields for a control type, rendered from
 * `getActivityFields(tipo)`.
 * @param {object} props
 * @param {string} props.tipo
 * @param {Record<string, any>} props.values
 * @param {Record<string, string>} props.errors
 * @param {Record<string, string>} [props.warnings]
 * @param {(id: string, next: any) => void} props.onFieldChange - `next` may be an updater function
 * @param {(patch: Record<string, any>) => void} props.onPatch - multi-field change (stock pick)
 * @param {string[]} [props.clientes]
 * @param {boolean} [props.allowCustom]
 * @param {boolean} [props.disabled]
 */
export function ServiceFields({ tipo, values, errors, warnings = {}, onFieldChange, onPatch, clientes = [], allowCustom, disabled }) {
  const fields = getActivityFields(tipo);
  if (!fields.length) {
    return <p className={MUTED_TEXT_CLASS}>Este controle não possui campos complementares.</p>;
  }

  const pickFromStock = (item) => {
    onPatch({
      lotesQuantidades: fillLotFromStock(values.lotesQuantidades, item),
      ...(isBlank(values.produto) && item.produto ? { produto: item.produto } : {}),
    });
  };

  return (
    <div className={FIELD_GRID_CLASS}>
      {fields.map((field) => {
        const wide = WIDE_TYPES.has(field.type) ? "sm:col-span-2" : undefined;
        if (field.type === "lotRows") {
          return (
            <div key={field.id} className={wide}>
              <LotRows
                field={field}
                value={values[field.id]}
                onChange={(next) => onFieldChange(field.id, next)}
                errors={errors}
                onStockPick={field.stockPicker ? pickFromStock : undefined}
                disabled={disabled}
              />
            </div>
          );
        }
        if (field.type === "repeatable") {
          return (
            <div key={field.id} className={wide}>
              <RepeatableGroup
                field={field}
                value={values[field.id]}
                onChange={(next) => onFieldChange(field.id, next)}
                errors={errors}
                disabled={disabled}
              />
            </div>
          );
        }
        return (
          <FieldControl
            key={field.id}
            field={field}
            value={values[field.id]}
            onChange={(next) => onFieldChange(field.id, next)}
            error={errors[field.id]}
            warning={warnings[field.id]}
            options={field.optionsSource === "clientes" ? clientes : undefined}
            allowCustom={allowCustom}
            disabled={disabled}
            className={wide}
          />
        );
      })}
    </div>
  );
}

import { ComboboxField, DateField, FormField, SelectField } from "../../ui";
import { ProductPicker } from "./ProductPicker";

const PRODUCT_LABEL = /^produtos?(\s+utilizados?)?$/i;
const upper = (raw) => raw.toUpperCase();

/**
 * Renders one field definition (domain `FieldDefinition`) with the matching UI kit control.
 * Handles every scalar type; `repeatable`/`lotRows` are rendered by their own components.
 * @param {object} props
 * @param {object} props.field - FieldDefinition
 * @param {string} [props.id] - DOM id (defaults to field.id; repeatable cells pass their own)
 * @param {any} props.value
 * @param {(value: any) => void} props.onChange
 * @param {string} [props.error]
 * @param {string} [props.warning] - non-blocking message shown in place of the hint
 * @param {string[]} [props.options] - dynamic options (optionsSource fields)
 * @param {boolean} [props.allowCustom] - dynamic-option fields accept free text
 * @param {boolean} [props.disabled]
 * @param {string} [props.className]
 */
export function FieldControl({ field, id = field.id, value, onChange, error, warning, options, allowCustom, disabled, className }) {
  const common = {
    id,
    label: field.label,
    hint: warning ? `Atenção: ${warning}` : field.hint,
    error,
    required: field.required,
    tooltip: field.tooltip,
    disabled,
    className,
  };

  switch (field.type) {
    case "multiselect":
      return <ProductPicker {...common} options={field.options || options || []} value={value} onChange={onChange} />;
    case "select": {
      if (field.optionsSource) {
        return (
          <ComboboxField
            {...common}
            options={options || []}
            value={value || ""}
            onChange={onChange}
            allowCustom={allowCustom}
          />
        );
      }
      if (PRODUCT_LABEL.test(field.label.trim())) {
        return <ProductPicker {...common} multiple={false} options={field.options || []} value={value || ""} onChange={onChange} />;
      }
      return <SelectField {...common} options={field.options || []} value={value || ""} onChange={(next) => onChange(next)} />;
    }
    case "date":
    case "datetime":
      return (
        <DateField
          {...common}
          value={value || ""}
          onChange={onChange}
          withTime={field.type === "datetime"}
          showNow={Boolean(field.withNow)}
        />
      );
    case "time":
      return <FormField {...common} type="time" value={value || ""} onChange={(next) => onChange(next)} />;
    case "textarea":
      return (
        <FormField
          {...common}
          as="textarea"
          rows={field.rows || 3}
          placeholder={field.placeholder}
          value={value || ""}
          onChange={(next) => onChange(next)}
        />
      );
    case "number":
      return (
        <FormField
          {...common}
          inputMode={field.inputMode || "decimal"}
          placeholder={field.placeholder}
          value={value || ""}
          onChange={(next) => onChange(next)}
        />
      );
    case "plate":
      return (
        <FormField
          {...common}
          mask={upper}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={8}
          placeholder={field.placeholder}
          inputClassName="font-mono tracking-wider uppercase"
          value={value || ""}
          onChange={(next) => onChange(next)}
        />
      );
    default:
      return (
        <FormField
          {...common}
          inputMode={field.inputMode}
          placeholder={field.placeholder}
          value={value || ""}
          onChange={(next) => onChange(next)}
        />
      );
  }
}

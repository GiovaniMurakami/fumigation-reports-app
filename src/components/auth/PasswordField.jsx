import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/cn";
import { INPUT_CLASS } from "../../styles/uiClasses";
import { FormField, IconButton } from "../ui";

/**
 * Password input with a show/hide toggle. Same props as `FormField`
 * (label, value, onChange(value), error, hint, required, autoComplete, …).
 */
export function PasswordField({ value, onChange, inputClassName, ...props }) {
  const [visible, setVisible] = useState(false);
  const { label: _label, hint: _hint, error: _error, required: _required, tooltip: _tooltip, className: _className, id: _id, ...inputProps } = props;
  return (
    <FormField {...props}>
      {(control) => (
        <div className="relative">
          <input
            {...inputProps}
            {...control}
            type={visible ? "text" : "password"}
            value={value ?? ""}
            onChange={(event) => onChange?.(event.target.value, event)}
            className={cn(INPUT_CLASS, "pr-12", inputClassName)}
          />
          <IconButton
            label={visible ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={visible}
            size="sm"
            onClick={() => setVisible((current) => !current)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </IconButton>
        </div>
      )}
    </FormField>
  );
}

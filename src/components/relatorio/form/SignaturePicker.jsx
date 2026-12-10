import { cn } from "../../../lib/cn";
import { HINT_CLASS, LABEL_CLASS } from "../../../styles/uiClasses";
import { Checkbox, Skeleton } from "../../ui";

/**
 * Checkbox cards for the signatures printed on the PDF.
 * Selected ids that no longer exist in the registry stay listed so they can be unchecked.
 * @param {object} props
 * @param {Array<{ id: string, nome: string, cargo?: string }>} props.assinaturas
 * @param {string[]} props.value - selected ids
 * @param {(ids: string[]) => void} props.onChange
 * @param {boolean} [props.loading]
 * @param {boolean} [props.disabled]
 * @param {string} [props.hint]
 */
export function SignaturePicker({ assinaturas = [], value = [], onChange, loading, disabled, hint = "Selecione quem deve aparecer no documento." }) {
  const selected = Array.isArray(value) ? value : [];
  const selectedKeys = new Set(selected.map(String));
  const known = new Set(assinaturas.map((item) => String(item.id)));
  const missing = selected.filter((id) => !known.has(String(id))).map((id) => ({ id, nome: "Assinatura não encontrada", cargo: `ID ${id}` }));
  const list = [...assinaturas, ...missing];

  if (loading) {
    return (
      <div className="grid gap-2" aria-busy="true">
        <Skeleton className="h-4 w-40" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
    );
  }
  if (!list.length) return null;

  const toggle = (id, checked) => {
    onChange(checked ? [...selected, id] : selected.filter((item) => String(item) !== String(id)));
  };

  return (
    <fieldset id="assinaturaIds" data-field="assinaturaIds" className="grid min-w-0 gap-2 rounded-sm">
      <legend className={cn(LABEL_CLASS, "mb-1.5 text-sm")}>Assinaturas no PDF</legend>
      <p className={HINT_CLASS}>{hint}</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {list.map((assinatura) => {
          const id = String(assinatura.id);
          const checked = selectedKeys.has(id);
          return (
            <div
              key={id}
              className={cn(
                "rounded-md border px-3 py-2.5 transition-[background-color,border-color] duration-150",
                checked ? "border-tint bg-tint-soft" : "border-line bg-control hover:border-line-strong",
              )}
            >
              <Checkbox
                id={`assinatura-${id}`}
                checked={checked}
                disabled={disabled}
                onCheckedChange={(next) => toggle(assinatura.id, next)}
                label={assinatura.nome}
                description={assinatura.cargo || "Assinante"}
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

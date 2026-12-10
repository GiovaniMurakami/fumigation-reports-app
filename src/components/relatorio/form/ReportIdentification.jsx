import { Lock } from "lucide-react";
import { getIdentificacaoFields, TIPOS_CONTROLE } from "../../../domain/relatorio";
import { FIELD_GRID_CLASS } from "../../../styles/uiClasses";
import { ComboboxField, DateField, FieldShell, FormField, Pills } from "../../ui";
import { DETAIL_FIELD_IDS } from "./formHelpers";

const TIPO_OPTIONS = TIPOS_CONTROLE.map((tipo) => ({ value: tipo, label: tipo }));

/**
 * Identification fields.
 * - `part="base"`: empresa (locked when the user has a single company) and controle
 *   (pills in create mode, read-only in edit mode).
 * - `part="details"`: unidade, área, técnico and data, hiding what the control type hides.
 * @param {object} props
 * @param {"base"|"details"} props.part
 * @param {"create"|"edit"} props.mode
 * @param {Record<string, any>} props.values
 * @param {Record<string, string>} props.errors
 * @param {Array<{ nome: string, unidades?: string[], areasSetores?: string[] }>} props.empresas
 * @param {string} [props.lockedEmpresa]
 * @param {string[]} [props.tecnicos] - funcionário names
 * @param {boolean} [props.loading] - master data still loading
 * @param {(empresa: string) => void} [props.onEmpresaChange]
 * @param {(tipo: string) => void} [props.onTipoChange]
 * @param {(id: string, value: any) => void} [props.onFieldChange]
 * @param {boolean} [props.disabled]
 */
export function ReportIdentification({
  part,
  mode,
  values,
  errors,
  empresas = [],
  lockedEmpresa,
  tecnicos = [],
  loading,
  onEmpresaChange,
  onTipoChange,
  onFieldChange,
  disabled,
}) {
  const allowCustom = mode === "edit";

  if (part === "base") {
    return (
      <div className="grid gap-5">
        {lockedEmpresa ? (
          <FormField
            id="empresa"
            label="Empresa"
            value={lockedEmpresa}
            readOnly
            hint="Sua conta está vinculada a esta empresa."
            labelAside={<Lock aria-hidden="true" className="size-3.5 text-tertiary-label" />}
            inputClassName="bg-control-muted"
          />
        ) : (
          <ComboboxField
            id="empresa"
            label="Empresa"
            required
            options={empresas.map((empresa) => empresa.nome)}
            value={values.empresa}
            onChange={onEmpresaChange}
            allowCustom={allowCustom}
            clearable={false}
            placeholder={loading ? "Carregando empresas…" : "Pesquisar ou selecionar"}
            emptyText={loading ? "Carregando…" : "Nenhuma empresa encontrada"}
            error={errors.empresa}
            disabled={disabled}
          />
        )}
        {mode === "edit" ? (
          <FormField
            id="tipoControle"
            label="Controle"
            value={values.tipoControle}
            readOnly
            hint="O controle não pode ser alterado depois de criado."
            labelAside={<Lock aria-hidden="true" className="size-3.5 text-tertiary-label" />}
            inputClassName="bg-control-muted"
          />
        ) : (
          <FieldShell id="tipoControle" label="Controle" labelAs="none" required error={errors.tipoControle} hint={values.tipoControle ? undefined : "Escolha o controle para ver os campos do serviço."}>
            {({ labelId, id, ...control }) => (
              <div id={id} aria-describedby={control["aria-describedby"]}>
                <Pills
                  aria-labelledby={labelId}
                  size="sm"
                  options={TIPO_OPTIONS.map((option) => ({ ...option, disabled }))}
                  value={values.tipoControle}
                  onChange={onTipoChange}
                />
              </div>
            )}
          </FieldShell>
        )}
      </div>
    );
  }

  const empresa = empresas.find((item) => item.nome === values.empresa);
  const fields = getIdentificacaoFields(values.tipoControle).filter((field) => DETAIL_FIELD_IDS.includes(field.id));
  const noEmpresaHint = values.empresa ? undefined : "Selecione a empresa primeiro.";
  const optionsFor = {
    unidadeCliente: empresa?.unidades || [],
    areaSetor: empresa?.areasSetores || [],
    realizadoPor: tecnicos,
  };
  const emptyTextFor = {
    unidadeCliente: values.empresa ? "Nenhuma unidade cadastrada para esta empresa" : "Selecione a empresa primeiro",
    areaSetor: values.empresa ? "Nenhuma área cadastrada para esta empresa" : "Selecione a empresa primeiro",
    realizadoPor: loading ? "Carregando…" : "Nenhum técnico cadastrado",
  };

  return (
    <div className={FIELD_GRID_CLASS}>
      {fields.map((field) => {
        if (field.id === "dataTratamento") {
          return (
            <DateField
              key={field.id}
              id={field.id}
              label={field.label}
              value={values.dataTratamento}
              onChange={(next) => onFieldChange(field.id, next)}
              withTime
              showNow={field.withNow}
              hint={field.hint}
              error={errors[field.id]}
              disabled={disabled}
            />
          );
        }
        return (
          <ComboboxField
            key={field.id}
            id={field.id}
            label={field.label}
            options={optionsFor[field.id]}
            value={values[field.id] || ""}
            onChange={(next) => onFieldChange(field.id, next)}
            allowCustom={allowCustom}
            emptyText={emptyTextFor[field.id]}
            hint={field.id === "realizadoPor" ? field.hint : (field.hint || noEmpresaHint)}
            tooltip={field.tooltip}
            error={errors[field.id]}
            disabled={disabled}
          />
        );
      })}
    </div>
  );
}

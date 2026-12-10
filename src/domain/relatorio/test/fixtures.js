import { createInitialValues } from "../formState";
import { getActivityFields } from "../fieldDefinitions";

function sampleFor(field, index) {
  switch (field.type) {
    case "select":
      return field.options?.[0] ?? `Opção ${index}`;
    case "multiselect":
      return field.options?.length ? field.options.slice(0, 2) : [`Opção ${index}`];
    case "number":
      return String(10 + index);
    case "datetime":
      return `2026-03-${String(10 + (index % 10)).padStart(2, "0")}T08:30`;
    case "time":
      return "08:30";
    case "plate":
      return "abc1d23";
    default:
      return `Texto ${index}`;
  }
}

/**
 * Fully filled values for a control type: every field filled, repeatables with a
 * filled item plus an empty one, lots with whitespace and blank rows.
 */
export function filledValues(tipo) {
  const values = createInitialValues({ empresa: "Agro Sul", tipoControle: tipo });
  values.unidadeCliente = "Unidade Norte";
  values.areaSetor = "Armazém 2";
  values.realizadoPor = "Ana Lima";
  values.dataTratamento = "2026-03-12T14:05";
  values.assinaturaIds = ["sig-1", "sig-2"];
  getActivityFields(tipo).forEach((field, index) => {
    if (field.id === "lotes") values.lotes = [" LT-01 ", "", "LT-02"];
    else if (field.id === "lotesQuantidades") values.lotesQuantidades = [{ lote: " LT-9 ", quantidade: " 24.000 kg " }, { lote: "", quantidade: "" }];
    else if (field.id === "dataInicio") values.dataInicio = "2026-03-10T07:00";
    else if (field.id === "dataFim") values.dataFim = "2026-03-13T07:00";
    else if (field.type === "repeatable") {
      const filled = Object.fromEntries(field.itemFields.map((item, itemIndex) => [item.key, sampleFor(item, itemIndex)]));
      values[field.id] = [filled, {}, { [field.itemFields[0].key]: "" }];
    } else values[field.id] = sampleFor(field, index);
  });
  return values;
}

/** Only the required minimum for a control type. */
export function minimalValues(tipo) {
  const values = createInitialValues({ empresa: "Agro Sul", tipoControle: tipo });
  if (Array.isArray(values.lotesQuantidades)) values.lotesQuantidades = [{ lote: "LT-1", quantidade: "10" }];
  return values;
}

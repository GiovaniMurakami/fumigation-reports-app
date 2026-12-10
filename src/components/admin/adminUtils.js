import { formCatalog } from "../../formTemplates";

/** Control types offered for e-mail notifications and user restrictions (legacy list). */
export const TIPOS_CONTROLE_OPCOES = formCatalog.controlOptions || [];

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const cleanItems = (items) => [...new Set((items || []).map((item) => String(item).trim()).filter(Boolean))];
export const cleanEmails = (items) => [...new Set((items || []).map((item) => String(item).trim().toLowerCase()).filter(Boolean))];

/** Drops control types without recipients and normalizes the addresses. */
export function cleanNotificacoes(notificacoesEmail) {
  const limpas = {};
  for (const [tipo, emails] of Object.entries(notificacoesEmail || {})) {
    const limpos = cleanEmails(emails);
    if (limpos.length) limpas[tipo] = limpos;
  }
  return limpas;
}

/** Editable draft of a company (`null` -> new company). */
export const empresaToDraft = (empresa) => ({
  nome: empresa?.nome || "",
  unidades: empresa?.unidades || [],
  areasSetores: empresa?.areasSetores || [],
  notificacoesEmail: empresa?.notificacoesEmail || {},
});

/** Body for POST /empresas and PUT /empresas/:id (same shape as the legacy page). */
export const empresaPayload = (draft) => ({
  nome: draft.nome.trim(),
  unidades: cleanItems(draft.unidades),
  areasSetores: cleanItems(draft.areasSetores),
  notificacoesEmail: cleanNotificacoes(draft.notificacoesEmail),
});

/** Order-insensitive comparison of the payloads two drafts would produce. */
export function sameEmpresaDraft(a, b) {
  const left = empresaPayload(a);
  const right = empresaPayload(b);
  const sorted = (list) => [...list].sort();
  const tipos = new Set([...Object.keys(left.notificacoesEmail), ...Object.keys(right.notificacoesEmail)]);
  return left.nome === right.nome
    && JSON.stringify(sorted(left.unidades)) === JSON.stringify(sorted(right.unidades))
    && JSON.stringify(sorted(left.areasSetores)) === JSON.stringify(sorted(right.areasSetores))
    && [...tipos].every((tipo) => JSON.stringify(sorted(left.notificacoesEmail[tipo] || [])) === JSON.stringify(sorted(right.notificacoesEmail[tipo] || [])));
}

/** Signature file name without extension (fallback "Assinatura"), like the legacy page. */
export const nomeArquivo = (file) => {
  const nome = (file?.name || "Assinatura").replace(/\.[^.]+$/, "").trim().slice(0, 120);
  return nome.length >= 2 ? nome : "Assinatura";
};

export const sameList = (a = [], b = []) => {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((item, index) => item === right[index]);
};

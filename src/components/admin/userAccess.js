import { sameList } from "./adminUtils";

/** Roles that may see every company when no company is selected. */
export const ROLES_TODAS_EMPRESAS = new Set(["admin", "funcionario"]);
export const ROLE_ORDER = ["leitor", "funcionario", "admin"];

export const ROLE_LABEL = {
  admin: "Admin",
  funcionario: "Leitura e escrita",
  leitor: "Somente leitura",
};

export const ROLE_HINT = {
  leitor: "Só consulta relatórios das empresas escolhidas.",
  funcionario: "Consulta e cria relatórios.",
  admin: "Acesso total, inclusive cadastros.",
};

export const ROLE_TOOLTIP = {
  leitor: "Somente leitura: vê relatórios apenas das empresas (e tipos) marcados. Não cria, edita nem compartilha. Exige ao menos uma empresa.",
  funcionario: "Leitura e escrita: vê e cria relatórios e gera links públicos. Não edita/exclui relatórios nem acessa empresas, cadastros e usuários.",
  admin: "Admin: acesso total — edita e exclui relatórios, registra aeração e gerencia empresas, cadastros gerais e usuários.",
};

export const PERMISSOES_TOOLTIP =
  "Permissões definem o que o usuário pode fazer (perfil), de quais empresas vê relatórios e quais tipos de relatório aparecem para ele.";

export const MESSAGES = {
  leitorEmpresa: "Escolha ao menos uma empresa para quem tem somente leitura.",
  empresasVazias: "Marque ao menos uma empresa ou ative “Todas as empresas”.",
  tiposVazios: "Marque ao menos um tipo ou ative “Todos os relatórios”.",
  self: "Você não pode excluir o próprio usuário.",
};

export const empresasUsuario = (user) => {
  const empresas = Array.isArray(user?.empresas) ? user.empresas : [];
  return [...new Set([...empresas, user?.empresa].map((item) => item?.trim()).filter(Boolean))];
};

export const tiposUsuario = (user) => {
  const tipos = Array.isArray(user?.tiposControle) ? user.tiposControle : [];
  return [...new Set(tipos.map((item) => item?.trim()).filter(Boolean))];
};

export const resumoEmpresas = (role, empresas) => {
  if (ROLES_TODAS_EMPRESAS.has(role) && !empresas.length) return "Todas as empresas";
  if (!empresas.length) return "Nenhuma empresa";
  if (empresas.length <= 2) return empresas.join(", ");
  return `${empresas.length} empresas`;
};

export const resumoTipos = (tipos) => {
  if (!tipos.length) return "Todos os relatórios";
  if (tipos.length <= 2) return tipos.join(", ");
  return `${tipos.length} tipos de relatório`;
};

/**
 * Editor draft. `todasEmpresas`/`todosTipos` mirror the "todas" switches so that
 * turning a switch off never auto-selects anything: the list starts with the
 * user's saved choice (possibly empty) and validation asks for a selection.
 */
export const draftFromUser = (user) => {
  const role = user?.role || "leitor";
  const empresas = empresasUsuario(user);
  const tiposControle = tiposUsuario(user);
  return {
    role,
    empresas,
    tiposControle,
    todasEmpresas: ROLES_TODAS_EMPRESAS.has(role) && !empresas.length,
    todosTipos: !tiposControle.length,
  };
};

/** Body for PATCH /usuarios/:id/validar — same keys as the legacy page. */
export const accessPayload = (draft) => ({
  empresas: ROLES_TODAS_EMPRESAS.has(draft.role) && draft.todasEmpresas ? [] : draft.empresas,
  tiposControle: draft.todosTipos ? [] : draft.tiposControle,
  role: draft.role,
});

export function validateAccess(draft) {
  const errors = {};
  if (!ROLES_TODAS_EMPRESAS.has(draft.role) && !draft.empresas.length) errors.empresas = MESSAGES.leitorEmpresa;
  else if (ROLES_TODAS_EMPRESAS.has(draft.role) && !draft.todasEmpresas && !draft.empresas.length) errors.empresas = MESSAGES.empresasVazias;
  if (!draft.todosTipos && !draft.tiposControle.length) errors.tiposControle = MESSAGES.tiposVazios;
  return errors;
}

export function sameAccess(a, b) {
  const left = accessPayload(a);
  const right = accessPayload(b);
  return left.role === right.role && sameList(left.empresas, right.empresas) && sameList(left.tiposControle, right.tiposControle);
}

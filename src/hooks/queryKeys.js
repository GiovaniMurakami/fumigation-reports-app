/**
 * TanStack Query key factory. Every key starts with its domain so a whole
 * domain can be invalidated with `queryKeys.<domain>.all`.
 */
export const queryKeys = {
  relatorios: {
    all: ["relatorios"],
    lists: () => ["relatorios", "list"],
    list: (filtros = {}) => ["relatorios", "list", filtros],
    ultimos: (filtros = {}) => ["relatorios", "ultimos", filtros],
    pastas: (filtros = {}) => ["relatorios", "pastas", filtros],
    semanais: (filtros = {}) => ["relatorios", "semanais", filtros],
    diarios: (filtros = {}) => ["relatorios", "diarios", filtros],
    details: () => ["relatorios", "detail"],
    detail: (id) => ["relatorios", "detail", String(id)],
  },
  publico: {
    all: ["publico"],
    relatorio: (token) => ["publico", "relatorio", token],
    pacote: (token) => ["publico", "pacote", token],
  },
  empresas: { all: ["empresas"] },
  clientes: { all: ["clientes"] },
  funcionarios: { all: ["funcionarios"] },
  cadastrosGlobais: { all: ["cadastros-globais"] },
  usuarios: { all: ["usuarios"] },
  estoque: {
    all: ["estoque"],
    disponivel: (filtros = {}) => ["estoque", "disponivel", filtros],
  },
};

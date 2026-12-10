import { queryString, request } from "./httpClient";

/** GET /estoque/disponivel -> `{ itens: [{ lote, quantidade, unidade, ... }] }` */
export const listarEstoqueDisponivel = ({ lote = "" } = {}) =>
  request(`/estoque/disponivel${queryString({ lote })}`);

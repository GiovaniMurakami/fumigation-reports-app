import * as authApi from "./services/authApi";
import * as cadastrosApi from "./services/cadastrosApi";
import * as empresasApi from "./services/empresasApi";
import * as estoqueApi from "./services/estoqueApi";
import * as pacotesApi from "./services/pacotesApi";
import * as relatoriosApi from "./services/relatoriosApi";
import * as uploadApi from "./services/uploadApi";
import * as usuariosApi from "./services/usuariosApi";

export { ApiError, apiBaseUrl, authStore, ensureFreshAuth } from "./services/httpClient";

/** Legacy facade; new code should import from `src/services/*Api.js` or use the hooks in `src/hooks`. */
export const api = {
  ...authApi,
  ...usuariosApi,
  ...empresasApi,
  ...cadastrosApi,
  ...relatoriosApi,
  ...pacotesApi,
  ...estoqueApi,
  ...uploadApi,
};

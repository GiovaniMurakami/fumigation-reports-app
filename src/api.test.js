import { describe, expect, it } from "vitest";
import { api, authStore } from "./api";

const LEGACY_METHODS = [
  "atualizar", "atualizarEmpresa", "buscar", "cadastro", "compartilhar", "compartilharPacoteSemanal", "criar",
  "criarEmpresa", "esqueciSenha", "excluir", "excluirUsuario", "listar", "listarClientes", "listarDiarios",
  "listarEmpresas", "listarEstoqueDisponivel", "listarFuncionarios", "listarPastas", "listarSemanais",
  "listarUsuarios", "login", "logout", "obterCadastrosGlobais", "publico", "publicoPacote", "redefinirSenha",
  "revogarCompartilhamento", "revogarPacoteSemanal", "salvarCadastrosGlobais", "salvarClientes",
  "salvarFuncionarios", "upload", "validarUsuario",
];

describe("api facade", () => {
  it.each(LEGACY_METHODS)("keeps api.%s", (name) => {
    expect(typeof api[name]).toBe("function");
  });

  it("keeps the authStore contract", () => {
    for (const name of ["get", "set", "clear", "subscribe"]) expect(typeof authStore[name]).toBe("function");
  });
});

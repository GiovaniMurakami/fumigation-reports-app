import { beforeEach, describe, expect, it, vi } from "vitest";
import { request } from "./httpClient";
import { atualizar, buscar, compartilhar, excluir, publico, revogarCompartilhamento } from "./relatoriosApi";

vi.mock("./httpClient", async (importOriginal) => ({ ...(await importOriginal()), request: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

describe("relatoriosApi path params", () => {
  it.each([
    ["buscar", () => buscar("a/../b?x"), "/relatorios/a%2F..%2Fb%3Fx"],
    ["atualizar", () => atualizar("a/b", {}), "/relatorios/a%2Fb"],
    ["excluir", () => excluir("a/b"), "/relatorios/a%2Fb"],
    ["compartilhar", () => compartilhar("a/b"), "/relatorios/a%2Fb/compartilhar"],
    ["revogarCompartilhamento", () => revogarCompartilhamento("a/b"), "/relatorios/a%2Fb/compartilhar"],
    ["publico", () => publico("t/k"), "/publico/relatorios/t%2Fk"],
  ])("%s encodes the id", (_, call, path) => {
    call();
    expect(request.mock.calls[0][0]).toBe(path);
  });
});

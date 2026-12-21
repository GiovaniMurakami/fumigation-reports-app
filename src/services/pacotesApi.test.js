import { beforeEach, describe, expect, it, vi } from "vitest";
import { request } from "./httpClient";
import { compartilharPacoteSemanal } from "./pacotesApi";

vi.mock("./httpClient", async (importOriginal) => ({ ...(await importOriginal()), request: vi.fn() }));

const bodyOf = () => JSON.parse(request.mock.calls[0][1].body);

beforeEach(() => {
  vi.clearAllMocks();
  request.mockResolvedValue({});
});

describe("compartilharPacoteSemanal", () => {
  it("sends tiposControle when the package combines several types", async () => {
    await compartilharPacoteSemanal({
      weekKey: "todos:x",
      tipoControle: "A + B",
      tiposControle: ["A", "B"],
      relatorioIds: ["r1"],
    });
    expect(request.mock.calls[0][0]).toBe("/relatorios/semanais/compartilhar");
    expect(bodyOf()).toEqual({
      weekKey: "todos:x",
      inicio: "",
      fim: "",
      tipoControle: "A + B",
      tiposControle: ["A", "B"],
      cliente: "",
      relatorioIds: ["r1"],
    });
  });

  it("keeps the previous body for a single type", async () => {
    await compartilharPacoteSemanal({ weekKey: "dia:1", tipoControle: "A", relatorioIds: ["r1"] });
    expect(bodyOf()).not.toHaveProperty("tiposControle");
  });
});

import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as relatoriosApi from "../../../services/relatoriosApi";
import * as uploadApi from "../../../services/uploadApi";
import { renderUi } from "../../../test/render";
import { AerationDialog } from "./AerationDialog";

vi.mock("../../../services/uploadApi", () => ({ upload: vi.fn() }));
vi.mock("../../../services/relatoriosApi", async (importOriginal) => ({
  ...(await importOriginal()),
  atualizar: vi.fn(),
}));

const fotoExistente = { url: "https://s3/antiga.webp", chave: "antiga", nome: "antiga.webp", contentType: "image/webp" };
const item = {
  id: "r1",
  numeroOs: "OS-77",
  tipoControle: "Fumigação",
  dados: { Dosagem: "2 g/m³" },
  fotos: [fotoExistente],
};

describe("AerationDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requires at least one photo", async () => {
    const { user } = renderUi(<AerationDialog open onOpenChange={() => {}} item={item} />);
    await user.click(screen.getByRole("button", { name: "Confirmar aeração" }));
    expect(await screen.findByText("Anexe ao menos uma foto da aeração.")).toBeInTheDocument();
    expect(uploadApi.upload).not.toHaveBeenCalled();
    expect(relatoriosApi.atualizar).not.toHaveBeenCalled();
  });

  it("uploads the photos and PATCHes dados + appended fotos", async () => {
    const novaFoto = { url: "https://s3/aeracao.webp", chave: "nova", nome: "aeracao.webp", contentType: "image/webp" };
    uploadApi.upload.mockResolvedValue(novaFoto);
    relatoriosApi.atualizar.mockImplementation(async (id, body) => ({ ...item, ...body }));
    const onOpenChange = vi.fn();
    const before = Date.now();
    const { user } = renderUi(<AerationDialog open onOpenChange={onOpenChange} item={item} />);

    const input = document.body.querySelector('input[type="file"]');
    const file = new File(["foto"], "aeracao.jpg", { type: "image/jpeg" });
    await user.upload(input, file);
    expect(await screen.findByText("1. aeracao.jpg")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirmar aeração" }));

    await waitFor(() => expect(relatoriosApi.atualizar).toHaveBeenCalledTimes(1));
    expect(uploadApi.upload).toHaveBeenCalledWith(file);
    const [id, body] = relatoriosApi.atualizar.mock.calls[0];
    expect(id).toBe("r1");
    expect(body.fotos).toEqual([fotoExistente, novaFoto]);
    expect(body.dados).toEqual({
      Dosagem: "2 g/m³",
      "Aeração": "Sim",
      "Data da aeração": expect.any(String),
    });
    const registrada = new Date(body.dados["Data da aeração"]).getTime();
    expect(Math.abs(registrada - before)).toBeLessThan(2 * 60_000);
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("re-sends only the failed photos on the next confirm", async () => {
    const ok = { url: "https://s3/a.webp", chave: "a", nome: "a.webp", contentType: "image/webp" };
    const retried = { url: "https://s3/b.webp", chave: "b", nome: "b.webp", contentType: "image/webp" };
    uploadApi.upload
      .mockResolvedValueOnce(ok)
      .mockRejectedValueOnce(new Error("rede"))
      .mockResolvedValueOnce(retried);
    relatoriosApi.atualizar.mockImplementation(async (id, body) => ({ ...item, ...body }));
    const { user } = renderUi(<AerationDialog open onOpenChange={() => {}} item={item} />);

    const fileA = new File(["a"], "a.jpg", { type: "image/jpeg" });
    const fileB = new File(["b"], "b.jpg", { type: "image/jpeg" });
    await user.upload(document.body.querySelector('input[type="file"]'), [fileA, fileB]);
    await screen.findByText("2. b.jpg");
    await user.click(screen.getByRole("button", { name: "Confirmar aeração" }));
    expect(await screen.findByText(/1 de 2 foto\(s\) não foram enviadas/)).toBeInTheDocument();
    expect(relatoriosApi.atualizar).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Confirmar aeração" }));
    await waitFor(() => expect(relatoriosApi.atualizar).toHaveBeenCalledTimes(1));
    expect(uploadApi.upload).toHaveBeenCalledTimes(3);
    expect(uploadApi.upload).toHaveBeenLastCalledWith(fileB);
    expect(relatoriosApi.atualizar.mock.calls[0][1].fotos).toEqual([fotoExistente, ok, retried]);
  });

  it("keeps the dialog open and shows the API error inside it", async () => {
    uploadApi.upload.mockResolvedValue({ url: "https://s3/x.webp", chave: "x", nome: "x.webp", contentType: "image/webp" });
    relatoriosApi.atualizar.mockRejectedValue(new Error("Relatório bloqueado."));
    const onOpenChange = vi.fn();
    const { user } = renderUi(<AerationDialog open onOpenChange={onOpenChange} item={item} />);

    await user.upload(document.body.querySelector('input[type="file"]'), new File(["x"], "x.png", { type: "image/png" }));
    await screen.findByText("1. x.png");
    await user.click(screen.getByRole("button", { name: "Confirmar aeração" }));

    expect(await screen.findByText("Relatório bloqueado.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});

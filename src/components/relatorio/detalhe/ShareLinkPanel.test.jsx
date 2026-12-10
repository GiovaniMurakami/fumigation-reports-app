import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as relatoriosApi from "../../../services/relatoriosApi";
import { renderUi } from "../../../test/render";
import { ShareLinkPanel } from "./ShareLinkPanel";

vi.mock("../../../services/relatoriosApi", async (importOriginal) => ({
  ...(await importOriginal()),
  compartilhar: vi.fn(),
  revogarCompartilhamento: vi.fn(),
}));

const base = { id: "r1", numeroOs: "OS-1", tipoControle: "Fumigação", dataTratamento: "2026-03-10T12:00:00.000Z" };

describe("ShareLinkPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("copies the existing public link", async () => {
    const url = "https://app.biosafe/compartilhado/abc";
    const { user } = renderUi(<ShareLinkPanel item={{ ...base, compartilhamentoAtivo: true, linkCompartilhamento: url }} />);

    expect(screen.getByRole("textbox", { name: "Link" })).toHaveValue(url);
    await user.click(screen.getByRole("button", { name: "Copiar link" }));

    expect(await screen.findByText("Copiado")).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe(url);
    expect(relatoriosApi.compartilhar).not.toHaveBeenCalled();
  });

  it("creates the link and copies it when none exists", async () => {
    relatoriosApi.compartilhar.mockResolvedValue({ url: "https://app.biosafe/compartilhado/novo" });
    const { user } = renderUi(<ShareLinkPanel item={base} />);

    expect(screen.queryByRole("button", { name: "Revogar link" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copiar link" }));

    await waitFor(() => expect(relatoriosApi.compartilhar).toHaveBeenCalledWith("r1"));
    await waitFor(async () => expect(await navigator.clipboard.readText()).toBe("https://app.biosafe/compartilhado/novo"));
  });
});

import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderUi } from "../../test/render";
import { ChipListEditor } from "./ChipListEditor";

function Harness({ onAdd, onRemove, validate, initial = ["Café"] }) {
  const [items, setItems] = useState(initial);
  return (
    <ChipListEditor
      label="Produtos"
      items={items}
      validate={validate}
      onAdd={async (value) => {
        await onAdd?.(value);
        setItems((current) => [...current, value]);
      }}
      onRemove={async (value, index) => {
        await onRemove?.(value, index);
        setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
      }}
    />
  );
}

describe("ChipListEditor", () => {
  it("adds a trimmed value and clears the draft after success", async () => {
    const onAdd = vi.fn();
    const { user } = renderUi(<Harness onAdd={onAdd} />);
    const input = screen.getByRole("textbox", { name: "Produtos" });
    await user.type(input, "  Soja   em grão {Enter}");
    expect(onAdd).toHaveBeenCalledWith("Soja em grão");
    expect(await screen.findByText("Soja em grão")).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(screen.getByText("2 itens")).toBeInTheDocument();
  });

  it("keeps the draft and shows the error when onAdd rejects", async () => {
    const onAdd = vi.fn().mockRejectedValue(new Error("Falha ao salvar"));
    const { user } = renderUi(<Harness onAdd={onAdd} />);
    const input = screen.getByRole("textbox", { name: "Produtos" });
    await user.type(input, "Milho");
    await user.click(screen.getByRole("button", { name: /Adicionar/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Falha ao salvar");
    expect(input).toHaveValue("Milho");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain(screen.getByRole("alert").id);
  });

  it("rejects duplicates ignoring case and accents", async () => {
    const onAdd = vi.fn();
    const { user } = renderUi(<Harness onAdd={onAdd} />);
    await user.type(screen.getByRole("textbox", { name: "Produtos" }), "CAFE{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("Este item já está na lista.");
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("runs validate before adding", async () => {
    const onAdd = vi.fn();
    const validate = (value) => (value.length < 3 ? "Muito curto" : null);
    const { user } = renderUi(<Harness onAdd={onAdd} validate={validate} />);
    await user.type(screen.getByRole("textbox", { name: "Produtos" }), "ab{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("Muito curto");
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("is read-only while saving", async () => {
    let resolve;
    const onAdd = vi.fn(() => new Promise((done) => { resolve = done; }));
    const { user } = renderUi(<Harness onAdd={onAdd} />);
    const input = screen.getByRole("textbox", { name: "Produtos" });
    await user.type(input, "Trigo{Enter}");
    expect(input).toHaveAttribute("readonly");
    resolve();
    await waitFor(() => expect(input).not.toHaveAttribute("readonly"));
  });

  it("removes items and reports failures", async () => {
    const onRemove = vi.fn().mockRejectedValueOnce(new Error("Sem permissão")).mockResolvedValue();
    const { user } = renderUi(<Harness onRemove={onRemove} />);
    await user.click(screen.getByRole("button", { name: "Remover Café" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sem permissão");
    expect(screen.getByText("Café")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remover Café" }));
    await waitFor(() => expect(screen.queryByText("Café")).not.toBeInTheDocument());
    expect(onRemove).toHaveBeenLastCalledWith("Café", 0);
    expect(screen.getByText("Nenhum item cadastrado.")).toBeInTheDocument();
  });
});

import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderUi } from "../../../test/render";
import { EvidenceEditor } from "./EvidenceEditor";

const FOTOS = [
  { url: "https://cdn/a.webp", chave: "a", nome: "Alpha.webp" },
  { url: "https://cdn/b.webp", chave: "b", nome: "Bravo.webp" },
  { url: "https://cdn/c.webp", chave: "c", nome: "Charlie.webp" },
];

function Harness({ onExistingChange, onFilesChange, initialFiles = [] }) {
  const [existing, setExisting] = useState(FOTOS);
  const [files, setFiles] = useState(initialFiles);
  return (
    <EvidenceEditor
      existing={existing}
      onExistingChange={(next) => {
        setExisting(next);
        onExistingChange?.(next);
      }}
      files={files}
      onFilesChange={(next) => {
        setFiles(next);
        onFilesChange?.(next);
      }}
    />
  );
}

const names = (listName) =>
  within(screen.getByRole("list", { name: listName }))
    .getAllByRole("listitem")
    .map((item) => item.textContent.match(/\d+\. (\w+\.webp)/)?.[1]);

describe("EvidenceEditor", () => {
  it("reorders existing photos with the up/down buttons", async () => {
    const onExistingChange = vi.fn();
    const { user } = renderUi(<Harness onExistingChange={onExistingChange} />);
    expect(names("Fotos atuais")).toEqual(["Alpha.webp", "Bravo.webp", "Charlie.webp"]);

    expect(screen.getByRole("button", { name: "Mover foto 1 para cima" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Mover foto 1 para baixo" }));
    expect(names("Fotos atuais")).toEqual(["Bravo.webp", "Alpha.webp", "Charlie.webp"]);
    expect(onExistingChange).toHaveBeenLastCalledWith([FOTOS[1], FOTOS[0], FOTOS[2]]);

    await user.click(screen.getByRole("button", { name: "Mover foto 3 para cima" }));
    expect(names("Fotos atuais")).toEqual(["Bravo.webp", "Charlie.webp", "Alpha.webp"]);
    expect(screen.getByText(/Charlie.webp movida para a posição 2/)).toBeInTheDocument();
  });

  it("moves with arrow keys on the drag handle and removes photos", async () => {
    const { user } = renderUi(<Harness />);
    screen.getByRole("button", { name: /Arrastar foto 2/ }).focus();
    await user.keyboard("{ArrowUp}");
    expect(names("Fotos atuais")).toEqual(["Bravo.webp", "Alpha.webp", "Charlie.webp"]);

    await user.click(screen.getByRole("button", { name: "Remover foto 3" }));
    expect(names("Fotos atuais")).toEqual(["Bravo.webp", "Alpha.webp"]);
  });

  it("numbers new files after the existing photos", () => {
    const file = new File(["x"], "nova.jpg", { type: "image/jpeg" });
    renderUi(<Harness initialFiles={[file]} />);
    expect(within(screen.getByRole("list", { name: "Novas fotos" })).getByText("4. nova.jpg")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mover foto 4 para cima" })).toBeDisabled();
  });
});

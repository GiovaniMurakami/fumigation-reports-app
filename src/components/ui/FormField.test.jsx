import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderUi } from "../../test/render";
import { FormField } from "./FormField";
import { SelectField } from "./SelectField";

describe("FormField", () => {
  it("links label, hint and error to the control", () => {
    renderUi(<FormField id="dosagem" label="Dosagem" hint="Ex.: 2 g/m³" error="Informe a dosagem." required value="" onChange={() => {}} />);
    const input = screen.getByLabelText(/Dosagem/);
    expect(input).toHaveAttribute("id", "dosagem");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toHaveAttribute("aria-describedby", "dosagem-error dosagem-hint");
    expect(input).toHaveAccessibleDescription("Informe a dosagem. Ex.: 2 g/m³");
    expect(input).not.toHaveAttribute("required");
    expect(input.closest("[data-field]")).toHaveAttribute("data-field", "dosagem");
  });

  it("has no invalid state without an error", () => {
    renderUi(<FormField label="Produto" value="" onChange={() => {}} />);
    const input = screen.getByLabelText("Produto");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(input.id).toMatch(/^f[\w-]+$/);
  });

  it("applies the mask and passes the value to onChange", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<FormField label="Placa" value="" onChange={onChange} mask={(raw) => raw.toUpperCase()} />);
    await user.type(screen.getByLabelText("Placa"), "a");
    expect(onChange).toHaveBeenCalledWith("A", expect.anything());
  });

  it("wires a custom child control", () => {
    renderUi(
      <FormField id="obs" label="Observação" error="Obrigatório">
        <textarea />
      </FormField>,
    );
    expect(screen.getByLabelText("Observação")).toHaveAccessibleDescription("Obrigatório");
  });

  it("SelectField wires errors the same way", () => {
    renderUi(<SelectField id="empresa" label="Empresa" options={["A", "B"]} value="" onChange={() => {}} error="Selecione a empresa." />);
    const select = screen.getByLabelText("Empresa");
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Selecione a empresa.");
  });
});

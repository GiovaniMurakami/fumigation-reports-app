import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderUi } from "../../test/render";
import { ErrorSummary } from "./ErrorSummary";
import { FormField } from "./FormField";

function Form({ errors, focusKey }) {
  return (
    <>
      <ErrorSummary errors={errors} labels={{ empresa: "Empresa", dosagem: "Dosagem" }} focusKey={focusKey} />
      <FormField id="empresa" label="Empresa" value="" onChange={() => {}} error={errors.empresa} />
      <FormField id="dosagem" label="Dosagem" value="" onChange={() => {}} error={errors.dosagem} />
    </>
  );
}

describe("ErrorSummary", () => {
  it("renders nothing without errors", () => {
    renderUi(<Form errors={{}} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("focuses itself when errors appear and lists them with labels", () => {
    const { rerender } = renderUi(<Form errors={{}} />);
    rerender(<Form errors={{ empresa: "Selecione a empresa.", dosagem: "Informe a dosagem." }} />);
    const summary = screen.getByRole("alert", { name: "Revise 2 campos antes de salvar" });
    expect(summary).toHaveFocus();
    expect(screen.getByRole("link", { name: "Empresa: Selecione a empresa." })).toHaveAttribute("href", "#empresa");
  });

  it("re-focuses when focusKey changes", () => {
    const errors = { empresa: "Selecione a empresa." };
    const { rerender } = renderUi(<Form errors={errors} focusKey={1} />);
    screen.getByLabelText("Empresa").focus();
    rerender(<Form errors={errors} focusKey={2} />);
    expect(screen.getByRole("alert")).toHaveFocus();
  });

  it("moves focus to the field when a link is clicked", async () => {
    const { user } = renderUi(<Form errors={{ dosagem: "Informe a dosagem." }} />);
    await user.click(screen.getByRole("link", { name: /Dosagem/ }));
    expect(screen.getByLabelText("Dosagem")).toHaveFocus();
  });
});

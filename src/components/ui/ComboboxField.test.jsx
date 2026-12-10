import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderUi } from "../../test/render";
import { ComboboxField } from "./ComboboxField";

const clientes = ["Cooperativa São José", "Agro Paraná", "Armazéns Gerais Sul"];

function Harness({ onChange = () => {}, ...props }) {
  const [value, setValue] = useState("");
  return (
    <ComboboxField
      label="Cliente"
      options={clientes}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      {...props}
    />
  );
}

describe("ComboboxField", () => {
  it("filters options accent-insensitively", async () => {
    const { user } = renderUi(<Harness />);
    const input = screen.getByRole("combobox", { name: "Cliente" });
    await user.click(input);
    expect(screen.getAllByRole("option")).toHaveLength(3);
    await user.type(input, "sao jose");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Cooperativa São José"]);
  });

  it("shows the empty text when nothing matches", async () => {
    const { user } = renderUi(<Harness />);
    await user.type(screen.getByRole("combobox"), "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("Nenhum resultado")).toBeInTheDocument();
  });

  it("selects with the keyboard and tracks the active option", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<Harness onChange={onChange} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "a");
    await user.keyboard("{ArrowDown}");
    const active = document.getElementById(input.getAttribute("aria-activedescendant"));
    expect(active).toHaveTextContent("Agro Paraná");
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith("Agro Paraná");
    expect(input).toHaveValue("Agro Paraná");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("offers a custom value when allowCustom is set", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<Harness onChange={onChange} allowCustom />);
    await user.type(screen.getByRole("combobox"), "Novo Cliente");
    await user.click(screen.getByRole("option", { name: "Usar “Novo Cliente”" }));
    expect(onChange).toHaveBeenCalledWith("Novo Cliente");
  });

  it("clears the selection", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<Harness onChange={onChange} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Agro Paraná" }));
    await user.click(screen.getByRole("button", { name: "Limpar seleção" }));
    expect(onChange).toHaveBeenLastCalledWith("");
  });
});

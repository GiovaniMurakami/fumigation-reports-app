import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderUi } from "../../test/render";
import { Pills } from "./Pills";

const options = [
  { value: "todos", label: "Todos", count: 5 },
  { value: "carregamento", label: "Carregamento", count: 3 },
  { value: "fumigacao", label: "Fumigação", disabled: true },
  { value: "outros", label: "Outros", count: 2 },
];

function Controlled({ onChange }) {
  const [value, setValue] = useState("todos");
  return (
    <Pills
      aria-label="Tipo"
      options={options}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe("Pills", () => {
  it("exposes radio semantics with a single tab stop", () => {
    renderUi(<Controlled onChange={() => {}} />);
    expect(screen.getByRole("radiogroup", { name: "Tipo" })).toBeInTheDocument();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(4);
    expect(radios[0]).toHaveAttribute("aria-checked", "true");
    expect(radios.filter((radio) => radio.tabIndex === 0)).toEqual([radios[0]]);
    expect(radios[0]).toHaveTextContent("5");
  });

  it("selects on click", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<Controlled onChange={onChange} />);
    await user.click(screen.getByRole("radio", { name: /Carregamento/ }));
    expect(onChange).toHaveBeenCalledWith("carregamento");
    expect(screen.getByRole("radio", { name: /Carregamento/ })).toHaveAttribute("aria-checked", "true");
  });

  it("moves with arrows/Home/End and skips disabled options", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<Controlled onChange={onChange} />);
    await user.click(screen.getByRole("radio", { name: /Carregamento/ }));
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("outros");
    expect(screen.getByRole("radio", { name: /Outros/ })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("todos");
    await user.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith("outros");
    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenLastCalledWith("todos");
  });

  it("does not select disabled options", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<Controlled onChange={onChange} />);
    await user.click(screen.getByRole("radio", { name: /Fumigação/ }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

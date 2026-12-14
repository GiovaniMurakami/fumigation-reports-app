import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderUi } from "../../test/render";
import { Tabs, TabsContent } from "./Tabs";

const ITEMS = [
  { value: "a", label: "Primeira", tooltip: "O que a primeira mostra." },
  { value: "b", label: "Segunda", tooltip: "O que a segunda mostra." },
];

describe("Tabs", () => {
  it("shows the per-tab tooltip on keyboard focus and keeps the selected state", async () => {
    const { user } = renderUi(
      <Tabs aria-label="Visões" items={ITEMS}>
        <TabsContent value="a">Painel A</TabsContent>
        <TabsContent value="b">Painel B</TabsContent>
      </Tabs>,
    );

    await user.tab();
    expect(screen.getByRole("tab", { name: "Primeira" })).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("O que a primeira mostra.");

    await user.keyboard("{ArrowRight}");
    const segunda = screen.getByRole("tab", { name: "Segunda" });
    expect(segunda).toHaveFocus();
    expect(segunda).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByRole("tooltip")).toHaveTextContent("O que a segunda mostra.");
    expect(screen.getByText("Painel B")).toBeInTheDocument();
  });

  it("keeps every tab in the list without relying on horizontal scroll", () => {
    renderUi(
      <Tabs
        aria-label="Visões"
        items={[
          ...ITEMS,
          { value: "c", label: "Por semana" },
          { value: "d", label: "Todos" },
        ]}
      >
        <TabsContent value="a">A</TabsContent>
      </Tabs>,
    );
    const list = screen.getByRole("tablist", { name: "Visões" });
    expect(list.className).toContain("w-full");
    expect(list.className).not.toContain("overflow-x-auto");
    expect(screen.getByRole("tab", { name: "Todos" })).toBeInTheDocument();
  });
});

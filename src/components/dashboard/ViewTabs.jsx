import { cn } from "../../lib/cn";
import { Tabs, TabsContent } from "../ui";
import { VIEWS } from "./dashboardUtils";

const ITEMS = [
  { value: VIEWS.folders, label: "Por tipo", tooltip: "Pastas por tipo de controle e os últimos relatórios criados." },
  { value: VIEWS.days, label: "Por dia", tooltip: "Registros de um tipo agrupados por dia, com pacote por cliente." },
  { value: VIEWS.weeks, label: "Por semana", tooltip: "Relatórios agrupados por semana e tipo, com pacote semanal." },
  { value: VIEWS.all, label: "Todos", tooltip: "Todos os registros de um tipo no filtro, com pacote consolidado por cliente." },
];

/**
 * View switcher ("Por tipo" / "Por dia" / "Por semana" / "Todos"); renders the active panel with a fade.
 * @param {object} props
 * @param {"folders"|"days"|"weeks"|"all"} props.value
 * @param {(value: string) => void} props.onValueChange
 * @param {boolean} [props.hideList] - hides the tab list (inside an open folder)
 * @param {React.ReactNode} props.children - content of the active panel
 */
export function ViewTabs({ value, onValueChange, hideList, children }) {
  return (
    <Tabs
      aria-label="Visualização dos relatórios"
      items={ITEMS}
      value={value}
      onValueChange={onValueChange}
      listClassName={cn(hideList && "hidden")}
      className="gap-5"
    >
      <TabsContent key={value} value={value} className="grid gap-5">
        {children}
      </TabsContent>
    </Tabs>
  );
}

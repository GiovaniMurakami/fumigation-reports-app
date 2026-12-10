import { Plus } from "lucide-react";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CompanyDirectory } from "../components/admin/CompanyDirectory";
import { CompanyEditor } from "../components/admin/CompanyEditor";
import { GlobalRegistry } from "../components/admin/GlobalRegistry";
import { Layout } from "../components/Layout";
import { Button, ConfirmDialog, InlineAlert, PageShell, Tabs, TabsContent } from "../components/ui";
import { useEmpresas } from "../hooks";

const TABS = [
  { value: "empresas", label: "Empresas" },
  { value: "cadastros", label: "Cadastros gerais" },
];

export function EmpresasAdmin() {
  const navigate = useNavigate();
  const empresas = useEmpresas();
  const [aba, setAba] = useState("empresas");
  const [selectedId, setSelectedId] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [pendingSelection, setPendingSelection] = useState(null);
  const onDirtyChange = useCallback((value) => setDirty(value), []);

  const lista = empresas.data || [];
  const selected = lista.find((empresa) => empresa.id === selectedId) || null;

  const applySelection = (id) => {
    setSelectedId(id);
    setEditorKey((key) => key + 1);
    setDirty(false);
  };

  const requestSelection = (id) => {
    if (id === selectedId && id) return;
    if (dirty) setPendingSelection({ id });
    else applySelection(id);
  };

  return (
    <Layout>
      <PageShell
        back={{ label: "Voltar aos relatórios", onClick: () => navigate("/") }}
        eyebrow="ADMIN"
        title="Empresas e cadastros"
        description="Separe empresas dos cadastros gerais usados em todos os relatórios."
        actions={aba === "empresas" ? (
          <Button variant="secondary" iconLeft={<Plus className="size-4" />} onClick={() => requestSelection("")}>
            Nova empresa
          </Button>
        ) : null}
      >
        <Tabs aria-label="Seções administrativas" items={TABS} value={aba} onValueChange={setAba}>
          <TabsContent value="empresas" forceMount>
            {empresas.error ? (
              <InlineAlert
                tone="error"
                className="mb-4"
                action={<Button size="sm" variant="secondary" onClick={() => empresas.refetch()}>Tentar de novo</Button>}
              >
                {empresas.error.message}
              </InlineAlert>
            ) : null}
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(260px,0.38fr)_minmax(0,1fr)]">
              <CompanyDirectory
                empresas={lista}
                loading={empresas.isPending}
                selectedId={selectedId}
                onSelect={(empresa) => requestSelection(empresa.id)}
              />
              <CompanyEditor
                key={`${selectedId || "nova"}-${editorKey}`}
                empresa={selected}
                onDirtyChange={onDirtyChange}
                onSaved={(empresa) => {
                  if (empresa?.id && empresa.id !== selectedId) applySelection(empresa.id);
                }}
              />
            </div>
          </TabsContent>
          <TabsContent value="cadastros">
            <GlobalRegistry />
          </TabsContent>
        </Tabs>
        <ConfirmDialog
          open={Boolean(pendingSelection)}
          onOpenChange={(open) => { if (!open) setPendingSelection(null); }}
          title="Descartar alterações?"
          description={`${selected ? `“${selected.nome}”` : "A nova empresa"} tem alterações não salvas. Se continuar, elas serão perdidas.`}
          confirmLabel="Descartar e continuar"
          cancelLabel="Continuar editando"
          tone="danger"
          onConfirm={() => {
            applySelection(pendingSelection.id);
            setPendingSelection(null);
          }}
        />
      </PageShell>
    </Layout>
  );
}

import { Globe2 } from "lucide-react";
import {
  useCadastrosGlobais,
  useClientes,
  useFuncionarios,
  useSalvarCadastrosGlobais,
  useSalvarClientes,
  useSalvarFuncionarios,
} from "../../hooks";
import { InlineAlert, useToast } from "../ui";
import { GlobalNamesEditor } from "./GlobalNamesEditor";
import { SignatureEditor } from "./SignatureEditor";

const BUSY_MESSAGE = "Aguarde o salvamento anterior terminar.";
const nomes = (itens) => (itens || []).map((item) => item.nome);

/** "Cadastros gerais" tab: funcionários, clientes and PDF signatures (shared by every company). */
export function GlobalRegistry() {
  const { toast } = useToast();
  const funcionarios = useFuncionarios();
  const clientes = useClientes();
  const globais = useCadastrosGlobais();
  const salvarFuncionarios = useSalvarFuncionarios();
  const salvarClientes = useSalvarClientes();
  const salvarGlobais = useSalvarCadastrosGlobais();

  const saveFuncionarios = async (lista, { added, removed }) => {
    if (salvarFuncionarios.isPending) throw new Error(BUSY_MESSAGE);
    await salvarFuncionarios.mutateAsync({ funcionarios: lista });
    toast(removed ? `Funcionário "${removed}" removido.` : added ? "Funcionário adicionado." : "Funcionários salvos.", "ok");
  };

  const saveClientes = async (lista, { added, removed }) => {
    if (salvarClientes.isPending) throw new Error(BUSY_MESSAGE);
    await salvarClientes.mutateAsync({ clientes: lista });
    toast(removed ? `Cliente "${removed}" removido.` : added ? "Cliente adicionado." : "Clientes salvos.", "ok");
  };

  const saveAssinaturas = async (assinaturas, message) => {
    if (salvarGlobais.isPending) throw new Error(BUSY_MESSAGE);
    await salvarGlobais.mutateAsync({ assinaturas });
    toast(message, "ok");
  };

  return (
    <div className="grid gap-5">
      <InlineAlert tone="info">
        <span className="inline-flex items-center gap-1.5">
          <Globe2 aria-hidden="true" className="size-4" />
          <span>Funcionários, clientes e assinaturas valem para <b>todas as empresas</b>.</span>
        </span>
      </InlineAlert>
      <div className="grid gap-5 lg:grid-cols-2">
        <GlobalNamesEditor
          title="Funcionários"
          label="Funcionário"
          hint="Aparecem como técnico responsável nos relatórios. Cada mudança é salva na hora."
          items={nomes(funcionarios.data)}
          loading={funcionarios.isPending}
          error={funcionarios.error}
          placeholder="Nome do funcionário"
          emptyText="Nenhum funcionário cadastrado."
          save={saveFuncionarios}
        />
        <GlobalNamesEditor
          title="Clientes"
          label="Cliente"
          hint="Usados nos relatórios de carregamento. Cada mudança é salva na hora."
          items={nomes(clientes.data)}
          loading={clientes.isPending}
          error={clientes.error}
          placeholder="Nome do cliente"
          emptyText="Nenhum cliente cadastrado."
          save={saveClientes}
        />
      </div>
      {globais.error ? <InlineAlert tone="error">{globais.error.message}</InlineAlert> : null}
      <SignatureEditor assinaturas={globais.data?.assinaturas || []} loading={globais.isPending} save={saveAssinaturas} />
    </div>
  );
}

import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { ReportForm } from "../components/relatorio/form";
import { EmptyState, PageShell, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { canWriteRole } from "../context/session";
import { toCreatePayload } from "../domain/relatorio";
import { useCriarRelatorio } from "../hooks";

export function NewReport() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const criar = useCriarRelatorio();
  const formRef = useRef(null);
  const canWrite = canWriteRole(auth?.usuario?.role);
  const goHome = () => navigate("/");

  if (!canWrite) {
    return (
      <Layout>
        <PageShell back={{ label: "Voltar aos relatórios", onClick: goHome }}>
          <EmptyState title="Permissão somente leitura" description="Seu usuário não pode cadastrar relatórios." />
        </PageShell>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageShell
        eyebrow="Novo registro"
        title="Registro de controle de pragas"
        description="A O.S. será gerada automaticamente ao salvar no padrão OS-DDMMAA/001."
        back={{ label: "Voltar aos relatórios", onClick: () => formRef.current?.requestLeave(goHome) }}
      >
        <ReportForm
          ref={formRef}
          mode="create"
          draftKey="relatorio.novo"
          onSubmit={(values, { fotos }) => criar.mutateAsync(toCreatePayload(values, { fotos }))}
          onSubmitted={(item) => {
            toast("Relatório criado.", "ok");
            navigate(`/relatorios/${item.id}`);
          }}
          onCancel={goHome}
        />
      </PageShell>
    </Layout>
  );
}

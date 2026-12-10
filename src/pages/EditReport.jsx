import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { ReportForm } from "../components/relatorio/form";
import { Button, DetailSkeleton, EmptyState, PageShell, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { isAdminRole } from "../context/session";
import { fromReport, isPatchEmpty, toPatchPayload } from "../domain/relatorio";
import { useAtualizarRelatorio, useRelatorio } from "../hooks";

export function EditReport() {
  const { id } = useParams();
  const { auth } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const formRef = useRef(null);
  const isAdmin = isAdminRole(auth?.usuario?.role);
  const query = useRelatorio(id, { enabled: Boolean(id) && isAdmin, refetchOnWindowFocus: false });
  const atualizar = useAtualizarRelatorio();
  const [snapshot, setSnapshot] = useState(null);
  if (query.data && (!snapshot || String(snapshot.id) !== String(query.data.id))) {
    setSnapshot(query.data);
  }
  const detailPath = `/relatorios/${id}`;
  const goBack = () => navigate(detailPath);
  const back = { label: "Voltar ao relatório", onClick: () => (formRef.current ? formRef.current.requestLeave(goBack) : goBack()) };

  if (!isAdmin) {
    return (
      <Layout>
        <PageShell back={back}>
          <EmptyState title="Permissão insuficiente" description="Apenas administradores podem editar relatórios." />
        </PageShell>
      </Layout>
    );
  }

  if (query.isError && !snapshot) {
    return (
      <Layout>
        <PageShell back={back}>
          <EmptyState
            title="Não foi possível carregar o relatório"
            description={query.error?.message}
            action={<Button variant="secondary" onClick={() => query.refetch()}>Tentar de novo</Button>}
          />
        </PageShell>
      </Layout>
    );
  }

  if (!snapshot) {
    return (
      <Layout>
        <PageShell back={back}>
          <DetailSkeleton />
        </PageShell>
      </Layout>
    );
  }

  const submit = async (values, { fotos }) => {
    const body = toPatchPayload(values, snapshot, { novasFotos: fotos });
    if (isPatchEmpty(body, snapshot)) return { skipped: true };
    const item = await atualizar.mutateAsync({ id: snapshot.id, body });
    return { skipped: false, item };
  };

  return (
    <Layout>
      <PageShell
        eyebrow="Admin · editar"
        title={`Editar ${snapshot.numeroOs || "relatório"}`}
        description={[snapshot.tipoControle, snapshot.empresa].filter(Boolean).join(" · ")}
        back={back}
      >
        <ReportForm
          key={snapshot.id}
          ref={formRef}
          mode="edit"
          initialValues={fromReport(snapshot)}
          originalReport={snapshot}
          draftKey={`relatorio.${snapshot.id}.editar`}
          onSubmit={submit}
          onSubmitted={(result) => {
            toast(result?.skipped ? "Nenhuma alteração para salvar." : "Relatório atualizado.", result?.skipped ? "info" : "ok");
            goBack();
          }}
          onCancel={goBack}
        />
      </PageShell>
    </Layout>
  );
}

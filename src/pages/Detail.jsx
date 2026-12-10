import { FileX2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { ReportDetail } from "../components/relatorio/detalhe/ReportDetail";
import { DetailSkeleton, EmptyState, PageShell } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useRelatorio, useRelatorioPublico } from "../hooks";

export function Detail({ shared = false }) {
  const { auth } = useAuth();
  const params = useParams();
  const navigate = useNavigate();
  const interno = useRelatorio(shared ? "" : params.id);
  const publico = useRelatorioPublico(shared ? params.token : "");
  const { data: item, error } = shared ? publico : interno;
  const back = shared ? undefined : { label: "Voltar aos relatórios", onClick: () => navigate("/") };

  return (
    <Layout>
      <PageShell back={back}>
        {item ? (
          <ReportDetail key={item.id} item={item} shared={shared} role={auth?.usuario?.role} />
        ) : error ? (
          <EmptyState className="mt-10" icon={<FileX2 className="size-6" />} title={error.message || "Relatório não encontrado."} />
        ) : (
          <DetailSkeleton />
        )}
      </PageShell>
    </Layout>
  );
}

import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AllView } from "../components/dashboard/AllView";
import { DailyView } from "../components/dashboard/DailyView";
import { DashboardFilters } from "../components/dashboard/DashboardFilters";
import { VIEWS } from "../components/dashboard/dashboardUtils";
import { FolderOverview } from "../components/dashboard/FolderOverview";
import { FolderReports } from "../components/dashboard/FolderReports";
import { useDashboardState } from "../components/dashboard/useDashboardState";
import { ViewTabs } from "../components/dashboard/ViewTabs";
import { WeeklyView } from "../components/dashboard/WeeklyView";
import { Layout } from "../components/Layout";
import { Button, InlineAlert, PageShell } from "../components/ui";
import { useAuth } from "../context/AuthContext";

const empresasDoUsuario = (usuario) => [
  ...new Set(
    [...(Array.isArray(usuario?.empresas) ? usuario.empresas : []), usuario?.empresa]
      .map((empresa) => empresa?.trim())
      .filter(Boolean),
  ),
];

export function Dashboard() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const state = useDashboardState();
  const usuario = auth?.usuario;
  const canWrite = usuario?.role === "admin" || usuario?.role === "funcionario";
  const hasCompany = empresasDoUsuario(usuario).length > 0;
  const tiposControle = usuario?.tiposControle;

  let panel;
  if (state.folder) {
    panel = (
      <FolderReports
        key={state.folder}
        filters={state.filters}
        tipoControle={state.folder}
        page={state.page}
        onPageChange={state.setPage}
        onBack={state.closeFolder}
      />
    );
  } else if (state.view === VIEWS.days) {
    panel = (
      <DailyView
        filters={state.filters}
        tipoControle={state.dailyTipo}
        onTipoChange={state.selectDailyTipo}
        canWrite={canWrite}
        tiposControle={tiposControle}
      />
    );
  } else if (state.view === VIEWS.weeks) {
    panel = (
      <WeeklyView
        filters={state.filters}
        tipoControle={state.dailyTipo}
        onTipoChange={state.selectDailyTipo}
        canWrite={canWrite}
        tiposControle={tiposControle}
      />
    );
  } else if (state.view === VIEWS.all) {
    panel = (
      <AllView
        filters={state.filters}
        tipoControle={state.dailyTipo}
        onTipoChange={state.selectDailyTipo}
        canWrite={canWrite}
        tiposControle={tiposControle}
      />
    );
  } else {
    panel = <FolderOverview filters={state.filters} tiposControle={tiposControle} onOpenFolder={state.openFolder} />;
  }

  return (
    <Layout>
      <PageShell
        eyebrow="Painel de controle"
        title="Relatórios de controle de pragas"
        description="Consulte o histórico ou registre um novo serviço."
        actions={canWrite ? (
          <Button onClick={() => navigate("/novo")} iconLeft={<Plus className="size-4" />}>
            Novo relatório
          </Button>
        ) : null}
      >
        <div className="grid gap-5">
          {!canWrite ? (
            <InlineAlert tone="warning">
              {hasCompany
                ? "Seu perfil possui permissão somente de leitura."
                : "Seu usuário ainda não está vinculado a uma empresa."}
            </InlineAlert>
          ) : null}
          <DashboardFilters
            draft={state.draft}
            onDraftChange={state.updateDraft}
            onSubmit={state.submitFilters}
            onClear={state.clearFilters}
            hasActiveFilters={state.hasActiveFilters}
          />
          <ViewTabs value={state.view} onValueChange={state.switchView} hideList={Boolean(state.folder)}>
            {panel}
          </ViewTabs>
        </div>
      </PageShell>
    </Layout>
  );
}

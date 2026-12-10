import { Building2, MousePointerClick } from "lucide-react";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserAccessEditor } from "../components/admin/UserAccessEditor";
import { UserDirectory } from "../components/admin/UserDirectory";
import { Layout } from "../components/Layout";
import { Button, ConfirmDialog, EmptyState, InlineAlert, PageShell, UsersAdminSkeleton } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useEmpresas, useUsuarios } from "../hooks";

export function UsersAdmin() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const isAdmin = auth?.usuario?.role === "admin";
  const usuarios = useUsuarios({ enabled: isAdmin });
  const empresas = useEmpresas({ enabled: isAdmin });
  const [selectedId, setSelectedId] = useState("");
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(null);
  const [success, setSuccess] = useState("");
  const onDirtyChange = useCallback((value) => setDirty(value), []);

  const users = usuarios.data || [];
  const selectedUser = users.find((user) => user.id === selectedId) || null;

  const apply = (id) => {
    setSelectedId(id);
    setDirty(false);
    setSuccess("");
  };

  const request = (id) => {
    if (id === selectedId) return;
    if (dirty) setPending({ id });
    else apply(id);
  };

  const loadError = usuarios.error || empresas.error;

  return (
    <Layout>
      <PageShell
        back={{ label: "Voltar aos relatórios", onClick: () => navigate("/") }}
        eyebrow="ADMIN"
        title="Usuários e acessos"
        description="Escolha um usuário, defina o que ele pode fazer e salve."
        actions={(
          <Button variant="secondary" iconLeft={<Building2 className="size-4" />} onClick={() => navigate("/empresas")}>
            Empresas
          </Button>
        )}
      >
        {loadError ? (
          <InlineAlert
            tone="error"
            className="mb-4"
            action={(
              <Button size="sm" variant="secondary" onClick={() => { usuarios.refetch(); empresas.refetch(); }}>
                Tentar de novo
              </Button>
            )}
          >
            {loadError.message}
          </InlineAlert>
        ) : null}
        {success ? <InlineAlert tone="success" live className="mb-4">{success}</InlineAlert> : null}
        {usuarios.isPending && !usuarios.error ? (
          <UsersAdminSkeleton />
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(280px,0.9fr)_1.1fr]">
            <UserDirectory users={users} selectedId={selectedId} currentUserId={auth?.usuario?.id} onSelect={(user) => request(user.id)} />
            {selectedUser ? (
              <UserAccessEditor
                key={selectedUser.id}
                user={selectedUser}
                empresas={empresas.data || []}
                currentUserId={auth?.usuario?.id}
                onDirtyChange={onDirtyChange}
                onClose={() => request("")}
                onSaved={setSuccess}
                onDeleted={(message) => {
                  apply("");
                  setSuccess(message);
                }}
              />
            ) : (
              <EmptyState
                icon={<MousePointerClick className="size-6" />}
                title="Selecione um usuário"
                description="As permissões aparecem aqui, um usuário por vez."
              />
            )}
          </div>
        )}
        <ConfirmDialog
          open={Boolean(pending)}
          onOpenChange={(open) => { if (!open) setPending(null); }}
          title="Descartar alterações?"
          description={`As permissões de ${selectedUser?.nome || "este usuário"} têm alterações não salvas. Se continuar, elas serão perdidas.`}
          confirmLabel="Descartar e continuar"
          cancelLabel="Continuar editando"
          tone="danger"
          onConfirm={() => {
            apply(pending.id);
            setPending(null);
          }}
        />
      </PageShell>
    </Layout>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { AppleIcon } from "../components/AppleIcon";
import { Layout } from "../components/Layout";
import { UsersAdminSkeleton } from "../components/Skeleton";
import { formCatalog } from "../formTemplates";

const rolesSemEmpresaObrigatoria = new Set(["admin", "funcionario"]);
const tiposControleOpcoes = formCatalog.controlOptions || [];

const roleLabel = {
  admin: "Admin",
  funcionario: "Leitura e escrita",
  leitor: "Somente leitura",
};

const roleHint = {
  leitor: "Só consulta relatórios das empresas escolhidas.",
  funcionario: "Consulta e cria relatórios.",
  admin: "Acesso total, inclusive cadastros.",
};

const empresasUsuario = (user) => {
  const empresas = Array.isArray(user.empresas) ? user.empresas : [];
  return [...new Set([...empresas, user.empresa].map((item) => item?.trim()).filter(Boolean))];
};

const tiposUsuario = (user) => {
  const tipos = Array.isArray(user.tiposControle) ? user.tiposControle : [];
  return [...new Set(tipos.map((item) => item?.trim()).filter(Boolean))];
};

const draftFromUser = (user) => ({
  role: user.role || "leitor",
  empresas: empresasUsuario(user),
  tiposControle: tiposUsuario(user),
});

const arraysIguais = (a = [], b = []) => {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((item, index) => item === right[index]);
};

const resumoEmpresas = (role, empresas) => {
  if (rolesSemEmpresaObrigatoria.has(role) && !empresas.length) return "Todas as empresas";
  if (!empresas.length) return "Nenhuma empresa";
  if (empresas.length <= 2) return empresas.join(", ");
  return `${empresas.length} empresas`;
};

const resumoTipos = (tipos) => {
  if (!tipos.length) return "Todos os relatórios";
  if (tipos.length <= 2) return tipos.join(", ");
  return `${tipos.length} tipos de relatório`;
};

function CheckboxGroup({ options, selected, onToggle, emptyText }) {
  if (!options.length) {
    return <p className="muted users-empty-hint">{emptyText}</p>;
  }
  return (
    <div className="company-options">
      {options.map((option) => {
        const value = typeof option === "string" ? option : option.value;
        const label = typeof option === "string" ? option : option.label;
        const key = typeof option === "string" ? option : option.id || option.value;
        const checked = selected.includes(value);
        return (
          <label className={`company-option ${checked ? "selected" : ""}`} key={key}>
            <input
              checked={checked}
              onChange={() => onToggle(value)}
              type="checkbox"
            />
            <span>{label}</span>
          </label>
        );
      })}
    </div>
  );
}

export function UsersAdmin() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState(null);
  const [busca, setBusca] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refusing, setRefusing] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [usuariosData, empresasData] = await Promise.all([
        api.listarUsuarios(),
        api.listarEmpresas(),
      ]);
      const itens = usuariosData.itens || [];
      setUsers(itens);
      setEmpresas(empresasData.itens || []);
      setSelectedId((current) => {
        if (current && itens.some((user) => user.id === current)) return current;
        return "";
      });
      setDraft(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (auth?.usuario?.role === "admin") load();
  }, [auth?.usuario?.role]);

  const selectedUser = users.find((user) => user.id === selectedId) || null;
  const baseline = selectedUser ? draftFromUser(selectedUser) : null;
  const form = draft || baseline;

  const dirty = Boolean(
    selectedUser &&
      form &&
      (form.role !== baseline.role ||
        !arraysIguais(form.empresas, baseline.empresas) ||
        !arraysIguais(form.tiposControle, baseline.tiposControle)),
  );

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    const lista = !termo
      ? users
      : users.filter((user) =>
          [user.nome, user.email, roleLabel[user.role] || user.role, user.status]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase("pt-BR")
            .includes(termo),
        );
    const pendentes = lista.filter((user) => user.status !== "ativo");
    const ativos = lista.filter((user) => user.status === "ativo");
    return { pendentes, ativos };
  }, [users, busca]);

  if (auth?.usuario?.role !== "admin") return <Navigate to="/" replace />;

  const updateForm = (patch) => {
    if (!selectedUser) return;
    setDraft((current) => ({
      ...(current || draftFromUser(selectedUser)),
      ...patch,
    }));
    setSuccess("");
    setError("");
  };

  const openUser = (user) => {
    setSelectedId(user.id);
    setDraft(draftFromUser(user));
    setError("");
    setSuccess("");
  };

  const closeEditor = () => {
    setSelectedId("");
    setDraft(null);
  };

  const toggleEmpresa = (empresaNome) => {
    const atuais = form?.empresas || [];
    const empresas = atuais.includes(empresaNome)
      ? atuais.filter((item) => item !== empresaNome)
      : [...atuais, empresaNome];
    updateForm({ empresas });
  };

  const toggleTipo = (tipoControle) => {
    const atuais = form?.tiposControle || [];
    const tiposControle = atuais.includes(tipoControle)
      ? atuais.filter((item) => item !== tipoControle)
      : [...atuais, tipoControle];
    updateForm({ tiposControle });
  };

  async function salvar() {
    if (!selectedUser || !form) return;
    const role = form.role;
    const empresasSelecionadas = form.empresas || [];
    const tiposControle = form.tiposControle || [];

    if (!rolesSemEmpresaObrigatoria.has(role) && !empresasSelecionadas.length) {
      setError("Escolha ao menos uma empresa para quem tem somente leitura.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.validarUsuario(selectedUser.id, {
        empresas: empresasSelecionadas,
        tiposControle,
        role,
      });
      await load();
      setSelectedId(selectedUser.id);
      setDraft(null);
      setSuccess(
        selectedUser.status === "ativo"
          ? "Acesso atualizado."
          : "Usuário ativado com o acesso definido.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function excluirUsuarioSelecionado() {
    if (!selectedUser) return;
    if (selectedUser.id === auth?.usuario?.id) {
      setError("Você não pode excluir o próprio usuário.");
      return;
    }

    const pendente = selectedUser.status !== "ativo";
    const confirmar = window.confirm(
      pendente
        ? `Recusar o cadastro de ${selectedUser.nome}? O usuário será excluído e precisará se cadastrar de novo.`
        : `Excluir o usuário ${selectedUser.nome} (${selectedUser.email})? Essa ação remove o acesso imediatamente.`,
    );
    if (!confirmar) return;

    setRefusing(true);
    setError("");
    setSuccess("");
    try {
      const data = await api.excluirUsuario(selectedUser.id);
      setSelectedId("");
      setDraft(null);
      await load();
      setSuccess(data.mensagem || (pendente ? "Cadastro recusado e usuário excluído." : "Usuário excluído."));
    } catch (e) {
      setError(e.message);
    } finally {
      setRefusing(false);
    }
  }

  const empresasTodas =
    rolesSemEmpresaObrigatoria.has(form?.role) && !(form?.empresas || []).length;
  const tiposTodos = !(form?.tiposControle || []).length;

  const renderUserButton = (user) => {
    const role = user.role || "leitor";
    const empresas = empresasUsuario(user);
    const tipos = tiposUsuario(user);
    const ativo = selectedId === user.id;
    return (
      <button
        className={`users-list-item ${ativo ? "active" : ""} ${user.status !== "ativo" ? "is-pending" : ""}`}
        key={user.id}
        onClick={() => openUser(user)}
        type="button"
      >
        <div className="user-avatar" aria-hidden="true">
          {user.nome?.slice(0, 1).toUpperCase() || "U"}
        </div>
        <div className="users-list-copy">
          <div className="user-title-row">
            <h3>{user.nome}</h3>
            <span className={`status-pill ${user.status === "ativo" ? "active" : ""}`}>
              {user.status === "ativo" ? "Ativo" : "Aguardando"}
            </span>
          </div>
          <p>{user.email}</p>
          <div className="user-meta">
            <span>{roleLabel[role] || role}</span>
            <span>{resumoEmpresas(role, empresas)}</span>
            <span>{resumoTipos(tipos)}</span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <Layout>
      <button className="back" onClick={() => navigate("/")}>
        ← Voltar aos relatórios
      </button>
      <div className="page-head">
        <div>
          <p className="eyebrow">ADMIN</p>
          <h1>Usuários e acessos</h1>
          <p>Escolha um usuário, defina o que ele pode fazer e salve.</p>
        </div>
        <button className="secondary" onClick={() => navigate("/empresas")}>
          <AppleIcon name="building" size={17} />
          Empresas
        </button>
      </div>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}
      {loading ? (
        <UsersAdminSkeleton />
      ) : (
        <div className="users-admin-layout">
          <section className="users-admin-list-panel">
            <label className="field users-search">
              <span>Buscar</span>
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome, e-mail ou permissão"
              />
            </label>

            {filtrados.pendentes.length > 0 && (
              <div className="users-group">
                <div className="users-group-head">
                  <h2>Aguardando liberação</h2>
                  <span>{filtrados.pendentes.length}</span>
                </div>
                <div className="users-list-stack">
                  {filtrados.pendentes.map(renderUserButton)}
                </div>
              </div>
            )}

            <div className="users-group">
              <div className="users-group-head">
                <h2>Usuários ativos</h2>
                <span>{filtrados.ativos.length}</span>
              </div>
              {filtrados.ativos.length ? (
                <div className="users-list-stack">
                  {filtrados.ativos.map(renderUserButton)}
                </div>
              ) : (
                <p className="muted users-empty-hint">Nenhum usuário ativo encontrado.</p>
              )}
            </div>
          </section>

          <section className="users-admin-editor">
            {!selectedUser || !form ? (
              <div className="users-editor-empty">
                <b>Selecione um usuário</b>
                <span>As permissões aparecem aqui, um usuário por vez.</span>
              </div>
            ) : (
              <>
                <div className="users-editor-head">
                  <div>
                    <p className="eyebrow">
                      {selectedUser.status === "ativo" ? "EDITAR ACESSO" : "LIBERAR ACESSO"}
                    </p>
                    <h2>{selectedUser.nome}</h2>
                    <p>{selectedUser.email}</p>
                  </div>
                  <button className="link" type="button" onClick={closeEditor}>
                    Fechar
                  </button>
                </div>

                <div className="users-editor-section">
                  <h3>1. Permissão</h3>
                  <div className="users-role-options">
                    {(["leitor", "funcionario", "admin"]).map((role) => (
                      <label
                        className={`users-role-option ${form.role === role ? "selected" : ""}`}
                        key={role}
                      >
                        <input
                          type="radio"
                          name="user-role"
                          checked={form.role === role}
                          onChange={() => {
                            const patch = { role };
                            if (role === "leitor" && !(form.empresas || []).length && empresas[0]) {
                              patch.empresas = [empresas[0].nome];
                            }
                            updateForm(patch);
                          }}
                        />
                        <span>
                          <b>{roleLabel[role]}</b>
                          <small>{roleHint[role]}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="users-editor-section">
                  <div className="users-section-head">
                    <h3>2. Empresas</h3>
                    {rolesSemEmpresaObrigatoria.has(form.role) && (
                      <label className="users-switch">
                        <input
                          type="checkbox"
                          checked={empresasTodas}
                          onChange={(e) =>
                            updateForm({
                              empresas: e.target.checked
                                ? []
                                : empresasUsuario(selectedUser).length
                                  ? empresasUsuario(selectedUser)
                                  : empresas[0]
                                    ? [empresas[0].nome]
                                    : [],
                            })
                          }
                        />
                        <span>Todas as empresas</span>
                      </label>
                    )}
                  </div>
                  <p className="users-section-hint">
                    {rolesSemEmpresaObrigatoria.has(form.role)
                      ? empresasTodas
                        ? "Este usuário enxerga todas as empresas."
                        : "Marque só as empresas que este usuário pode acessar."
                      : "Leitura exige pelo menos uma empresa."}
                  </p>
                  {!empresasTodas && (
                    <CheckboxGroup
                      emptyText="Cadastre empresas em Admin → Empresas."
                      options={empresas.map((empresa) => ({
                        id: empresa.id,
                        value: empresa.nome,
                        label: empresa.nome,
                      }))}
                      selected={form.empresas || []}
                      onToggle={toggleEmpresa}
                    />
                  )}
                </div>

                <div className="users-editor-section">
                  <div className="users-section-head">
                    <h3>3. Relatórios que pode ver</h3>
                    <label className="users-switch">
                      <input
                        type="checkbox"
                        checked={tiposTodos}
                        onChange={(e) =>
                          updateForm({
                            tiposControle: e.target.checked
                              ? []
                              : tiposUsuario(selectedUser).length
                                ? tiposUsuario(selectedUser)
                                : [tiposControleOpcoes[0]].filter(Boolean),
                          })
                        }
                      />
                      <span>Todos os relatórios</span>
                    </label>
                  </div>
                  <p className="users-section-hint">
                    {tiposTodos
                      ? "Sem restrição: o usuário vê todos os tipos."
                      : "Marque apenas os tipos que este usuário pode visualizar."}
                  </p>
                  {!tiposTodos && (
                    <CheckboxGroup
                      emptyText="Nenhum tipo disponível."
                      options={tiposControleOpcoes}
                      selected={form.tiposControle || []}
                      onToggle={toggleTipo}
                    />
                  )}
                </div>

                <div className="users-editor-actions">
                  {dirty && <span className="users-dirty">Alterações não salvas</span>}
                  {selectedUser.id !== auth?.usuario?.id && (
                    <button
                      className="danger"
                      type="button"
                      disabled={saving || refusing}
                      onClick={excluirUsuarioSelecionado}
                    >
                      {refusing
                        ? "Excluindo…"
                        : selectedUser.status === "ativo"
                          ? "Excluir usuário"
                          : "Recusar e excluir"}
                    </button>
                  )}
                  <button
                    className="primary"
                    type="button"
                    disabled={saving || refusing || (!dirty && selectedUser.status === "ativo")}
                    onClick={salvar}
                  >
                    {saving
                      ? "Salvando…"
                      : selectedUser.status === "ativo"
                        ? "Salvar alterações"
                        : "Ativar usuário"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </Layout>
  );
}

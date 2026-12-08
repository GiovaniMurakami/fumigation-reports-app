import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api, apiBaseUrl } from "../api";
import { useAuth } from "../auth/AuthContext";
import { Field } from "../components/Field";
import { Layout } from "../components/Layout";
import { formCatalog } from "../formTemplates";

const emptyEmpresa = { nome: "", unidades: [], areasSetores: [], notificacoesEmail: {} };
const emptyGlobais = { assinaturas: [] };
const tiposControleOpcoes = formCatalog.controlOptions || [];

const normalizeList = (items) => items?.length ? items : [""];
const cleanItems = (items) => [...new Set((items || []).map(item => item.trim()).filter(Boolean))];
const cleanEmails = (items) => [...new Set((items || []).map(item => item.trim().toLowerCase()).filter(Boolean))];
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const assinaturaPreviewUrl = url => url ? `${apiBaseUrl}/imagens/proxy?url=${encodeURIComponent(url)}` : "";
const nomeArquivo = file => (file?.name || "Assinatura").replace(/\.[^.]+$/, "").trim().slice(0, 120) || "Assinatura";

function ChipTextList({ label, values, onChange, placeholder, emptyText, draftValue, onDraftChange }) {
  const [localDraft, setLocalDraft] = useState("");
  const draft = draftValue ?? localDraft;
  const setDraft = onDraftChange ?? setLocalDraft;
  const items = cleanItems(values);

  const addItem = () => {
    const value = draft.trim();
    if (!value) return;
    const result = onChange(cleanItems([...items, value]));
    if (result === false) return;
    setDraft("");
  };

  const removeItem = (item) => {
    const nextItems = items.filter(current => current !== item);
    onChange(nextItems, { removed: item });
  };

  return (
    <section className="chip-editor">
      <div className="chip-editor-head">
        <h3>{label}</h3>
        <span>{items.length} item{items.length !== 1 && "s"}</span>
      </div>
      <div className="chip-input-row">
        <input
          value={draft}
          aria-label={label}
          placeholder={placeholder}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
        />
        <button type="button" className="secondary" onClick={addItem}>Adicionar</button>
      </div>
      <div className="chip-list-panel">
        {items.length === 0 ? (
          <p className="muted chip-empty">{emptyText}</p>
        ) : (
          <div className="chip-list">
            {items.map(item => (
              <button type="button" className="chip-item" key={item} onClick={() => removeItem(item)} title="Remover">
                <span>{item}</span>
                <b>×</b>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function EmpresasAdmin() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const [aba, setAba] = useState("empresas");
  const [buscaEmpresa, setBuscaEmpresa] = useState("");
  const [empresas, setEmpresas] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [empresaForm, setEmpresaForm] = useState(emptyEmpresa);
  const [globaisForm, setGlobaisForm] = useState(emptyGlobais);
  const [funcionariosForm, setFuncionariosForm] = useState([""]);
  const [funcionarioDraft, setFuncionarioDraft] = useState("");
  const [clientesForm, setClientesForm] = useState([""]);
  const [clienteDraft, setClienteDraft] = useState("");
  const [emailDrafts, setEmailDrafts] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [empresasData, globaisData, funcionariosData, clientesData] = await Promise.all([
      api.listarEmpresas(),
      api.obterCadastrosGlobais(),
      api.listarFuncionarios(),
      api.listarClientes(),
    ]);
    setEmpresas(empresasData.itens || []);
    setGlobaisForm({ assinaturas: globaisData.cadastro?.assinaturas || [] });
    setFuncionariosForm(normalizeList((funcionariosData.itens || []).map(funcionario => funcionario.nome)));
    setClientesForm(normalizeList((clientesData.itens || []).map(cliente => cliente.nome)));
  };

  useEffect(() => {
    if (auth?.usuario?.role === "admin") load().catch(e => setError(e.message));
  }, [auth?.usuario?.role]);

  const empresasFiltradas = useMemo(() => {
    const q = buscaEmpresa.trim().toLowerCase();
    if (!q) return empresas;
    return empresas.filter((empresa) => String(empresa.nome || "").toLowerCase().includes(q));
  }, [empresas, buscaEmpresa]);

  if (auth?.usuario?.role !== "admin") return <Navigate to="/" replace />;

  const empresaPayload = () => {
    const notificacoesEmail = {};
    for (const [tipo, emails] of Object.entries(empresaForm.notificacoesEmail || {})) {
      const limpos = cleanEmails(emails);
      if (limpos.length) notificacoesEmail[tipo] = limpos;
    }
    return {
      nome: empresaForm.nome,
      unidades: cleanItems(empresaForm.unidades),
      areasSetores: cleanItems(empresaForm.areasSetores),
      notificacoesEmail,
    };
  };

  const selectEmpresa = (empresa) => {
    setSelectedId(empresa.id);
    setEmpresaForm({
      nome: empresa.nome || "",
      unidades: empresa.unidades || [],
      areasSetores: empresa.areasSetores || [],
      notificacoesEmail: empresa.notificacoesEmail || {},
    });
    setEmailDrafts({});
    setError("");
    setSuccess("");
  };

  const novaEmpresa = () => {
    setAba("empresas");
    setSelectedId("");
    setEmpresaForm(emptyEmpresa);
    setEmailDrafts({});
    setError("");
    setSuccess("");
  };

  const montarPayloadComEmails = (notificacoesEmail) => {
    const limpas = {};
    for (const [tipo, emails] of Object.entries(notificacoesEmail || {})) {
      const limpos = cleanEmails(emails);
      if (limpos.length) limpas[tipo] = limpos;
    }
    return {
      nome: empresaForm.nome,
      unidades: cleanItems(empresaForm.unidades),
      areasSetores: cleanItems(empresaForm.areasSetores),
      notificacoesEmail: limpas,
    };
  };

  function persistirEmailsTipo(tipo, emails, action) {
    const limpos = cleanEmails(emails);
    const invalidos = limpos.filter((email) => !isEmail(email));
    if (invalidos.length) {
      setError(`E-mail inválido para "${tipo}": ${invalidos.join(", ")}`);
      return false;
    }

    if (!selectedId && !empresaForm.nome.trim()) {
      setError("Informe o nome da empresa antes de adicionar e-mails.");
      return false;
    }

    const previousNotificacoes = empresaForm.notificacoesEmail || {};
    const notificacoesEmail = {
      ...previousNotificacoes,
      [tipo]: limpos,
    };
    setEmpresaForm((current) => ({ ...current, notificacoesEmail }));
    setError("");
    setSuccess("");
    setBusy(true);

    (async () => {
      try {
        const payload = montarPayloadComEmails(notificacoesEmail);
        let empresa;
        if (selectedId) {
          const data = await api.atualizarEmpresa(selectedId, payload);
          empresa = data.empresa;
        } else {
          const data = await api.criarEmpresa(payload);
          empresa = data.empresa;
          if (empresa?.id) setSelectedId(empresa.id);
        }

        if (empresa) {
          setEmpresaForm({
            nome: empresa.nome || "",
            unidades: empresa.unidades || [],
            areasSetores: empresa.areasSetores || [],
            notificacoesEmail: empresa.notificacoesEmail || {},
          });
          setEmpresas((current) => {
            const exists = current.some((item) => item.id === empresa.id);
            if (!exists) return [...current, empresa].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
            return current.map((item) => (item.id === empresa.id ? empresa : item));
          });
        } else {
          await load();
        }

        setSuccess(
          action?.removed
            ? `E-mail "${action.removed}" removido da empresa.`
            : `E-mail salvo em "${tipo}".`
        );
      } catch (err) {
        setEmpresaForm((current) => ({ ...current, notificacoesEmail: previousNotificacoes }));
        setError(err.message);
        await load().catch(() => {});
      } finally {
        setBusy(false);
      }
    })();

    return true;
  }

  async function salvarEmpresa(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (selectedId) await api.atualizarEmpresa(selectedId, empresaPayload());
      else await api.criarEmpresa(empresaPayload());
      await load();
      setSuccess("Empresa salva.");
      if (!selectedId) novaEmpresa();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function persistirFuncionarios(funcionarios, mensagem) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await api.salvarFuncionarios({ funcionarios: cleanItems(funcionarios) });
      setFuncionariosForm(normalizeList((data.itens || []).map(funcionario => funcionario.nome)));
      setFuncionarioDraft("");
      setSuccess(mensagem);
    } catch (err) {
      setError(err.message);
      await load().catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  async function adicionarFuncionario(funcionarios) {
    await persistirFuncionarios(funcionarios, "Funcionário adicionado.");
  }

  async function persistirClientes(clientes, mensagem) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await api.salvarClientes({ clientes: cleanItems(clientes) });
      setClientesForm(normalizeList((data.itens || []).map(cliente => cliente.nome)));
      setClienteDraft("");
      setSuccess(mensagem);
    } catch (err) {
      setError(err.message);
      await load().catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  async function adicionarCliente(clientes) {
    await persistirClientes(clientes, "Cliente adicionado.");
  }

  async function persistirAssinaturas(assinaturas, mensagem) {
    const assinaturasValidas = assinaturas.map(assinatura => ({
      ...assinatura,
      nome: (assinatura.nome || "").trim(),
      cargo: (assinatura.cargo || "").trim(),
    }));
    if (assinaturasValidas.some(assinatura => assinatura.nome.length < 2)) {
      setError("Informe um nome com pelo menos 2 caracteres para a assinatura.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await api.salvarCadastrosGlobais({ assinaturas: assinaturasValidas });
      setGlobaisForm({ assinaturas: data.cadastro?.assinaturas || [] });
      setSuccess(mensagem);
    } catch (err) {
      setError(err.message);
      await load().catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  async function adicionarAssinatura(file) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const uploaded = await api.upload(file);
      const assinatura = { ...uploaded, nome: nomeArquivo(file), cargo: "" };
      const assinaturas = [...globaisForm.assinaturas, assinatura];
      setGlobaisForm({ assinaturas });
      await persistirAssinaturas(assinaturas, "Assinatura adicionada.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removerFuncionario(funcionarios, action) {
    setFuncionariosForm(funcionarios);
    if (!action?.removed) return;
    await persistirFuncionarios(funcionarios, `Funcionario "${action.removed}" removido.`);
  }

  async function removerCliente(clientes, action) {
    setClientesForm(clientes);
    if (!action?.removed) return;
    await persistirClientes(clientes, `Cliente "${action.removed}" removido.`);
  }

  const updateAssinatura = (index, patch) => setGlobaisForm(current => ({
    ...current,
    assinaturas: current.assinaturas.map((assinatura, itemIndex) => itemIndex === index ? { ...assinatura, ...patch } : assinatura),
  }));

  const salvarAssinaturaAtual = async () => {
    await persistirAssinaturas(globaisForm.assinaturas, "Assinatura atualizada.");
  };

  async function removerAssinatura(index) {
    const assinatura = globaisForm.assinaturas[index];
    const assinaturas = globaisForm.assinaturas.filter((_, itemIndex) => itemIndex !== index);
    setGlobaisForm(current => ({ ...current, assinaturas }));
    await persistirAssinaturas(assinaturas, `Assinatura${assinatura?.nome ? ` de "${assinatura.nome}"` : ""} removida.`);
  }

  return (
    <Layout>
      <button className="back" onClick={() => navigate("/")}>← Voltar aos relatórios</button>
      <div className="page-head">
        <div>
          <p className="eyebrow">ADMIN</p>
          <h1>Empresas e cadastros</h1>
          <p>Separe empresas dos cadastros gerais usados em todos os relatórios.</p>
        </div>
        {aba === "empresas" && (
          <button className="secondary" onClick={novaEmpresa}>Nova empresa</button>
        )}
      </div>

      <div className="tabs admin-tabs" role="tablist" aria-label="Seções administrativas">
        <button
          type="button"
          role="tab"
          aria-selected={aba === "empresas"}
          className={aba === "empresas" ? "active" : ""}
          onClick={() => { setAba("empresas"); setError(""); setSuccess(""); }}
        >
          Empresas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === "cadastros"}
          className={aba === "cadastros" ? "active" : ""}
          onClick={() => { setAba("cadastros"); setError(""); setSuccess(""); }}
        >
          Cadastros gerais
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      {aba === "empresas" ? (
        <div className="admin-grid">
          <aside className="admin-list">
            <label className="admin-search">
              <span className="sr-only">Buscar empresa</span>
              <input
                type="search"
                value={buscaEmpresa}
                onChange={(e) => setBuscaEmpresa(e.target.value)}
                placeholder="Buscar empresa…"
              />
            </label>
            {empresasFiltradas.map(empresa => (
              <button key={empresa.id} className={selectedId === empresa.id ? "active" : ""} onClick={() => selectEmpresa(empresa)}>
                <b>{empresa.nome}</b>
                <span>{empresa.unidades?.length || 0} unidade(s)</span>
              </button>
            ))}
            {!empresasFiltradas.length && (
              <p className="muted chip-empty">Nenhuma empresa encontrada.</p>
            )}
          </aside>
          <div className="admin-stack">
            <form className="detail-card" onSubmit={salvarEmpresa}>
              <h2>{selectedId ? "Editar empresa" : "Nova empresa"}</h2>
              <p className="muted admin-card-hint">Unidades e áreas aparecem no formulário de novo relatório desta empresa.</p>
              <Field label="Nome da empresa" value={empresaForm.nome} onChange={nome => setEmpresaForm({ ...empresaForm, nome })} required />
              <div className="dynamic-grid compact-master-grid">
                <ChipTextList
                  label="Unidade / cliente"
                  values={empresaForm.unidades}
                  onChange={unidades => setEmpresaForm({ ...empresaForm, unidades })}
                  placeholder="Ex.: Ingredion Balsa Nova"
                  emptyText="Nenhuma unidade cadastrada."
                />
                <ChipTextList
                  label="Área / setor"
                  values={empresaForm.areasSetores}
                  onChange={areasSetores => setEmpresaForm({ ...empresaForm, areasSetores })}
                  placeholder="Ex.: Almoxarifado"
                  emptyText="Nenhuma área cadastrada."
                />
              </div>
              <section className="admin-notify-block">
                <div className="chip-editor-head">
                  <h3>Notificações por e-mail</h3>
                  <span>{tiposControleOpcoes.length} tipos</span>
                </div>
                <p className="muted admin-card-hint">
                  Ao criar um relatório do tipo abaixo, o SES envia automaticamente para os e-mails cadastrados.
                </p>
                <div className="admin-notify-list">
                  {tiposControleOpcoes.map(tipo => (
                    <ChipTextList
                      key={tipo}
                      label={tipo}
                      values={empresaForm.notificacoesEmail?.[tipo] || []}
                      onChange={(emails, action) => persistirEmailsTipo(tipo, emails, action)}
                      draftValue={emailDrafts[tipo] || ""}
                      onDraftChange={value => setEmailDrafts(current => ({ ...current, [tipo]: value }))}
                      placeholder="email@cliente.com"
                      emptyText="Sem destinatários para este tipo."
                    />
                  ))}
                </div>
              </section>
              <div className="form-actions">
                <button className="primary" disabled={busy}>{busy ? "Salvando..." : "Salvar empresa"}</button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="admin-stack admin-stack-solo">
          <p className="notice admin-global-notice">
            Funcionários, clientes e assinaturas valem para <b>todas as empresas</b>.
          </p>

          <section className="detail-card">
            <h2>Funcionários</h2>
            <ChipTextList
              label="Funcionário"
              values={funcionariosForm}
              onChange={(funcionarios, action) => action?.removed ? removerFuncionario(funcionarios, action) : adicionarFuncionario(funcionarios)}
              draftValue={funcionarioDraft}
              onDraftChange={setFuncionarioDraft}
              placeholder="Nome do funcionário"
              emptyText="Nenhum funcionário cadastrado."
            />
          </section>

          <section className="detail-card">
            <h2>Clientes</h2>
            <ChipTextList
              label="Cliente"
              values={clientesForm}
              onChange={(clientes, action) => action?.removed ? removerCliente(clientes, action) : adicionarCliente(clientes)}
              draftValue={clienteDraft}
              onDraftChange={setClienteDraft}
              placeholder="Nome do cliente"
              emptyText="Nenhum cliente cadastrado."
            />
          </section>

          <section className="detail-card">
            <h2>Assinaturas</h2>
            <section className="signature-box compact-signature-box">
              <div className="chip-editor-head">
                <h3>Assinaturas do PDF</h3>
                <span>{globaisForm.assinaturas.length} item{globaisForm.assinaturas.length !== 1 && "s"}</span>
              </div>
              <div className="signature-toolbar">
                <label className="secondary file-button">
                  Adicionar assinatura
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => adicionarAssinatura(e.target.files?.[0])} />
                </label>
              </div>
              <div className="signature-list-panel">
                {globaisForm.assinaturas.length === 0 ? (
                  <p className="muted chip-empty">Nenhuma assinatura cadastrada.</p>
                ) : (
                  <div className="signature-list">
                    {globaisForm.assinaturas.map((assinatura, index) => (
                      <div className="signature-item compact-signature-item" key={assinatura.chave || index}>
                        {assinatura.url && <img src={assinaturaPreviewUrl(assinatura.url)} alt={`Assinatura de ${assinatura.nome || "responsável"}`} />}
                        <Field label="Nome" value={assinatura.nome || ""} onChange={nome => updateAssinatura(index, { nome })} onBlur={salvarAssinaturaAtual} required />
                        <Field label="Cargo" value={assinatura.cargo || ""} onChange={cargo => updateAssinatura(index, { cargo })} onBlur={salvarAssinaturaAtual} />
                        <button type="button" className="link" disabled={busy} onClick={() => removerAssinatura(index)}>Remover</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </section>
        </div>
      )}
    </Layout>
  );
}

import { useEffect, useMemo, useState } from "react";
import { api } from "../api";

function formatItem(item) {
  return `${item.lote} · ${Number(item.quantidade).toLocaleString("pt-BR")} ${item.unidade} · ${item.produto}`;
}

export function StockLotPicker({ onPick }) {
  const [itens, setItens] = useState([]);
  const [termo, setTermo] = useState("");
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    let alive = true;
    api.listarEstoqueDisponivel()
      .then((data) => {
        if (!alive) return;
        setItens(data.itens || []);
        setErro("");
      })
      .catch((error) => {
        if (!alive) return;
        setItens([]);
        setErro(error.message);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filtrados = useMemo(() => {
    const q = termo.trim().toLowerCase();
    if (!q) return itens.slice(0, 12);
    return itens
      .filter((item) =>
        item.lote.toLowerCase().includes(q)
        || item.produto.toLowerCase().includes(q))
      .slice(0, 12);
  }, [itens, termo]);

  if (!itens.length && !erro) {
    return (
      <p className="stock-picker-hint muted">
        Nenhum lote disponível no estoque Galpex (ou integração não configurada).
      </p>
    );
  }

  return (
    <div className="stock-picker">
      <button type="button" className="link" onClick={() => setAberto((value) => !value)}>
        {aberto ? "Ocultar estoque" : "Selecionar do estoque"}
      </button>
      {aberto && (
        <div className="stock-picker-panel">
          <input
            value={termo}
            onChange={(event) => setTermo(event.target.value)}
            placeholder="Buscar lote ou produto"
          />
          {erro && <p className="error">{erro}</p>}
          <ul>
            {filtrados.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPick?.(item);
                    setAberto(false);
                    setTermo("");
                  }}
                >
                  {formatItem(item)}
                </button>
              </li>
            ))}
            {!filtrados.length && <li className="muted">Nenhum resultado.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

import { useRef, useState } from "react";
import { IMAGE_ACCEPT, coletarImagensDeEntrada } from "../utils/imageFiles";

export function ImageDropzone({
  title = "Adicionar fotos",
  hint = "Arraste fotos ou um ZIP · JPG, PNG ou WebP · otimizado automaticamente · máx. 10 MB",
  multiple = true,
  className = "",
  onFiles,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const dragDepth = useRef(0);

  const entregarArquivos = async (lista) => {
    setErro("");
    setBusy(true);
    try {
      const arquivos = await coletarImagensDeEntrada(lista);
      if (!arquivos.length) {
        setErro("Nenhuma imagem válida encontrada (JPG, PNG, WebP ou ZIP com essas fotos).");
        return;
      }
      onFiles?.(multiple ? arquivos : arquivos.slice(0, 1));
    } catch {
      setErro("Não foi possível ler o arquivo. Confira se o ZIP está íntegro.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="image-dropzone-wrap">
      <label
        className={`dropzone image-dropzone ${dragging ? "is-dragover" : ""} ${busy ? "is-busy" : ""} ${className}`.trim()}
        onDragEnter={(event) => {
          event.preventDefault();
          event.stopPropagation();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.stopPropagation();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          event.stopPropagation();
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          dragDepth.current = 0;
          setDragging(false);
          entregarArquivos(event.dataTransfer.files);
          if (inputRef.current) inputRef.current.value = "";
        }}
      >
        <b>
          {busy
            ? "Lendo arquivos…"
            : dragging
              ? "Solte as fotos ou o ZIP aqui"
              : title}
        </b>
        <span>{hint}</span>
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          multiple={multiple}
          disabled={busy}
          onChange={(event) => {
            entregarArquivos(event.target.files);
            event.target.value = "";
          }}
        />
      </label>
      {erro && <p className="error image-dropzone-error">{erro}</p>}
    </div>
  );
}

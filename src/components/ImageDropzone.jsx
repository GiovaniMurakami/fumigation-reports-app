import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "../lib/cn";
import { ERROR_TEXT_CLASS, HINT_CLASS } from "../styles/uiClasses";
import { coletarImagensDeEntrada, filtrarArquivosImagem, IMAGE_ACCEPT } from "../utils/imageFiles";
import { ehArquivoZip } from "../utils/zipImages";
import { Spinner } from "./ui";

const DEFAULT_HINT = "Arraste fotos ou um ZIP · JPG, PNG ou WebP · otimizado automaticamente · máx. 10 MB";

/**
 * Drop area + file picker for evidence photos. Accepts JPG/PNG/WebP up to 10 MB
 * and ZIP files (images are extracted).
 * @param {object} props
 * @param {(files: File[]) => void} props.onFiles
 * @param {string} [props.title="Adicionar fotos"]
 * @param {string} [props.hint]
 * @param {boolean} [props.multiple=true]
 * @param {string} [props.accept] - input `accept` (defaults to images + ZIP)
 * @param {boolean} [props.disabled]
 * @param {string} [props.className]
 */
export function ImageDropzone({
  title = "Adicionar fotos",
  hint = DEFAULT_HINT,
  multiple = true,
  accept = IMAGE_ACCEPT,
  disabled = false,
  className,
  onFiles,
}) {
  const inputRef = useRef(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const inactive = disabled || busy;

  const entregarArquivos = async (lista) => {
    const entradas = Array.from(lista || []);
    if (!entradas.length) return;
    setErro("");
    setAviso("");
    setBusy(true);
    try {
      const soltos = entradas.filter((file) => !ehArquivoZip(file));
      const ignorados = soltos.length - filtrarArquivosImagem(soltos).length;
      const arquivos = await coletarImagensDeEntrada(entradas);
      if (!arquivos.length) {
        setErro("Nenhuma imagem válida encontrada (JPG, PNG, WebP ou ZIP com essas fotos).");
        return;
      }
      if (ignorados > 0) {
        setAviso(`${ignorados} ${ignorados === 1 ? "arquivo ignorado" : "arquivos ignorados"}: use JPG, PNG ou WebP de até 10 MB.`);
      }
      onFiles?.(multiple ? arquivos : arquivos.slice(0, 1));
    } catch {
      setErro("Não foi possível ler o arquivo. Confira se o ZIP está íntegro.");
    } finally {
      setBusy(false);
    }
  };

  const stop = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className={cn("grid gap-1.5", className)}>
      <label
        aria-disabled={inactive || undefined}
        className={cn(
          "grid cursor-pointer place-items-center gap-1.5 rounded-lg border-2 border-dashed px-5 py-7 text-center transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-standard)] motion-reduce:transition-none",
          "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-tint-ring",
          dragging ? "scale-[1.01] border-tint bg-tint-soft motion-reduce:scale-100" : "border-line bg-surface-muted hover:border-tint/60 hover:bg-tint-soft/50",
          inactive && "cursor-not-allowed opacity-60 hover:border-line hover:bg-surface-muted",
        )}
        onDragEnter={(event) => {
          stop(event);
          if (inactive) return;
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          stop(event);
          event.dataTransfer.dropEffect = inactive ? "none" : "copy";
        }}
        onDragLeave={(event) => {
          stop(event);
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          stop(event);
          dragDepth.current = 0;
          setDragging(false);
          if (inactive) return;
          entregarArquivos(event.dataTransfer.files);
          if (inputRef.current) inputRef.current.value = "";
        }}
      >
        <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-tint-soft text-tint">
          {busy ? <Spinner size="md" /> : <ImagePlus className="size-5" />}
        </span>
        <span className="text-[15px] font-semibold text-label">
          {busy ? "Lendo arquivos…" : dragging ? "Solte as fotos ou o ZIP aqui" : title}
        </span>
        <span className={cn(HINT_CLASS, "max-w-md")}>{hint}</span>
        <span aria-hidden="true" className="mt-1 text-sm font-semibold text-tint">Escolher arquivos</span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={inactive}
          className="sr-only"
          onChange={(event) => {
            entregarArquivos(event.target.files);
            event.target.value = "";
          }}
        />
      </label>
      {erro ? <p role="alert" className={ERROR_TEXT_CLASS}>{erro}</p> : null}
      {aviso ? <p role="status" className={HINT_CLASS}>{aviso}</p> : null}
    </div>
  );
}

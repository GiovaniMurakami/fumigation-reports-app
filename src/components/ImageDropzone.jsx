import { useRef, useState } from "react";
import {
  IMAGE_ACCEPT,
  filtrarArquivosImagem,
} from "../utils/imageFiles";

export function ImageDropzone({
  title = "Adicionar fotos",
  hint = "Arraste e solte ou clique · JPG, PNG ou WebP · otimizado automaticamente · máx. 10 MB",
  multiple = true,
  className = "",
  onFiles,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const entregarArquivos = (lista) => {
    const arquivos = filtrarArquivosImagem(lista);
    if (!arquivos.length) return;
    onFiles?.(multiple ? arquivos : arquivos.slice(0, 1));
  };

  return (
    <label
      className={`dropzone image-dropzone ${dragging ? "is-dragover" : ""} ${className}`.trim()}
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
      <b>{dragging ? "Solte as fotos aqui" : title}</b>
      <span>{hint}</span>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple={multiple}
        onChange={(event) => {
          entregarArquivos(event.target.files);
          event.target.value = "";
        }}
      />
    </label>
  );
}

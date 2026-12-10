import { useEffect, useMemo, useRef } from "react";
import { HINT_CLASS } from "../../../styles/uiClasses";
import { ImageDropzone } from "../../ImageDropzone";
import { fileKey, photoKey } from "./photoKeys";
import { SortablePhotoList } from "./SortablePhotoList";
import { UploadProgress, UploadStatus } from "./UploadProgress";

function FileThumb({ file, alt }) {
  const ref = useRef(null);
  useEffect(() => {
    if (typeof URL.createObjectURL !== "function" || !ref.current) return undefined;
    const url = URL.createObjectURL(file);
    ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={ref} alt={alt} className="size-full object-cover" />;
}

const fotoName = (foto, index) => foto?.nome || `Foto ${index + 1}`;

/**
 * Evidence photos editor: drop/pick new files (images or ZIP), reorder/remove
 * existing photos and new files, and follow the upload (`useUploadFotos` state).
 * @param {object} props
 * @param {Array<{ url: string, chave?: string, nome?: string }>} [props.existing] - stored photos (edit mode); omit to hide the list
 * @param {(fotos: object[]) => void} [props.onExistingChange]
 * @param {File[]} props.files - new files, in upload order
 * @param {(files: File[]) => void} props.onFilesChange
 * @param {{ items: object[], progress: object, isUploading: boolean, retryFailed: () => Promise<any> }} [props.uploadState]
 * @param {boolean} [props.disabled]
 * @param {string} [props.accept] - file input accept (defaults to JPG/PNG/WebP + ZIP)
 * @param {string} [props.title] - dropzone title
 */
export function EvidenceEditor({ existing, onExistingChange, files = [], onFilesChange, uploadState, disabled, accept, title }) {
  const hasExisting = Array.isArray(existing);
  const isUploading = Boolean(uploadState?.isUploading);
  const locked = disabled || isUploading;
  const uploadItems = useMemo(() => uploadState?.items ?? [], [uploadState?.items]);
  const statusByFile = useMemo(() => new Map(uploadItems.map((item) => [item.file, item])), [uploadItems]);
  const total = (hasExisting ? existing.length : 0) + files.length;

  return (
    <div className="grid gap-4">
      <ImageDropzone
        title={title ?? (hasExisting ? "Adicionar novas fotos" : "Adicionar fotos")}
        accept={accept}
        disabled={locked}
        onFiles={(added) => onFilesChange?.([...files, ...added])}
      />
      {total > 0 ? (
        <p className={HINT_CLASS}>
          {total} {total === 1 ? "foto" : "fotos"} no relatório · a ordem abaixo é a ordem no PDF.
        </p>
      ) : null}
      {hasExisting ? (
        <div className="grid gap-2">
          <h3 className="text-sm font-semibold text-label">Fotos atuais</h3>
          {existing.length ? (
            <SortablePhotoList
              label="Fotos atuais"
              items={existing}
              getKey={photoKey}
              getName={fotoName}
              renderThumb={(foto, index) => <img src={foto.url} alt={fotoName(foto, index)} loading="lazy" className="size-full object-cover" />}
              caption="Evidência atual"
              onChange={(next) => onExistingChange?.(next)}
              disabled={locked}
            />
          ) : (
            <p className={HINT_CLASS}>Nenhuma foto mantida no relatório.</p>
          )}
        </div>
      ) : null}
      {files.length ? (
        <div className="grid gap-2">
          {hasExisting ? <h3 className="text-sm font-semibold text-label">Novas fotos</h3> : null}
          <SortablePhotoList
            label={hasExisting ? "Novas fotos" : "Fotos selecionadas"}
            items={files}
            getKey={fileKey}
            getName={(file) => file.name}
            renderThumb={(file) => <FileThumb file={file} alt={`Miniatura de ${file.name}`} />}
            caption={hasExisting ? "Nova foto" : "Foto selecionada"}
            renderStatus={uploadItems.length ? (file) => {
              const item = statusByFile.get(file);
              return item ? <UploadStatus status={item.status} error={item.error} /> : (hasExisting ? "Nova foto" : "Foto selecionada");
            } : undefined}
            startIndex={hasExisting ? existing.length : 0}
            onChange={(next) => onFilesChange?.(next)}
            disabled={locked}
          />
        </div>
      ) : null}
      <UploadProgress
        items={uploadItems}
        progress={uploadState?.progress}
        isUploading={isUploading}
        onRetry={uploadState?.retryFailed}
        showFiles={false}
      />
    </div>
  );
}

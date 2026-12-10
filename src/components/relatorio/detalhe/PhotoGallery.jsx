import { ImageOff, Maximize2 } from "lucide-react";
import { cn } from "../../../lib/cn";
import { CARD_CLASS, FOCUS_RING, MUTED_TEXT_CLASS, SECTION_TITLE_CLASS } from "../../../styles/uiClasses";
import { photoKey } from "./reportDetailUtils";

/**
 * "Evidências fotográficas" grid. Each thumbnail is a button carrying
 * `data-photo-index` so the lightbox can return focus to it.
 * @param {{ fotos?: Array<{ url: string, nome?: string, chave?: string }>, onOpen: (index: number) => void }} props
 */
export function PhotoGallery({ fotos = [], onOpen }) {
  return (
    <section className={cn(CARD_CLASS, "mt-5 grid gap-4")} aria-labelledby="evidencias-titulo">
      <div className="flex items-center justify-between gap-3">
        <h2 id="evidencias-titulo" className={SECTION_TITLE_CLASS}>Evidências fotográficas</h2>
        {fotos.length ? (
          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-bold text-secondary-label">
            {fotos.length} {fotos.length === 1 ? "foto" : "fotos"}
          </span>
        ) : null}
      </div>
      {fotos.length ? (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {fotos.map((foto, index) => (
            <li key={photoKey(foto, index)}>
              <button
                type="button"
                data-photo-index={index}
                aria-label={`Ampliar foto ${index + 1} de ${fotos.length}${foto.nome ? `: ${foto.nome}` : ""}`}
                onClick={() => onOpen(index)}
                className={cn(
                  "group relative block aspect-[4/3] w-full overflow-hidden rounded-md border border-separator bg-surface-muted",
                  FOCUS_RING,
                )}
              >
                <img
                  src={foto.url}
                  alt={foto.nome || ""}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-300 ease-[var(--ease-standard)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  <Maximize2 className="size-3.5" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={cn(MUTED_TEXT_CLASS, "inline-flex items-center gap-2")}>
          <ImageOff aria-hidden="true" className="size-4" />
          Nenhuma foto anexada.
        </p>
      )}
    </section>
  );
}

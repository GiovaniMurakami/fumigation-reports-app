import * as RadixDialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef } from "react";
import { IconButton } from "../../ui";

const SWIPE_MIN_PX = 50;
const NAV_CLASS = "size-11! rounded-full! border-white/20! bg-black/40! text-white! backdrop-blur hover:bg-black/60!";

/**
 * Full-screen photo viewer (Radix Dialog): Esc closes, ←/→ navigate, horizontal
 * swipe on touch. On close, focus returns to the gallery thumbnail of the photo
 * being viewed (`[data-photo-index]`). `index` is kept while closing so the
 * image stays visible during the fade-out.
 * @param {object} props
 * @param {Array<{ url: string, nome?: string }>} props.fotos
 * @param {boolean} props.open
 * @param {number} props.index
 * @param {(index: number) => void} props.onIndexChange
 * @param {() => void} props.onClose
 */
export function PhotoLightbox({ fotos = [], open, index, onIndexChange, onClose }) {
  const touchStart = useRef(null);
  const total = fotos.length;
  const foto = fotos[index] || null;

  const go = (direction) => {
    if (total < 2) return;
    onIndexChange((index + direction + total) % total);
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    }
  };

  const onTouchStart = (event) => {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  };

  const onTouchEnd = (event) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  return (
    <RadixDialog.Root open={open && Boolean(foto)} onOpenChange={(next) => { if (!next) onClose(); }}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out motion-reduce:animate-none"
        />
        <RadixDialog.Content
          aria-describedby={undefined}
          onKeyDown={onKeyDown}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onCloseAutoFocus={(event) => {
            const target = document.querySelector(`[data-photo-index="${index}"]`);
            if (target) {
              event.preventDefault();
              target.focus();
            }
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[71] flex flex-col items-center justify-center gap-3 p-4 outline-none data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none sm:p-8"
        >
          <RadixDialog.Title className="sr-only">
            {foto?.nome || "Evidência fotográfica"} — foto {index + 1} de {total}
          </RadixDialog.Title>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3 text-white sm:p-4">
            <span aria-live="polite" className="rounded-full bg-black/40 px-3 py-1 text-sm font-semibold tabular-nums">
              {index + 1} / {total}
            </span>
            <span className="pointer-events-auto">
              <IconButton label="Fechar" tooltipSide="left" onClick={onClose} className={NAV_CLASS}>
                <X className="size-5" />
              </IconButton>
            </span>
          </div>
          {foto ? (
            <figure key={index} className="grid max-h-full max-w-full animate-fade-in justify-items-center gap-3 motion-reduce:animate-none">
              <img
                src={foto.url}
                alt={foto.nome || "Evidência fotográfica"}
                draggable={false}
                className="max-h-[calc(100dvh-140px)] max-w-[min(100%,1400px)] select-none rounded-md object-contain shadow-overlay"
              />
              {foto.nome ? <figcaption className="max-w-xl truncate text-center text-sm text-white/80">{foto.nome}</figcaption> : null}
            </figure>
          ) : null}
          {total > 1 ? (
            <>
              <span className="absolute left-2 top-1/2 -translate-y-1/2 sm:left-4">
                <IconButton label="Foto anterior" onClick={() => go(-1)} className={NAV_CLASS}>
                  <ChevronLeft className="size-6" />
                </IconButton>
              </span>
              <span className="absolute right-2 top-1/2 -translate-y-1/2 sm:right-4">
                <IconButton label="Próxima foto" onClick={() => go(1)} className={NAV_CLASS}>
                  <ChevronRight className="size-6" />
                </IconButton>
              </span>
            </>
          ) : null}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

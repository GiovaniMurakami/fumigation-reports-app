import { ArrowLeft } from "lucide-react";
import { cn } from "../../lib/cn";
import { EYEBROW_CLASS, LINK_CLASS, MUTED_TEXT_CLASS, PAGE_TITLE_CLASS } from "../../styles/uiClasses";

const WIDTH = {
  narrow: "max-w-3xl",
  default: "max-w-[1180px]",
  wide: "max-w-[1400px]",
};

/**
 * Page container (title, actions, back link, max width). Render it inside the app Layout.
 * @param {object} props
 * @param {React.ReactNode} [props.title] - h1
 * @param {React.ReactNode} [props.eyebrow]
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.actions] - right side of the header
 * @param {{ label: string, onClick: () => void }} [props.back] - back link above the header
 * @param {"narrow"|"default"|"wide"} [props.width="default"]
 * @param {string} [props.className]
 * @param {React.ReactNode} props.children
 */
export function PageShell({ title, eyebrow, description, actions, back, width = "default", className, children }) {
  return (
    <div className={cn("mx-auto w-full px-4 pb-16 sm:px-6", WIDTH[width] ?? WIDTH.default, className)}>
      {back ? (
        <button type="button" onClick={back.onClick} className={cn(LINK_CLASS, "mt-6 min-h-10 border-0 bg-transparent px-0")}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {back.label}
        </button>
      ) : null}
      {title || actions ? (
        <div className={cn("flex flex-col gap-4 pb-7 sm:flex-row sm:items-end sm:justify-between", back ? "pt-3" : "pt-10")}>
          <div className="grid min-w-0 gap-2">
            {eyebrow ? <p className={EYEBROW_CLASS}>{eyebrow}</p> : null}
            {title ? <h1 className={PAGE_TITLE_CLASS}>{title}</h1> : null}
            {description ? <p className={cn(MUTED_TEXT_CLASS, "max-w-2xl text-[15px] leading-relaxed")}>{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className="animate-fade-in motion-reduce:animate-none">{children}</div>
    </div>
  );
}

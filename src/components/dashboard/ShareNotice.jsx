import { MessageCircle } from "lucide-react";
import { cn } from "../../lib/cn";
import { BUTTON_BASE_CLASS, BUTTON_SIZE_CLASS, BUTTON_VARIANT_CLASS } from "../../styles/uiClasses";
import { InlineAlert } from "../ui";

/**
 * Result of the last package action. When the WhatsApp popup was blocked it
 * offers an "Abrir WhatsApp" link.
 * @param {{ notice: { message: string, tone?: "info"|"success"|"error", whatsappUrl?: string } | null }} props
 */
export function ShareNotice({ notice }) {
  if (!notice?.message) return null;
  return (
    <InlineAlert
      key={notice.message}
      tone={notice.tone || "info"}
      live
      action={notice.whatsappUrl ? (
        <a
          href={notice.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(BUTTON_BASE_CLASS, BUTTON_VARIANT_CLASS.whatsapp, BUTTON_SIZE_CLASS.sm, "no-underline")}
        >
          <MessageCircle aria-hidden="true" className="size-4" />
          Abrir WhatsApp
        </a>
      ) : null}
    >
      {notice.message}
    </InlineAlert>
  );
}

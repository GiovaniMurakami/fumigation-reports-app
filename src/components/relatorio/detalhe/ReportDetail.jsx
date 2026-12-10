import * as RadixCollapsible from "@radix-ui/react-collapsible";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MUTED_TEXT_CLASS } from "../../../styles/uiClasses";
import { InlineAlert } from "../../ui";
import { AerationDialog } from "./AerationDialog";
import { DeleteReportDialog } from "./DeleteReportDialog";
import { PhotoGallery } from "./PhotoGallery";
import { PhotoLightbox } from "./PhotoLightbox";
import { ReportActions } from "./ReportActions";
import { ReportFields } from "./ReportFields";
import { ReportHeader } from "./ReportHeader";
import { ShareLinkPanel } from "./ShareLinkPanel";

/**
 * Report detail body (internal and public views).
 * @param {object} props
 * @param {object} props.item - the report
 * @param {boolean} [props.shared] - public view via token (read-only, PDF only)
 * @param {string} [props.role] - signed-in user's role
 */
export function ReportDetail({ item, shared = false, role }) {
  const navigate = useNavigate();
  const canWrite = !shared && (role === "admin" || role === "funcionario");
  const canManage = !shared && role === "admin";
  const [error, setError] = useState("");
  const [exportingPdf, setExportingPdf] = useState(false);
  const [shareOpen, setShareOpen] = useState(() => Boolean(item.linkCompartilhamento));
  const [lightbox, setLightbox] = useState({ open: false, index: 0 });
  const [aerationOpen, setAerationOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function exportPdf() {
    setExportingPdf(true);
    setError("");
    try {
      const { baixarPdfRelatorio } = await import("../../../services/pdfRelatorio");
      await baixarPdfRelatorio(item);
    } catch {
      setError("Não foi possível gerar o PDF neste navegador.");
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <>
      <ReportHeader
        item={item}
        actions={(
          <ReportActions
            item={item}
            shared={shared}
            canWrite={canWrite}
            canManage={canManage}
            shareOpen={shareOpen}
            onToggleShare={() => setShareOpen((value) => !value)}
            onExportPdf={exportPdf}
            exportingPdf={exportingPdf}
            onEdit={() => navigate(`/relatorios/${encodeURIComponent(item.id)}/editar`)}
            onAeration={() => setAerationOpen(true)}
            onDelete={() => setDeleteOpen(true)}
          />
        )}
      />
      {error ? <InlineAlert tone="error" live className="mb-5">{error}</InlineAlert> : null}
      {canWrite ? (
        <RadixCollapsible.Root open={shareOpen} onOpenChange={setShareOpen}>
          <RadixCollapsible.Content
            id="painel-compartilhamento"
            className="overflow-hidden data-[state=open]:animate-collapsible-open data-[state=closed]:animate-collapsible-close motion-reduce:animate-none"
          >
            <div className="pb-5">
              <ShareLinkPanel item={item} />
            </div>
          </RadixCollapsible.Content>
        </RadixCollapsible.Root>
      ) : null}
      <ReportFields item={item} />
      <PhotoGallery fotos={item.fotos} onOpen={(index) => setLightbox({ open: true, index })} />
      <PhotoLightbox
        fotos={item.fotos}
        open={lightbox.open}
        index={lightbox.index}
        onIndexChange={(index) => setLightbox({ open: true, index })}
        onClose={() => setLightbox((current) => ({ ...current, open: false }))}
      />
      {canManage ? (
        <>
          <AerationDialog open={aerationOpen} onOpenChange={setAerationOpen} item={item} />
          <DeleteReportDialog open={deleteOpen} onOpenChange={setDeleteOpen} item={item} />
        </>
      ) : null}
      {shared ? (
        <p className={`${MUTED_TEXT_CLASS} mt-8 text-center`}>
          Relatório compartilhado por meio de link seguro da Bio Safe Pest.
        </p>
      ) : null}
    </>
  );
}

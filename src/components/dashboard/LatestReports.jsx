import { ReportSkeletonGrid } from "../ui";
import { ReportGrid } from "./ReportCard";
import { SectionHeader } from "./SectionHeader";

/**
 * "Últimos relatórios criados" block of the overview.
 * @param {{ items: object[], loading?: boolean }} props
 */
export function LatestReports({ items, loading }) {
  if (!loading && !items.length) return null;
  return (
    <section className="grid gap-4 pt-4">
      <SectionHeader title="Últimos relatórios criados" loading={loading} countText={`${items.length} mais recentes`} />
      {loading ? <ReportSkeletonGrid count={3} /> : <ReportGrid items={items} />}
    </section>
  );
}

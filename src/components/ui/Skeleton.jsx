import { cn } from "../../lib/cn";

const times = (count) => Array.from({ length: count }, (_, index) => index);

const SHIMMER =
  "block rounded-sm bg-[linear-gradient(90deg,var(--color-skel-base)_0%,var(--color-skel-highlight)_42%,var(--color-skel-base)_84%)] bg-[length:220%_100%] animate-shimmer motion-reduce:animate-none";

const CARD = "rounded-lg border border-separator bg-surface";

/**
 * Shimmering placeholder block (decorative, aria-hidden).
 * @param {{ className?: string, style?: React.CSSProperties }} props - size it with Tailwind (h-4 w-1/2…)
 */
export function Skeleton({ className, style }) {
  return <span aria-hidden="true" className={cn(SHIMMER, className)} style={style} />;
}

/** One text line. width: "xs"|"sm"|"md"|"lg"|"full". */
export function SkeletonLine({ width = "full", className }) {
  const widths = { xs: "w-16", sm: "w-1/3", md: "w-1/2", lg: "w-3/4", full: "w-full" };
  return <Skeleton className={cn("h-3.5", widths[width] ?? widths.full, className)} />;
}

/** Folder cards grid (Dashboard overview). */
export function FolderSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Carregando pastas">
      {times(count).map((index) => (
        <div key={index} className="grid gap-3">
          <div className="relative pt-3">
            <Skeleton className="absolute left-0 top-0 h-4 w-2/5 rounded-b-none rounded-t-md" />
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
          </div>
          <div className="grid gap-1.5 px-0.5">
            <SkeletonLine width="lg" />
            <SkeletonLine width="sm" className="h-3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Report cards grid. */
export function ReportSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Carregando relatórios">
      {times(count).map((index) => (
        <article key={index} className={cn(CARD, "overflow-hidden")}>
          <Skeleton className="h-40 w-full rounded-none" />
          <div className="grid gap-2.5 p-4">
            <Skeleton className="h-5 w-24 rounded-full" />
            <SkeletonLine width="lg" className="h-4" />
            <SkeletonLine />
            <SkeletonLine width="sm" />
          </div>
        </article>
      ))}
    </div>
  );
}

/** "Por dia" list rows. */
export function DailySkeletonList({ count = 4 }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Carregando relatórios por dia">
      {times(count).map((index) => (
        <section key={index} className={cn(CARD, "flex flex-wrap items-center justify-between gap-4 p-4")}>
          <div className="grid w-40 gap-2">
            <SkeletonLine width="md" className="w-28" />
            <SkeletonLine width="sm" className="w-20" />
          </div>
          <div className="flex flex-wrap gap-2">
            {times(3).map((tag) => <Skeleton key={tag} className="h-7 w-24 rounded-full" />)}
          </div>
        </section>
      ))}
    </div>
  );
}

/** "Semanal" list cards (first one expanded). */
export function WeeklySkeletonList({ count = 3 }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Carregando relatórios semanais">
      {times(count).map((index) => (
        <section key={index} className={cn(CARD, "grid gap-4 p-4")}>
          <div className="flex items-center justify-between gap-4">
            <div className="grid w-full max-w-xs gap-2">
              <SkeletonLine width="lg" className="h-4" />
              <SkeletonLine width="sm" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          {index === 0 ? (
            <div className="grid gap-3 border-t border-separator pt-4">
              <SkeletonLine width="md" />
              <div className="grid gap-2 rounded-md border border-separator p-3">
                <SkeletonLine width="md" />
                <SkeletonLine />
                <SkeletonLine width="sm" />
              </div>
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}

/** Report detail page. */
export function DetailSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Carregando relatório">
      <div className="flex flex-col justify-between gap-5 pt-10 sm:flex-row sm:items-center">
        <div className="grid gap-3">
          <div className="flex gap-2">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-9 w-72 max-w-full" />
          <SkeletonLine width="sm" className="w-48" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-32 rounded-md" />
          <Skeleton className="h-11 w-32 rounded-md" />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <section className={cn(CARD, "grid content-start gap-4 p-6")}>
          <SkeletonLine width="md" className="h-4" />
          <div className="grid gap-4">
            {times(6).map((index) => (
              <div key={index} className="grid gap-1.5">
                <SkeletonLine width="xs" className="h-2.5" />
                <SkeletonLine />
              </div>
            ))}
          </div>
        </section>
        <section className={cn(CARD, "grid content-start gap-4 p-6")}>
          <SkeletonLine width="md" className="h-4" />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {times(4).map((index) => <Skeleton key={index} className="h-44 w-full rounded-md" />)}
          </div>
        </section>
      </div>
    </div>
  );
}

/** Users admin (list + editor). */
export function UsersAdminSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(280px,0.9fr)_1.1fr]" aria-busy="true" aria-label="Carregando usuários">
      <section className={cn(CARD, "grid content-start gap-4 p-4")}>
        <Skeleton className="h-11 w-full rounded-md" />
        <div className="grid gap-3">
          <div className="flex items-center justify-between">
            <SkeletonLine width="md" className="w-32" />
            <Skeleton className="h-5 w-10 rounded-full" />
          </div>
          <div className="grid gap-2">
            {times(5).map((index) => (
              <div key={index} className="flex items-center gap-3 rounded-md border border-separator p-3">
                <Skeleton className="size-10 shrink-0 rounded-md" />
                <div className="grid flex-1 gap-1.5">
                  <SkeletonLine width="md" />
                  <SkeletonLine width="sm" className="h-3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className={cn(CARD, "grid content-start gap-4 p-6")}>
        <SkeletonLine width="lg" className="h-5" />
        <SkeletonLine />
        <div className="grid gap-3 sm:grid-cols-2">
          {times(4).map((index) => <Skeleton key={index} className="h-20 w-full rounded-md" />)}
        </div>
      </section>
    </div>
  );
}

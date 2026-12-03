const times = (count) => Array.from({ length: count }, (_, index) => index);

export function Skeleton({ className = "", style }) {
  return <span className={`skeleton ${className}`.trim()} style={style} aria-hidden="true" />;
}

export function FolderSkeletonGrid({ count = 6 }) {
  return (
    <div className="folder-grid" aria-busy="true" aria-label="Carregando pastas">
      {times(count).map((index) => (
        <div className="folder-card folder-card-skeleton" key={index}>
          <span className="folder-visual">
            <span className="folder-tab folder-tab-skeleton" />
            <span className="folder-body folder-body-skeleton">
              <span className="folder-preview">
                <Skeleton className="skeleton-folder-preview" />
              </span>
            </span>
          </span>
          <span className="folder-copy">
            <Skeleton className="skeleton-line skeleton-line-lg" />
            <Skeleton className="skeleton-line skeleton-line-sm" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function ReportSkeletonGrid({ count = 6 }) {
  return (
    <div className="report-grid" aria-busy="true" aria-label="Carregando relatórios">
      {times(count).map((index) => (
        <article className="report-card report-card-skeleton" key={index}>
          <Skeleton className="skeleton-report-media" />
          <div className="report-card-skeleton-copy">
            <Skeleton className="skeleton-pill" />
            <Skeleton className="skeleton-line skeleton-line-lg" />
            <Skeleton className="skeleton-line" />
            <Skeleton className="skeleton-line skeleton-line-sm" />
          </div>
        </article>
      ))}
    </div>
  );
}

export function DailySkeletonList({ count = 4 }) {
  return (
    <div className="daily-report-list" aria-busy="true" aria-label="Carregando relatórios por dia">
      {times(count).map((index) => (
        <section className="daily-report-row daily-report-row-skeleton" key={index}>
          <div className="daily-report-date">
            <Skeleton className="skeleton-line skeleton-line-md" />
            <Skeleton className="skeleton-line skeleton-line-sm" />
          </div>
          <div className="daily-report-tags">
            <Skeleton className="skeleton-tag" />
            <Skeleton className="skeleton-tag" />
            <Skeleton className="skeleton-tag" />
          </div>
        </section>
      ))}
    </div>
  );
}

export function WeeklySkeletonList({ count = 3 }) {
  return (
    <div className="weekly-report-list" aria-busy="true" aria-label="Carregando relatórios semanais">
      {times(count).map((index) => (
        <section className="weekly-report-card weekly-report-card-skeleton" key={index}>
          <div className="weekly-report-toggle">
            <div className="weekly-report-heading">
              <Skeleton className="skeleton-line skeleton-line-lg" />
              <Skeleton className="skeleton-line skeleton-line-sm" />
            </div>
            <Skeleton className="skeleton-pill skeleton-pill-sm" />
          </div>
          {index === 0 && (
            <div className="weekly-report-body">
              <div className="weekly-empresa">
                <Skeleton className="skeleton-line skeleton-line-md" />
                <div className="weekly-tipo-list">
                  <div className="weekly-tipo-card">
                    <Skeleton className="skeleton-line skeleton-line-md" />
                    <Skeleton className="skeleton-line" />
                    <Skeleton className="skeleton-line skeleton-line-sm" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="detail-skeleton" aria-busy="true" aria-label="Carregando relatório">
      <div className="detail-head">
        <div className="detail-skeleton-head-copy">
          <div className="lot-list">
            <Skeleton className="skeleton-pill" />
            <Skeleton className="skeleton-pill" />
          </div>
          <Skeleton className="skeleton-line skeleton-heading" />
          <Skeleton className="skeleton-line skeleton-line-sm" />
        </div>
        <div className="detail-skeleton-actions">
          <Skeleton className="skeleton-button" />
          <Skeleton className="skeleton-button" />
        </div>
      </div>
      <div className="detail-grid">
        <section className="detail-card detail-card-skeleton">
          <Skeleton className="skeleton-line skeleton-line-md" />
          <div className="detail-skeleton-fields">
            {times(6).map((index) => (
              <div key={index}>
                <Skeleton className="skeleton-line skeleton-line-xs" />
                <Skeleton className="skeleton-line" />
              </div>
            ))}
          </div>
        </section>
        <section className="detail-card detail-card-skeleton">
          <Skeleton className="skeleton-line skeleton-line-md" />
          <div className="detail-skeleton-photos">
            {times(4).map((index) => (
              <Skeleton className="skeleton-photo" key={index} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function UsersAdminSkeleton() {
  return (
    <div className="users-admin-layout" aria-busy="true" aria-label="Carregando usuários">
      <section className="users-admin-list-panel">
        <Skeleton className="skeleton-input" />
        <div className="users-group">
          <div className="users-group-head">
            <Skeleton className="skeleton-line skeleton-line-md" />
            <Skeleton className="skeleton-pill skeleton-pill-sm" />
          </div>
          <div className="users-list-stack">
            {times(5).map((index) => (
              <div className="users-list-item-skeleton" key={index}>
                <Skeleton className="skeleton-avatar" />
                <div>
                  <Skeleton className="skeleton-line skeleton-line-md" />
                  <Skeleton className="skeleton-line skeleton-line-sm" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="users-admin-editor users-admin-editor-skeleton">
        <Skeleton className="skeleton-line skeleton-line-lg" />
        <Skeleton className="skeleton-line" />
        <div className="users-editor-skeleton-fields">
          {times(4).map((index) => (
            <Skeleton className="skeleton-block" key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}

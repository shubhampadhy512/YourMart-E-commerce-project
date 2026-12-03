import "./Skeletons.css";

export function SkeletonBlock({ className = "" }) {
    return <span aria-hidden="true" className={`skeleton-shape ${className}`} />;
}

export function ProductGridSkeleton({
    sections = 1,
    cardsPerSection = 4,
    showPageHeading = false,
    showSectionHeading = true,
    label = "Loading products",
}) {
    return (
        <div className="skeleton-product-catalog" role="status" aria-label={label}>
            {showPageHeading && <SkeletonBlock className="skeleton-page-heading" />}
            {Array.from({ length: sections }, (_, sectionIndex) => (
                <section className="skeleton-product-section" key={sectionIndex}>
                    {showSectionHeading && (
                        <div className="skeleton-section-heading">
                            <SkeletonBlock className="skeleton-section-title" />
                            <SkeletonBlock className="skeleton-section-link" />
                        </div>
                    )}
                    <div className="products-grid">
                        {Array.from({ length: cardsPerSection }, (_, cardIndex) => (
                            <article className="item-card skeleton-product-card" key={cardIndex}>
                                <div className="item-image-container">
                                    <SkeletonBlock className="skeleton-product-image" />
                                </div>
                                <div className="item-info">
                                    <SkeletonBlock className="skeleton-product-name" />
                                    <SkeletonBlock className="skeleton-product-price" />
                                    <SkeletonBlock className="skeleton-product-category" />
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}

export function SkeletonList({
    count = 4,
    className = "",
    label = "Loading items",
    announce = true,
}) {
    return (
        <div
            className={`skeleton-list ${className}`}
            {...(announce ? { role: "status", "aria-label": label } : { "aria-hidden": "true" })}
        >
            {Array.from({ length: count }, (_, index) => (
                <div className="skeleton-list-row" key={index}>
                    <SkeletonBlock className="skeleton-list-avatar" />
                    <div className="skeleton-list-copy">
                        <SkeletonBlock className="skeleton-list-line is-long" />
                        <SkeletonBlock className="skeleton-list-line is-short" />
                    </div>
                    <SkeletonBlock className="skeleton-list-meta" />
                </div>
            ))}
        </div>
    );
}

export function SkeletonTable({ rows = 4, columns = 4, label = "Loading table" }) {
    return (
        <div className="skeleton-table" role="status" aria-label={label}>
            {Array.from({ length: rows }, (_, rowIndex) => (
                <div
                    className="skeleton-table-row"
                    key={rowIndex}
                    style={{ "--skeleton-columns": columns }}
                >
                    {Array.from({ length: columns }, (_, columnIndex) => (
                        <SkeletonBlock
                            className={`skeleton-table-cell skeleton-table-cell-${columnIndex + 1}`}
                            key={columnIndex}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}

export function AdminOverviewSkeleton({ reports = false }) {
    return (
        <div
            className="skeleton-admin-dashboard"
            role="status"
            aria-label={reports ? "Loading store reports" : "Loading store overview"}
        >
            {!reports && (
                <div className="admin-stat-grid skeleton-admin-stats">
                    {Array.from({ length: 4 }, (_, index) => (
                        <article className="admin-stat-card" key={index}>
                            <SkeletonBlock className="skeleton-admin-label" />
                            <SkeletonBlock className="skeleton-admin-value" />
                            <SkeletonBlock className="skeleton-admin-caption" />
                        </article>
                    ))}
                </div>
            )}
            {reports ? (
                <div className="admin-report-grid skeleton-admin-reports">
                    {Array.from({ length: 4 }, (_, index) => (
                        <section className="admin-card" key={index}>
                            <SkeletonBlock className="skeleton-admin-heading" />
                            <SkeletonList count={3} className="skeleton-admin-ranked-list" announce={false} />
                        </section>
                    ))}
                </div>
            ) : (
                <>
                    <section className="admin-card skeleton-admin-chart">
                        <SkeletonBlock className="skeleton-admin-heading" />
                        <SkeletonBlock className="skeleton-admin-chart-area" />
                    </section>
                    <section className="admin-card">
                        <SkeletonBlock className="skeleton-admin-heading" />
                        <SkeletonList count={3} className="skeleton-admin-orders" announce={false} />
                    </section>
                </>
            )}
        </div>
    );
}

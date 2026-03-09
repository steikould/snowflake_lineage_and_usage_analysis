import Link from "next/link";
import { DataProduct } from "@/lib/mock-data";

const statusStyles = {
  active: "bg-emerald-50 text-emerald-700",
  stale: "bg-amber-50 text-amber-700",
  deprecated: "bg-red-50 text-red-700",
};

// Mock lineage entries for static design
function getMockUpstream(product: DataProduct) {
  const upstreamNames = [
    "RAW_STRIPE_EVENTS",
    "STG_ORDERS",
    "DIM_CUSTOMERS",
    "STG_USERS",
    "INT_ORDER_ENRICHED",
    "RAW_SEGMENT_EVENTS",
  ];
  return upstreamNames.slice(0, product.upstreamCount).map((name, i) => ({
    name,
    database: name.startsWith("RAW_") ? "RAW" : name.startsWith("STG_") ? "STAGING" : "ANALYTICS",
    schema: "PUBLIC",
    id: `up-${i}`,
  }));
}

function getMockDownstream(product: DataProduct) {
  const downstreamNames = [
    "RPT_REVENUE",
    "RPT_DAILY_ACTIVE_USERS",
    "VW_EXEC_DASHBOARD",
    "AGG_WEEKLY_REVENUE",
    "ML_CHURN_FEATURES",
    "RPT_COHORT_RETENTION",
    "VW_FINANCE_SUMMARY",
    "AGG_CAMPAIGN_PERF",
  ];
  return downstreamNames.slice(0, product.downstreamCount).map((name, i) => ({
    name,
    database: "REPORTING",
    schema: "MARTS",
    id: `dn-${i}`,
  }));
}

function getMockRecentUsers() {
  return [
    { user: "alice@company.com", queries: 142, lastQuery: "2h ago" },
    { user: "bob@company.com", queries: 87, lastQuery: "5h ago" },
    { user: "data_pipeline_svc", queries: 312, lastQuery: "12m ago" },
    { user: "carol@company.com", queries: 23, lastQuery: "1d ago" },
  ];
}

export default function DetailDrawer({
  product,
  onClose,
}: {
  product: DataProduct | null;
  onClose: () => void;
}) {
  if (!product) return null;

  const upstream = getMockUpstream(product);
  const downstream = getMockDownstream(product);
  const recentUsers = getMockRecentUsers();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 h-full w-full max-w-lg bg-white shadow-2xl z-50 overflow-y-auto animate-slide-in">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-sm font-bold text-indigo-600">
              {product.type === "VIEW" ? "V" : "T"}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-gray-900 truncate">{product.name}</h2>
              <p className="text-xs text-gray-400">
                {product.database}.{product.schema}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Metadata Section */}
          <section>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Details
            </h3>
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <Row label="Status">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusStyles[product.status]}`}>
                  {product.status}
                </span>
              </Row>
              <Row label="Type">{product.type}</Row>
              <Row label="Owner">{product.owner}</Row>
              <Row label="Last Accessed">{product.lastAccessed}</Row>
              <Row label="Description">
                <span className="text-gray-600">{product.description}</span>
              </Row>
            </div>
          </section>

          {/* Usage Stats */}
          <section>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Usage
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <StatBox label="Queries (7d)" value={product.queryCount7d.toLocaleString()} />
              <StatBox label="Queries (30d)" value={product.queryCount30d.toLocaleString()} />
              <StatBox label="Unique Users" value={String(product.uniqueUsers)} />
            </div>
          </section>

          {/* Recent Users */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Top Users
              </h3>
              <Link
                href={`/data-product/${product.database}/${product.schema}?object=${product.name}&tab=usage`}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                View detailed usage &rarr;
              </Link>
            </div>
            <div className="bg-gray-50 rounded-xl divide-y divide-gray-200">
              {recentUsers.map((u) => (
                <div key={u.user} className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-xs font-medium text-gray-700">{u.user}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400">{u.queries} queries</span>
                    <span className="text-[10px] text-gray-300">{u.lastQuery}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Lineage: Upstream */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Upstream Dependencies ({upstream.length})
              </h3>
              <Link
                href={`/lineage/${product.database}/${product.schema}?object=${product.name}`}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                View full lineage &rarr;
              </Link>
            </div>
            {upstream.length > 0 ? (
              <div className="space-y-2">
                {upstream.map((dep) => (
                  <Link
                    key={dep.id}
                    href={`/lineage/${dep.database}/${dep.schema}?object=${dep.name}`}
                    className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-2.5 hover:bg-indigo-50 hover:border-indigo-200 border border-transparent transition-all group"
                  >
                    <svg className="w-4 h-4 text-gray-300 group-hover:text-indigo-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                    <div>
                      <div className="text-xs font-medium text-gray-700 group-hover:text-indigo-700">
                        {dep.name}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        {dep.database}.{dep.schema}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic">No upstream dependencies detected.</p>
            )}
          </section>

          {/* Lineage: Downstream */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Downstream Consumers ({downstream.length})
              </h3>
            </div>
            {downstream.length > 0 ? (
              <div className="space-y-2">
                {downstream.map((dep) => (
                  <Link
                    key={dep.id}
                    href={`/data-product/${dep.database}/${dep.schema}?object=${dep.name}`}
                    className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-2.5 hover:bg-indigo-50 hover:border-indigo-200 border border-transparent transition-all group"
                  >
                    <svg className="w-4 h-4 text-gray-300 group-hover:text-indigo-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                    <div>
                      <div className="text-xs font-medium text-gray-700 group-hover:text-indigo-700">
                        {dep.name}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        {dep.database}.{dep.schema}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic">No downstream consumers detected.</p>
            )}
          </section>

          {/* Tags */}
          {product.tags.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-3 py-1 rounded-lg bg-gray-100 text-gray-600 font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-xs text-gray-400 flex-shrink-0">{label}</span>
      <div className="text-xs text-gray-700 text-right">{children}</div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-3 text-center">
      <div className="text-lg font-bold text-gray-900">{value}</div>
      <div className="text-[10px] text-gray-400 mt-0.5">{label}</div>
    </div>
  );
}

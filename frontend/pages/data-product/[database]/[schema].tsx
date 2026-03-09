import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import Link from "next/link";
import { dataProducts } from "@/lib/mock-data";
import {
  getUsageTrend,
  getUserAccess,
  getLineageGraph,
  getQueryHeatmap,
  getComputeStats,
  formatBytes,
  formatDuration,
} from "@/lib/mock-detail-data";
import UsageDetail from "@/components/UsageDetail";
import LineageGraph from "@/components/LineageGraph";


type Tab = "usage" | "lineage";

export default function DataProductDetail() {
  const router = useRouter();
  const { database, schema, object, tab: tabParam } = router.query;
  const objectName = typeof object === "string" ? object : "";
  const [activeTab, setActiveTab] = useState<Tab>(tabParam === "lineage" ? "lineage" : "usage");

  const product = useMemo(() => {
    return dataProducts.find(
      (p) =>
        p.database === database &&
        p.schema === schema &&
        p.name === objectName
    );
  }, [database, schema, objectName]);

  const stats = useMemo(() => getComputeStats(objectName), [objectName]);
  const trend = useMemo(() => getUsageTrend(objectName), [objectName]);
  const users = useMemo(() => getUserAccess(objectName), [objectName]);
  const heatmap = useMemo(() => getQueryHeatmap(objectName), [objectName]);
  const lineage = useMemo(() => getLineageGraph(objectName), [objectName]);

  if (!router.isReady) return null;

  const effColor =
    stats.partitionEfficiency > 0.8 ? "text-emerald-600" :
    stats.partitionEfficiency > 0.6 ? "text-amber-600" : "text-red-600";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Nav */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                <svg className="w-4.5 h-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                </svg>
              </div>
              <div>
                <h1 className="text-sm font-bold text-gray-900">Snowflake Observatory</h1>
                <p className="text-[10px] text-gray-400">Lineage & Usage Analytics</p>
              </div>
            </Link>
          </div>
          <nav className="flex items-center gap-1.5 text-xs text-gray-400">
            <Link href="/" className="hover:text-indigo-600 transition-colors">Dashboard</Link>
            <span>/</span>
            <span>{database}</span>
            <span>/</span>
            <span>{schema}</span>
            <span>/</span>
            <span className="text-gray-700 font-medium">{objectName}</span>
          </nav>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
        {/* Object Header */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-lg font-bold ${
                product?.type === "TABLE"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                  : "bg-indigo-50 border-indigo-200 text-indigo-600"
              }`}>
                {product?.type === "TABLE" ? "T" : "V"}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{objectName}</h2>
                <p className="text-sm text-gray-400 mt-0.5">
                  {database}.{schema} {product ? `— owned by ${product.owner}` : ""}
                </p>
              </div>
            </div>
            {product?.tags && product.tags.length > 0 && (
              <div className="flex gap-2">
                {product.tags.map((tag) => (
                  <span key={tag} className="text-xs px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-500 font-medium">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Header compute stats */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4 pt-4 border-t border-gray-100">
            <HeaderStat label="Bytes Scanned (7d)" value={formatBytes(stats.totalBytesScanned7d)} />
            <HeaderStat label="Avg Execution" value={formatDuration(stats.avgExecutionTimeMs)} />
            <HeaderStat label="p95 Execution" value={formatDuration(stats.p95ExecutionTimeMs)} />
            <HeaderStat label="Partition Efficiency" value={`${(stats.partitionEfficiency * 100).toFixed(0)}%`} valueClass={effColor} />
            <HeaderStat label="Spill to Disk" value={`${stats.spillToDiskPct}%`} valueClass={stats.spillToDiskPct > 10 ? "text-red-600" : stats.spillToDiskPct > 0 ? "text-amber-600" : "text-emerald-600"} />
            <HeaderStat label="Warehouse" value={stats.topWarehouseSize} />
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5 w-fit">
          {([
            { key: "usage" as Tab, label: "Usage Analytics" },
            { key: "lineage" as Tab, label: "Lineage" },
          ]).map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-5 py-2 text-sm font-medium rounded-md transition-all ${
                activeTab === t.key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "usage" && (
          <UsageDetail stats={stats} trend={trend} users={users} heatmap={heatmap} />
        )}

        {activeTab === "lineage" && (
          <LineageGraph
            nodes={lineage.nodes}
            edges={lineage.edges}
            currentObject={objectName}
            onNodeClick={(node) => {
              if (node.id !== objectName) {
                router.push(`/data-product/${node.database}/${node.schema}?object=${node.name}`);
              }
            }}
          />
        )}
      </main>
    </div>
  );
}

function HeaderStat({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div>
      <div className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">{label}</div>
      <div className={`text-lg font-bold mt-0.5 ${valueClass || "text-gray-900"}`}>{value}</div>
    </div>
  );
}

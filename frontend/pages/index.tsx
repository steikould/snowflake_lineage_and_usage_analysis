import { useState } from "react";
import KPIBar from "@/components/KPIBar";
import TrendCharts from "@/components/TrendCharts";
import DataProductGrid from "@/components/DataProductGrid";
import DetailDrawer from "@/components/DetailDrawer";
import ColumnImpactGlobal from "@/components/ColumnImpactGlobal";
import {
  kpis,
  queryVolumeTrend,
  uniqueUsersTrend,
  avgLatencyTrend,
  usageByDatabase,
  topObjects,
  dataProducts,
  DataProduct,
} from "@/lib/mock-data";

type GlobalTab = "overview" | "column-impact";

export default function Home() {
  const [selectedProduct, setSelectedProduct] = useState<DataProduct | null>(null);
  const [activeTab, setActiveTab] = useState<GlobalTab>("overview");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Nav */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                <svg className="w-4.5 h-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                </svg>
              </div>
              <div>
                <h1 className="text-sm font-bold text-gray-900">Snowflake Observatory</h1>
                <p className="text-[10px] text-gray-400">Lineage & Usage Analytics</p>
              </div>
            </div>
            {/* Global nav tabs */}
            <nav className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
              {([
                { key: "overview" as GlobalTab, label: "Overview" },
                { key: "column-impact" as GlobalTab, label: "Column Impact" },
              ]).map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-4 py-1.5 text-xs font-medium rounded-md transition-all ${
                    activeTab === t.key
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-gray-400">Last sync: 12 min ago</span>
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-6 py-6 space-y-8">
        {activeTab === "overview" && (
          <>
            {/* KPI Section */}
            <section>
              <KPIBar kpis={kpis} />
            </section>

            {/* Trend Charts */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-gray-900">Usage Trends</h2>
                <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
                  {["7d", "30d", "90d"].map((period) => (
                    <button
                      key={period}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                        period === "30d"
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>
              </div>
              <TrendCharts
                queryVolume={queryVolumeTrend}
                uniqueUsers={uniqueUsersTrend}
                avgLatency={avgLatencyTrend}
                databaseUsage={usageByDatabase}
                topObjects={topObjects}
              />
            </section>

            {/* Data Products */}
            <section>
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-gray-900">Data Products</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Click any card to view lineage, usage details, and downstream impact.
                </p>
              </div>
              <DataProductGrid
                products={dataProducts}
                onSelectProduct={setSelectedProduct}
              />
            </section>
          </>
        )}

        {activeTab === "column-impact" && (
          <ColumnImpactGlobal />
        )}
      </main>

      {/* Detail Drawer */}
      <DetailDrawer product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
}

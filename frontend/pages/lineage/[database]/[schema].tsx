import { useRouter } from "next/router";
import { useMemo } from "react";
import Link from "next/link";
import { getLineageGraph } from "@/lib/mock-detail-data";
import LineageGraph from "@/components/LineageGraph";

export default function LineagePage() {
  const router = useRouter();
  const { database, schema, object } = router.query;
  const objectName = typeof object === "string" ? object : "";

  const lineage = useMemo(() => getLineageGraph(objectName), [objectName]);

  if (!router.isReady) return null;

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
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-gray-400">
            <Link href="/" className="hover:text-indigo-600 transition-colors">Dashboard</Link>
            <span>/</span>
            <span>Lineage</span>
            <span>/</span>
            <span className="text-gray-700 font-medium">{objectName}</span>
          </nav>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Lineage: {objectName}</h2>
            <p className="text-sm text-gray-400 mt-0.5">
              {database}.{schema} — {lineage.nodes.length} objects, {lineage.edges.length} relationships
            </p>
          </div>
          <Link
            href={`/data-product/${database}/${schema}?object=${objectName}&tab=usage`}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-4 py-2 transition-colors"
          >
            View usage details &rarr;
          </Link>
        </div>

        {/* Full lineage graph */}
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

        {/* Node list */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Upstream */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">
              Upstream Dependencies ({lineage.nodes.filter((n) => n.level < 0).length})
            </h3>
            <div className="space-y-2">
              {lineage.nodes
                .filter((n) => n.level < 0)
                .map((node) => (
                  <Link
                    key={node.id}
                    href={`/data-product/${node.database}/${node.schema}?object=${node.name}`}
                    className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-2.5 hover:bg-indigo-50 border border-transparent hover:border-indigo-200 transition-all group"
                  >
                    <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold ${
                      node.type === "SOURCE"
                        ? "bg-amber-50 text-amber-600"
                        : "bg-sky-50 text-sky-600"
                    }`}>
                      {node.type === "SOURCE" ? "S" : "V"}
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-700 group-hover:text-indigo-700">{node.name}</div>
                      <div className="text-[10px] text-gray-400">{node.database}.{node.schema}</div>
                    </div>
                  </Link>
                ))}
              {lineage.nodes.filter((n) => n.level < 0).length === 0 && (
                <p className="text-xs text-gray-400 italic">No upstream dependencies.</p>
              )}
            </div>
          </div>

          {/* Downstream */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">
              Downstream Consumers ({lineage.nodes.filter((n) => n.level > 0).length})
            </h3>
            <div className="space-y-2">
              {lineage.nodes
                .filter((n) => n.level > 0)
                .map((node) => (
                  <Link
                    key={node.id}
                    href={`/data-product/${node.database}/${node.schema}?object=${node.name}`}
                    className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-2.5 hover:bg-indigo-50 border border-transparent hover:border-indigo-200 transition-all group"
                  >
                    <div className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold bg-pink-50 text-pink-600">
                      V
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-700 group-hover:text-indigo-700">{node.name}</div>
                      <div className="text-[10px] text-gray-400">{node.database}.{node.schema}</div>
                    </div>
                  </Link>
                ))}
              {lineage.nodes.filter((n) => n.level > 0).length === 0 && (
                <p className="text-xs text-gray-400 italic">No downstream consumers.</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

import { useState } from "react";
import { DataProduct, getFreshnessLevel, formatFreshness, freshnessStyles } from "@/lib/mock-data";

const typeStyles = {
  VIEW: "bg-indigo-50 border-indigo-200 text-indigo-600",
  TABLE: "bg-emerald-50 border-emerald-200 text-emerald-600",
};

export default function DataProductCard({
  product,
  onDrawerOpen,
}: {
  product: DataProduct;
  onDrawerOpen: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const freshness = getFreshnessLevel(product.freshnessMinutes, product.refreshFrequency);
  const fStyle = freshnessStyles[freshness];

  return (
    <div className="bg-white rounded-xl border border-gray-200 transition-all hover:shadow-md hover:border-gray-300">
      {/* Compact header — always visible */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div
          className={`flex-shrink-0 w-7 h-7 rounded-md border flex items-center justify-center text-[10px] font-bold ${typeStyles[product.type]}`}
        >
          {product.type === "VIEW" ? "V" : "T"}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-gray-900 truncate">{product.name}</h3>
          <p className="text-[10px] text-gray-400">
            {product.database}.{product.schema}
          </p>
        </div>
        {/* Freshness badge */}
        <span
          className={`flex-shrink-0 inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${fStyle.bg} ${fStyle.text} ${fStyle.border}`}
          title={`Last refreshed ${formatFreshness(product.freshnessMinutes)} — expected ${product.refreshFrequency}`}
        >
          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {fStyle.label}
        </span>
        <div className="flex items-center gap-2 text-[11px] text-gray-400 flex-shrink-0">
          <span>{product.queryCount7d.toLocaleString()} queries</span>
          <span className="text-gray-200">|</span>
          <span>{product.uniqueUsers} users</span>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex-shrink-0 p-1.5 rounded-md hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
          title={expanded ? "Collapse" : "Expand"}
        >
          <svg
            className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="px-4 pb-4 pt-1 border-t border-gray-100 space-y-3">
          {/* Freshness detail */}
          <div className="flex items-center gap-4 text-xs">
            <span className="text-gray-400">Last refreshed: <span className="text-gray-600 font-medium">{formatFreshness(product.freshnessMinutes)}</span></span>
            <span className="text-gray-400">Refresh cadence: <span className="text-gray-600 font-medium">{product.refreshFrequency}</span></span>
          </div>

          {/* Description */}
          <p className="text-xs text-gray-500 leading-relaxed">{product.description}</p>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-3">
            <MiniStat label="Queries (7d)" value={product.queryCount7d.toLocaleString()} />
            <MiniStat label="Queries (30d)" value={product.queryCount30d.toLocaleString()} />
            <MiniStat label="Users" value={String(product.uniqueUsers)} />
            <MiniStat label="Owner" value={product.owner.replace(/_/g, " ")} />
          </div>

          {/* Lineage stats */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              <span>{product.upstreamCount} upstream</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8V20m0 0l4-4m-4 4l-4-4M7 4v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              <span>{product.downstreamCount} downstream</span>
            </div>
          </div>

          {/* Tags */}
          {product.tags.length > 0 && (
            <div className="flex gap-1.5">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-gray-100 text-gray-500 font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Open drawer button */}
          <button
            onClick={onDrawerOpen}
            className="w-full text-center text-xs font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg py-2 transition-colors"
          >
            View lineage & usage details &rarr;
          </button>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] text-gray-400">{label}</div>
      <div className="text-xs font-semibold text-gray-700 truncate" title={value}>
        {value}
      </div>
    </div>
  );
}

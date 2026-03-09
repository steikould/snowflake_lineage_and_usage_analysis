import { useState } from "react";
import { KPI } from "@/lib/mock-data";

function ChangeIndicator({ change }: { change: number }) {
  if (change === 0) return null;
  const isPositive = change > 0;
  return (
    <span className={`text-xs font-medium ${isPositive ? "text-emerald-600" : "text-red-500"}`}>
      {isPositive ? "+" : ""}
      {change.toFixed(1)}%
    </span>
  );
}

function KPICard({ kpi }: { kpi: KPI }) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div
      className="relative group flex-1 min-w-[160px] bg-white rounded-xl border border-gray-200 px-5 py-4 cursor-default transition-all hover:shadow-md hover:border-indigo-200"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          {kpi.label}
        </span>
        <ChangeIndicator change={kpi.change} />
      </div>
      <div className="text-2xl font-bold text-gray-900 tracking-tight">{kpi.value}</div>
      <div className="text-xs text-gray-400 mt-0.5">{kpi.changeLabel}</div>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-80 bg-gray-900 text-white rounded-lg shadow-xl p-4 text-sm pointer-events-none">
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-gray-900 rotate-45" />
          <p className="text-gray-200 mb-3">{kpi.description}</p>
          <div className="bg-gray-800 rounded-md px-3 py-2">
            <span className="text-[10px] uppercase tracking-wider text-gray-400 block mb-1">Calculation</span>
            <code className="text-xs text-indigo-300 break-all">{kpi.calculation}</code>
          </div>
        </div>
      )}
    </div>
  );
}

export default function KPIBar({ kpis }: { kpis: KPI[] }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {kpis.map((kpi) => (
        <KPICard key={kpi.id} kpi={kpi} />
      ))}
    </div>
  );
}

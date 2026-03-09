import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  UsageTrendPoint,
  UserAccess,
  QueryPattern,
  ComputeStats,
  formatBytes,
  formatDuration,
} from "@/lib/mock-detail-data";

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// --- Compute KPI Cards ---

function ComputeKPIs({ stats }: { stats: ComputeStats }) {
  const efficiencyColor =
    stats.partitionEfficiency > 0.8 ? "text-emerald-600" :
    stats.partitionEfficiency > 0.6 ? "text-amber-600" : "text-red-600";
  const spillColor = stats.spillToDiskPct > 10 ? "text-red-600" : stats.spillToDiskPct > 0 ? "text-amber-600" : "text-emerald-600";

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
      <KPICard label="Bytes Scanned (7d)" value={formatBytes(stats.totalBytesScanned7d)} subtitle={`${formatBytes(stats.avgBytesPerQuery)} avg/query`} />
      <KPICard label="Avg Execution Time" value={formatDuration(stats.avgExecutionTimeMs)} subtitle={`p95: ${formatDuration(stats.p95ExecutionTimeMs)}`} />
      <KPICard
        label="Partition Efficiency"
        value={`${(stats.partitionEfficiency * 100).toFixed(0)}%`}
        subtitle="scanned / total"
        valueClass={efficiencyColor}
      />
      <KPICard
        label="Spill to Disk"
        value={`${stats.spillToDiskPct}%`}
        subtitle={stats.spillToRemotePct > 0 ? `${stats.spillToRemotePct}% remote` : "No remote spill"}
        valueClass={spillColor}
      />
      <KPICard label="Warehouse" value={stats.topWarehouseSize} subtitle="Most used size" />
      <KPICard label="Queries (7d / 30d)" value={stats.totalQueries7d.toLocaleString()} subtitle={`${stats.totalQueries30d.toLocaleString()} (30d)`} />
    </div>
  );
}

function KPICard({ label, value, subtitle, valueClass }: { label: string; value: string; subtitle: string; valueClass?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">{label}</div>
      <div className={`text-xl font-bold mt-1 ${valueClass || "text-gray-900"}`}>{value}</div>
      <div className="text-[10px] text-gray-400 mt-0.5">{subtitle}</div>
    </div>
  );
}

// --- Trend Charts ---

function QueryAndBytesTrend({ data }: { data: UsageTrendPoint[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-1">Query Volume & Bytes Scanned</h3>
      <p className="text-xs text-gray-400 mb-4">Last 30 days — queries (left axis), bytes scanned in GB (right axis)</p>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="grad-queries" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="grad-bytes" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={6} />
          <YAxis yAxisId="queries" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="bytes" orientation="right" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} unit=" GB" />
          <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "8px", color: "#fff", fontSize: "12px" }} labelFormatter={formatDate} />
          <Area yAxisId="queries" type="monotone" dataKey="queries" stroke="#6366f1" strokeWidth={2} fill="url(#grad-queries)" name="Queries" />
          <Area yAxisId="bytes" type="monotone" dataKey="bytesScannedGB" stroke="#f59e0b" strokeWidth={2} fill="url(#grad-bytes)" name="Bytes Scanned (GB)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function ExecutionTimeTrend({ data }: { data: UsageTrendPoint[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-1">Avg Execution Time</h3>
      <p className="text-xs text-gray-400 mb-4">Last 30 days — milliseconds per query</p>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="grad-exec" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={6} />
          <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${v}ms`} />
          <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "8px", color: "#fff", fontSize: "12px" }} labelFormatter={formatDate} formatter={(v: number) => [`${formatDuration(v)}`, "Avg Execution"]} />
          <Area type="monotone" dataKey="avgExecutionMs" stroke="#06b6d4" strokeWidth={2} fill="url(#grad-exec)" name="Avg Execution" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// --- Heatmap ---

function QueryHeatmap({ data }: { data: QueryPattern[] }) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const maxCount = Math.max(...data.map((d) => d.count));

  function getColor(count: number) {
    const intensity = count / maxCount;
    if (intensity < 0.15) return "bg-gray-100";
    if (intensity < 0.35) return "bg-indigo-100";
    if (intensity < 0.55) return "bg-indigo-200";
    if (intensity < 0.75) return "bg-indigo-300";
    return "bg-indigo-500";
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-1">Query Activity Heatmap</h3>
      <p className="text-xs text-gray-400 mb-4">Queries by hour and day of week</p>
      <div className="overflow-x-auto">
        <div className="min-w-[500px]">
          <div className="flex items-center gap-0.5 mb-1 ml-10">
            {Array.from({ length: 24 }, (_, i) => (
              <div key={i} className="flex-1 text-center text-[9px] text-gray-400">
                {i % 3 === 0 ? `${i}` : ""}
              </div>
            ))}
          </div>
          {days.map((day) => {
            const dayData = data.filter((d) => d.dayOfWeek === day);
            return (
              <div key={day} className="flex items-center gap-0.5 mb-0.5">
                <span className="text-[10px] text-gray-400 w-9 text-right mr-1">{day}</span>
                {dayData.map((cell) => (
                  <div
                    key={`${day}-${cell.hour}`}
                    className={`flex-1 h-5 rounded-sm ${getColor(cell.count)} transition-colors`}
                    title={`${day} ${cell.hour}:00 — ${cell.count} queries`}
                  />
                ))}
              </div>
            );
          })}
          <div className="flex items-center gap-2 mt-3 ml-10">
            <span className="text-[10px] text-gray-400">Less</span>
            {["bg-gray-100", "bg-indigo-100", "bg-indigo-200", "bg-indigo-300", "bg-indigo-500"].map((c) => (
              <div key={c} className={`w-4 h-4 rounded-sm ${c}`} />
            ))}
            <span className="text-[10px] text-gray-400">More</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- User Access Table ---

function UserAccessTable({ users }: { users: UserAccess[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-1">User Access</h3>
      <p className="text-xs text-gray-400 mb-4">Who is querying this object and their compute footprint</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left py-2 px-3 text-gray-400 font-medium">User</th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">Role</th>
              <th className="text-right py-2 px-3 text-gray-400 font-medium">Queries</th>
              <th className="text-right py-2 px-3 text-gray-400 font-medium">Bytes Scanned</th>
              <th className="text-right py-2 px-3 text-gray-400 font-medium">Avg Execution</th>
              <th className="text-right py-2 px-3 text-gray-400 font-medium">Last Query</th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">Top Operations</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.user} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="py-2.5 px-3 font-medium text-gray-700">{u.user}</td>
                <td className="py-2.5 px-3">
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                    u.role === "SERVICE_ACCOUNT"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-gray-100 text-gray-600"
                  }`}>
                    {u.role}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right text-gray-700 font-medium">{u.queryCount}</td>
                <td className="py-2.5 px-3 text-right text-gray-700">{formatBytes(u.bytesScanned)}</td>
                <td className="py-2.5 px-3 text-right text-gray-500">{formatDuration(u.avgExecutionMs)}</td>
                <td className="py-2.5 px-3 text-right text-gray-400">{u.lastQuery}</td>
                <td className="py-2.5 px-3">
                  <div className="flex gap-1">
                    {u.topOperations.map((op) => (
                      <span key={op} className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 font-mono">
                        {op}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Main Component ---

export default function UsageDetail({
  stats,
  trend,
  users,
  heatmap,
}: {
  stats: ComputeStats;
  trend: UsageTrendPoint[];
  users: UserAccess[];
  heatmap: QueryPattern[];
}) {
  return (
    <div className="space-y-5">
      <ComputeKPIs stats={stats} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <QueryAndBytesTrend data={trend} />
        <ExecutionTimeTrend data={trend} />
      </div>
      <QueryHeatmap data={heatmap} />
      <UserAccessTable users={users} />
    </div>
  );
}

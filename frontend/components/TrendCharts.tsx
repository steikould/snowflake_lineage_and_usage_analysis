import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import { TrendSeries, UsageByDatabase, TopObject } from "@/lib/mock-data";

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function AreaTrendChart({ series }: { series: TrendSeries }) {
  return (
    <ChartCard title={series.name} subtitle="Last 30 days">
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={series.data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id={`grad-${series.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={series.color} stopOpacity={0.2} />
              <stop offset="95%" stopColor={series.color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            interval={6}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1e293b",
              border: "none",
              borderRadius: "8px",
              color: "#fff",
              fontSize: "12px",
            }}
            labelFormatter={formatDate}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={series.color}
            strokeWidth={2}
            fill={`url(#grad-${series.id})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

function DatabaseBarChart({ data }: { data: UsageByDatabase[] }) {
  return (
    <ChartCard title="Queries by Database" subtitle="Last 7 days">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 4, bottom: 0, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={80}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1e293b",
              border: "none",
              borderRadius: "8px",
              color: "#fff",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="queries" radius={[0, 6, 6, 0]} barSize={20}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

function TopObjectsChart({ data }: { data: TopObject[] }) {
  return (
    <ChartCard title="Top Queried Objects" subtitle="Last 7 days">
      <div className="space-y-2.5">
        {data.map((obj, i) => {
          const maxQueries = data[0]?.queries ?? 1;
          const pct = (obj.queries / maxQueries) * 100;
          return (
            <div key={obj.name} className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-4 text-right">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-700 truncate">{obj.name}</span>
                  <span className="text-xs text-gray-400 ml-2 flex-shrink-0">
                    {obj.queries.toLocaleString()}
                  </span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}

export default function TrendCharts({
  queryVolume,
  uniqueUsers,
  avgLatency,
  databaseUsage,
  topObjects,
}: {
  queryVolume: TrendSeries;
  uniqueUsers: TrendSeries;
  avgLatency: TrendSeries;
  databaseUsage: UsageByDatabase[];
  topObjects: TopObject[];
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <AreaTrendChart series={queryVolume} />
      <AreaTrendChart series={uniqueUsers} />
      <AreaTrendChart series={avgLatency} />
      <DatabaseBarChart data={databaseUsage} />
      <TopObjectsChart data={topObjects} />
    </div>
  );
}

// Static mock data for the splash page design phase

// Seeded PRNG to avoid hydration mismatches (server vs client must produce same values)
let _seed = 42;
function seededRandom(): number {
  _seed = (_seed * 16807 + 0) % 2147483647;
  return (_seed - 1) / 2147483646;
}
function resetSeed() {
  _seed = 42;
}

export interface KPI {
  id: string;
  label: string;
  value: string;
  change: number; // percentage change
  changeLabel: string;
  description: string;
  calculation: string;
}

export interface TrendPoint {
  date: string;
  value: number;
}

export interface TrendSeries {
  id: string;
  name: string;
  data: TrendPoint[];
  color: string;
}

export interface DataProduct {
  id: string;
  name: string;
  database: string;
  schema: string;
  type: "VIEW" | "TABLE";
  description: string;
  owner: string;
  lastAccessed: string;
  queryCount7d: number;
  queryCount30d: number;
  uniqueUsers: number;
  upstreamCount: number;
  downstreamCount: number;
  tags: string[];
  status: "active" | "stale" | "deprecated";
  lastRefreshed: string; // ISO date of last INSERT/MERGE
  refreshFrequency: "hourly" | "daily" | "weekly" | "irregular" | "unknown";
  freshnessMinutes: number; // minutes since last refresh
}

// --- KPI Data ---

export const kpis: KPI[] = [
  {
    id: "total-objects",
    label: "Data Products",
    value: "52",
    change: 4.2,
    changeLabel: "vs last month",
    description: "Total views and tables tracked across all Snowflake databases.",
    calculation: "COUNT(DISTINCT object_name) from INFORMATION_SCHEMA.VIEWS + TABLES",
  },
  {
    id: "total-queries-24h",
    label: "Queries (24h)",
    value: "12,847",
    change: 11.3,
    changeLabel: "vs yesterday",
    description: "Total queries executed against tracked objects in the last 24 hours.",
    calculation: "COUNT(*) from QUERY_HISTORY WHERE start_time >= DATEADD(hour, -24, CURRENT_TIMESTAMP())",
  },
  {
    id: "active-users",
    label: "Active Users",
    value: "34",
    change: -2.9,
    changeLabel: "vs last week",
    description: "Distinct users who queried at least one tracked data product in the past 7 days.",
    calculation: "COUNT(DISTINCT user_name) from QUERY_HISTORY WHERE start_time >= DATEADD(day, -7, CURRENT_TIMESTAMP())",
  },
  {
    id: "avg-query-time",
    label: "Avg Query Time",
    value: "2.4s",
    change: -15.1,
    changeLabel: "vs last week",
    description: "Average execution time across all queries on tracked objects.",
    calculation: "AVG(execution_time) from QUERY_HISTORY WHERE start_time >= DATEADD(day, -7, CURRENT_TIMESTAMP())",
  },
  {
    id: "most-queried",
    label: "Most Queried",
    value: "RPT_REVENUE",
    change: 0,
    changeLabel: "1,204 queries this week",
    description: "The data product with the highest query count in the trailing 7 days.",
    calculation: "object_name with MAX(query_count) from QUERY_HISTORY GROUP BY object_name",
  },
  {
    id: "stale-objects",
    label: "Stale Objects",
    value: "3",
    change: 50.0,
    changeLabel: "vs last month",
    description: "Data products with zero queries in the last 30 days. Candidates for deprecation.",
    calculation: "COUNT(*) WHERE object NOT IN (SELECT DISTINCT object FROM QUERY_HISTORY WHERE start_time >= DATEADD(day, -30, NOW()))",
  },
];

// --- Trend Data ---

function generateTrend(days: number, baseValue: number, variance: number): TrendPoint[] {
  const points: TrendPoint[] = [];
  const now = new Date();
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const noise = (seededRandom() - 0.5) * variance;
    const trend = baseValue + (days - i) * (variance * 0.02);
    points.push({
      date: date.toISOString().split("T")[0] as string,
      value: Math.round(trend + noise),
    });
  }
  return points;
}

// Reset seed so module-level generation is deterministic across SSR and client
resetSeed();

export const queryVolumeTrend: TrendSeries = {
  id: "query-volume",
  name: "Daily Query Volume",
  data: generateTrend(30, 10000, 3000),
  color: "#6366f1",
};

export const uniqueUsersTrend: TrendSeries = {
  id: "unique-users",
  name: "Daily Unique Users",
  data: generateTrend(30, 30, 10),
  color: "#06b6d4",
};

export const avgLatencyTrend: TrendSeries = {
  id: "avg-latency",
  name: "Avg Query Latency (ms)",
  data: generateTrend(30, 2400, 800),
  color: "#f59e0b",
};

export interface UsageByDatabase {
  name: string;
  queries: number;
  fill: string;
}

export const usageByDatabase: UsageByDatabase[] = [
  { name: "ANALYTICS", queries: 5420, fill: "#6366f1" },
  { name: "REPORTING", queries: 3810, fill: "#06b6d4" },
  { name: "RAW", queries: 1920, fill: "#10b981" },
  { name: "STAGING", queries: 1105, fill: "#f59e0b" },
  { name: "SANDBOX", queries: 592, fill: "#ef4444" },
];

export interface TopObject {
  name: string;
  database: string;
  queries: number;
}

export const topObjects: TopObject[] = [
  { name: "RPT_REVENUE", database: "REPORTING", queries: 1204 },
  { name: "FCT_ORDERS", database: "ANALYTICS", queries: 1087 },
  { name: "DIM_CUSTOMERS", database: "ANALYTICS", queries: 943 },
  { name: "RPT_MARKETING_ATTR", database: "REPORTING", queries: 876 },
  { name: "STG_EVENTS", database: "STAGING", queries: 721 },
  { name: "FCT_SESSIONS", database: "ANALYTICS", queries: 698 },
  { name: "DIM_PRODUCTS", database: "ANALYTICS", queries: 654 },
  { name: "RPT_CHURN", database: "REPORTING", queries: 612 },
];

// --- Data Products ---

const databases = ["ANALYTICS", "REPORTING", "RAW", "STAGING"];
const schemas = ["PUBLIC", "CORE", "MARTS", "STAGING"];
const owners = ["DATA_ENGINEERING", "ANALYTICS_TEAM", "BI_TEAM", "ML_TEAM", "PLATFORM"];
const tagPool = ["pii", "revenue", "marketing", "finance", "product", "core", "experimental", "certified"];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(seededRandom() * arr.length)]!;
}

function generateDataProducts(): DataProduct[] {
  const names = [
    "RPT_REVENUE", "RPT_CHURN", "RPT_MARKETING_ATTR", "RPT_DAILY_ACTIVE_USERS",
    "RPT_COHORT_RETENTION", "RPT_FUNNEL_CONVERSION", "RPT_NPS_SCORES",
    "FCT_ORDERS", "FCT_SESSIONS", "FCT_PAYMENTS", "FCT_EVENTS", "FCT_SIGNUPS",
    "FCT_SUPPORT_TICKETS", "FCT_PAGE_VIEWS", "FCT_NOTIFICATIONS",
    "DIM_CUSTOMERS", "DIM_PRODUCTS", "DIM_CAMPAIGNS", "DIM_EMPLOYEES",
    "DIM_GEOGRAPHY", "DIM_DATE", "DIM_CHANNELS",
    "STG_EVENTS", "STG_ORDERS", "STG_PAYMENTS", "STG_USERS", "STG_PRODUCTS",
    "STG_CAMPAIGNS", "STG_SUPPORT",
    "INT_USER_FEATURES", "INT_ORDER_ENRICHED", "INT_SESSION_FACTS",
    "AGG_WEEKLY_REVENUE", "AGG_MONTHLY_USERS", "AGG_CAMPAIGN_PERF",
    "ML_CHURN_FEATURES", "ML_REC_SCORES", "ML_FORECAST_INPUT",
    "RAW_STRIPE_EVENTS", "RAW_SEGMENT_EVENTS", "RAW_SALESFORCE_CONTACTS",
    "RAW_HUBSPOT_DEALS", "RAW_GA_SESSIONS",
    "SNAP_INVENTORY", "SNAP_PRICING", "SNAP_USER_STATE",
    "MAP_PRODUCT_CATEGORY", "MAP_GEO_REGION", "MAP_CHANNEL_SOURCE",
    "VW_EXEC_DASHBOARD", "VW_FINANCE_SUMMARY", "VW_OPS_HEALTH",
  ];

  return names.map((name, i) => {
    const q30 = Math.floor(seededRandom() * 1500) + 50;
    const q7 = Math.floor(q30 * (0.2 + seededRandom() * 0.15));
    const isStale = q30 < 80;
    const daysAgo = isStale ? Math.floor(seededRandom() * 60) + 30 : Math.floor(seededRandom() * 5);
    const lastDate = new Date();
    lastDate.setDate(lastDate.getDate() - daysAgo);

    return {
      id: `dp-${i}`,
      name,
      database: name.startsWith("RAW_") ? "RAW" : name.startsWith("STG_") ? "STAGING" : pickRandom(["ANALYTICS", "REPORTING"]),
      schema: name.startsWith("RPT_") ? "MARTS" : name.startsWith("STG_") ? "STAGING" : pickRandom(schemas),
      type: seededRandom() > 0.3 ? "VIEW" : "TABLE",
      description: `${name.replace(/_/g, " ").toLowerCase()} — auto-generated description for design preview.`,
      owner: pickRandom(owners),
      lastAccessed: lastDate.toISOString().split("T")[0] as string,
      queryCount7d: q7,
      queryCount30d: q30,
      uniqueUsers: Math.floor(seededRandom() * 25) + 1,
      upstreamCount: Math.floor(seededRandom() * 6),
      downstreamCount: Math.floor(seededRandom() * 8),
      tags: Array.from(new Set([pickRandom(tagPool), pickRandom(tagPool)])),
      status: isStale ? "stale" : seededRandom() > 0.95 ? "deprecated" : "active",
      lastRefreshed: (() => {
        const r = new Date();
        const mins = name.startsWith("RAW_")
          ? Math.floor(seededRandom() * 120) // raw: 0-2h ago
          : name.startsWith("STG_")
          ? Math.floor(seededRandom() * 360) // staging: 0-6h ago
          : name.startsWith("RPT_")
          ? Math.floor(seededRandom() * 1440) // reports: 0-24h ago
          : Math.floor(seededRandom() * 4320); // others: 0-3d ago
        r.setMinutes(r.getMinutes() - mins);
        return r.toISOString();
      })(),
      refreshFrequency: (["hourly", "daily", "daily", "daily", "weekly", "irregular", "unknown"] as const)[
        Math.floor(seededRandom() * 7)
      ]!,
      freshnessMinutes: name.startsWith("RAW_")
        ? Math.floor(seededRandom() * 120)
        : name.startsWith("STG_")
        ? Math.floor(seededRandom() * 360)
        : name.startsWith("RPT_")
        ? Math.floor(seededRandom() * 1440)
        : Math.floor(seededRandom() * 4320),
    };
  });
}

export const dataProducts: DataProduct[] = generateDataProducts();

// Freshness helpers
export type FreshnessLevel = "fresh" | "aging" | "stale" | "critical";

export function getFreshnessLevel(minutes: number, frequency: string): FreshnessLevel {
  // Thresholds depend on expected refresh frequency
  if (frequency === "hourly") {
    if (minutes < 90) return "fresh";
    if (minutes < 180) return "aging";
    if (minutes < 360) return "stale";
    return "critical";
  }
  if (frequency === "daily") {
    if (minutes < 1500) return "fresh"; // <25h
    if (minutes < 2880) return "aging"; // <48h
    if (minutes < 4320) return "stale"; // <72h
    return "critical";
  }
  // weekly / irregular / unknown
  if (minutes < 10080) return "fresh"; // <7d
  if (minutes < 20160) return "aging"; // <14d
  if (minutes < 43200) return "stale"; // <30d
  return "critical";
}

export function formatFreshness(minutes: number): string {
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

export const freshnessStyles: Record<FreshnessLevel, { bg: string; text: string; border: string; label: string }> = {
  fresh: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", label: "Fresh" },
  aging: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", label: "Aging" },
  stale: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", label: "Stale" },
  critical: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200", label: "Critical" },
};

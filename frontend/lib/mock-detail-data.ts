// Mock data for the detailed data product and lineage pages

export interface UsageTrendPoint {
  date: string;
  queries: number;
  uniqueUsers: number;
  bytesScannedGB: number;
  avgExecutionMs: number;
}

export interface ComputeStats {
  totalQueries7d: number;
  totalQueries30d: number;
  uniqueUsers: number;
  totalBytesScanned7d: number; // in bytes
  avgExecutionTimeMs: number;
  p95ExecutionTimeMs: number;
  partitionEfficiency: number; // 0-1 ratio (scanned / total)
  spillToDiskPct: number; // % of queries that spilled
  spillToRemotePct: number; // % that spilled to remote
  topWarehouseSize: string;
  avgBytesPerQuery: number;
}

export interface UserAccess {
  user: string;
  role: string;
  queryCount: number;
  bytesScanned: number; // in bytes
  avgExecutionMs: number;
  lastQuery: string;
  topOperations: string[];
}

export interface LineageNode {
  id: string;
  name: string;
  database: string;
  schema: string;
  type: "VIEW" | "TABLE" | "SOURCE";
  level: number; // -N = upstream, 0 = current, +N = downstream
}

export interface LineageEdge {
  source: string;
  target: string;
}

export interface QueryPattern {
  hour: number;
  dayOfWeek: string;
  count: number;
}

// Deterministic seed for detail pages
let _dseed = 100;
function srand(): number {
  _dseed = (_dseed * 16807 + 0) % 2147483647;
  return (_dseed - 1) / 2147483646;
}

// --- Helpers ---

export function formatBytes(bytes: number): string {
  if (bytes >= 1e12) return `${(bytes / 1e12).toFixed(1)} TB`;
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(0)} KB`;
  return `${bytes} B`;
}

export function formatDuration(ms: number): string {
  if (ms >= 60000) return `${(ms / 60000).toFixed(1)}m`;
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

// --- Compute Stats ---

export function getComputeStats(objectName: string): ComputeStats {
  _dseed = objectName.length * 311 + 77;
  const totalQ7 = Math.round(100 + srand() * 1200);
  const avgExec = Math.round(500 + srand() * 8000);
  const bytesPerQuery = Math.round(5e7 + srand() * 5e9); // 50MB to 5GB per query
  return {
    totalQueries7d: totalQ7,
    totalQueries30d: Math.round(totalQ7 * (3.5 + srand())),
    uniqueUsers: Math.round(3 + srand() * 25),
    totalBytesScanned7d: totalQ7 * bytesPerQuery,
    avgExecutionTimeMs: avgExec,
    p95ExecutionTimeMs: Math.round(avgExec * (2.5 + srand() * 3)),
    partitionEfficiency: 0.4 + srand() * 0.55, // 40-95%
    spillToDiskPct: srand() > 0.6 ? Math.round(srand() * 25) : 0,
    spillToRemotePct: srand() > 0.85 ? Math.round(srand() * 8) : 0,
    topWarehouseSize: ["XS", "S", "M", "L", "XL"][Math.floor(srand() * 5)]!,
    avgBytesPerQuery: bytesPerQuery,
  };
}

// --- Usage Trend ---

export function getUsageTrend(objectName: string): UsageTrendPoint[] {
  _dseed = objectName.length * 137 + 100;
  const points: UsageTrendPoint[] = [];
  const now = new Date();
  for (let i = 30; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const queries = Math.round(40 + srand() * 200);
    points.push({
      date: d.toISOString().split("T")[0] as string,
      queries,
      uniqueUsers: Math.round(2 + srand() * 20),
      bytesScannedGB: parseFloat((queries * (0.05 + srand() * 2)).toFixed(2)),
      avgExecutionMs: Math.round(500 + srand() * 6000),
    });
  }
  return points;
}

// --- User Access ---

export function getUserAccess(objectName: string): UserAccess[] {
  _dseed = objectName.length * 251 + 50;
  const users = [
    { user: "alice@company.com", role: "ANALYST" },
    { user: "bob@company.com", role: "ANALYST" },
    { user: "data_pipeline_svc", role: "SERVICE_ACCOUNT" },
    { user: "carol@company.com", role: "DATA_ENGINEER" },
    { user: "dave@company.com", role: "BI_DEVELOPER" },
    { user: "etl_scheduler", role: "SERVICE_ACCOUNT" },
    { user: "frank@company.com", role: "DATA_SCIENTIST" },
    { user: "grace@company.com", role: "ANALYST" },
  ];

  const count = 4 + Math.floor(srand() * 5);
  return users.slice(0, count).map((u) => {
    const qc = Math.round(10 + srand() * 400);
    return {
      ...u,
      queryCount: qc,
      bytesScanned: Math.round(qc * (5e7 + srand() * 2e9)),
      avgExecutionMs: Math.round(300 + srand() * 7000),
      lastQuery: `${Math.floor(srand() * 48)}h ago`,
      topOperations: ["SELECT", srand() > 0.5 ? "JOIN" : "WHERE", srand() > 0.5 ? "GROUP BY" : "FILTER"]
        .slice(0, 2 + Math.floor(srand() * 2)),
    };
  });
}

// --- Lineage Graph ---

export function getLineageGraph(objectName: string): { nodes: LineageNode[]; edges: LineageEdge[] } {
  _dseed = objectName.length * 89 + 200;

  const upstreamSources: [string, string, string, "SOURCE"][] = [
    ["RAW_STRIPE_EVENTS", "RAW", "INGEST", "SOURCE"],
    ["RAW_SEGMENT_EVENTS", "RAW", "INGEST", "SOURCE"],
    ["RAW_SALESFORCE_CONTACTS", "RAW", "INGEST", "SOURCE"],
  ];
  const upstreamStaging: [string, string, string, "VIEW"][] = [
    ["STG_ORDERS", "STAGING", "STAGING", "VIEW"],
    ["STG_USERS", "STAGING", "STAGING", "VIEW"],
    ["STG_PAYMENTS", "STAGING", "STAGING", "VIEW"],
    ["STG_EVENTS", "STAGING", "STAGING", "VIEW"],
  ];
  const upstreamInt: [string, string, string, "VIEW"][] = [
    ["INT_ORDER_ENRICHED", "ANALYTICS", "CORE", "VIEW"],
    ["INT_USER_FEATURES", "ANALYTICS", "CORE", "VIEW"],
  ];
  const downstream: [string, string, string, "VIEW"][] = [
    ["RPT_REVENUE", "REPORTING", "MARTS", "VIEW"],
    ["RPT_DAILY_ACTIVE_USERS", "REPORTING", "MARTS", "VIEW"],
    ["VW_EXEC_DASHBOARD", "REPORTING", "MARTS", "VIEW"],
    ["AGG_WEEKLY_REVENUE", "ANALYTICS", "MARTS", "VIEW"],
    ["ML_CHURN_FEATURES", "ANALYTICS", "ML", "VIEW"],
    ["RPT_COHORT_RETENTION", "REPORTING", "MARTS", "VIEW"],
  ];

  const numSources = 1 + Math.floor(srand() * 3);
  const numStaging = 1 + Math.floor(srand() * 3);
  const numInt = Math.floor(srand() * 3);
  const numDown = 1 + Math.floor(srand() * 5);

  const nodes: LineageNode[] = [];
  const edges: LineageEdge[] = [];

  const pickedSources = upstreamSources.slice(0, numSources);
  pickedSources.forEach(([name, db, schema, type]) => {
    nodes.push({ id: name, name, database: db, schema, type, level: -3 });
  });

  const pickedStaging = upstreamStaging.slice(0, numStaging);
  pickedStaging.forEach(([name, db, schema, type]) => {
    nodes.push({ id: name, name, database: db, schema, type, level: -2 });
    const srcIdx = Math.floor(srand() * pickedSources.length);
    edges.push({ source: pickedSources[srcIdx]![0], target: name });
  });

  const pickedInt = upstreamInt.slice(0, numInt);
  pickedInt.forEach(([name, db, schema, type]) => {
    nodes.push({ id: name, name, database: db, schema, type, level: -1 });
    pickedStaging.forEach(([stgName]) => {
      if (srand() > 0.4) edges.push({ source: stgName, target: name });
    });
  });

  nodes.push({ id: objectName, name: objectName, database: "ANALYTICS", schema: "CORE", type: "VIEW", level: 0 });

  if (pickedInt.length > 0) {
    pickedInt.forEach(([name]) => edges.push({ source: name, target: objectName }));
  } else {
    pickedStaging.forEach(([name]) => edges.push({ source: name, target: objectName }));
  }

  const pickedDown = downstream.slice(0, numDown);
  pickedDown.forEach(([name, db, schema, type]) => {
    nodes.push({ id: name, name, database: db, schema, type, level: 1 });
    edges.push({ source: objectName, target: name });
  });

  return { nodes, edges };
}

// --- Query Heatmap ---

export function getQueryHeatmap(objectName: string): QueryPattern[] {
  _dseed = objectName.length * 173 + 300;
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const patterns: QueryPattern[] = [];
  for (const day of days) {
    for (let hour = 0; hour < 24; hour++) {
      const isWorkHour = hour >= 8 && hour <= 18;
      const isWeekday = !["Sat", "Sun"].includes(day);
      const base = isWorkHour && isWeekday ? 30 : 3;
      patterns.push({
        hour,
        dayOfWeek: day,
        count: Math.round(base + srand() * (isWorkHour && isWeekday ? 50 : 8)),
      });
    }
  }
  return patterns;
}

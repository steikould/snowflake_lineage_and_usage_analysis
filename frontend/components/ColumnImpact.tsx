import { useState } from "react";
import Link from "next/link";

export interface ColumnDef {
  name: string;
  dataType: string;
  nullable: boolean;
  description: string;
  sourceColumns: { object: string; column: string; database: string; schema: string }[];
  downstreamUsage: {
    object: string;
    database: string;
    schema: string;
    columns: string[]; // which downstream columns depend on this
    users: string[];
    queryCount7d: number;
  }[];
}

// Generate deterministic mock columns for any object
let _cseed = 0;
function crand(): number {
  _cseed = (_cseed * 16807 + 0) % 2147483647;
  return (_cseed - 1) / 2147483646;
}

const commonColumns: { name: string; type: string; desc: string }[] = [
  { name: "ID", type: "NUMBER(38,0)", desc: "Primary key identifier" },
  { name: "CREATED_AT", type: "TIMESTAMP_NTZ", desc: "Record creation timestamp" },
  { name: "UPDATED_AT", type: "TIMESTAMP_NTZ", desc: "Last update timestamp" },
  { name: "USER_ID", type: "NUMBER(38,0)", desc: "Foreign key to user dimension" },
  { name: "AMOUNT", type: "NUMBER(18,2)", desc: "Transaction amount in USD" },
  { name: "STATUS", type: "VARCHAR(50)", desc: "Current status of the record" },
  { name: "EMAIL", type: "VARCHAR(256)", desc: "User email address (PII)" },
  { name: "NAME", type: "VARCHAR(256)", desc: "Display name" },
  { name: "CATEGORY", type: "VARCHAR(100)", desc: "Classification category" },
  { name: "REGION", type: "VARCHAR(50)", desc: "Geographic region code" },
  { name: "REVENUE", type: "NUMBER(18,2)", desc: "Revenue attributed to this record" },
  { name: "COUNT", type: "NUMBER(38,0)", desc: "Aggregate count metric" },
  { name: "IS_ACTIVE", type: "BOOLEAN", desc: "Whether this record is currently active" },
  { name: "SOURCE_SYSTEM", type: "VARCHAR(50)", desc: "Originating system identifier" },
  { name: "DATE_KEY", type: "DATE", desc: "Date dimension key" },
];

const downstreamObjects = [
  { name: "RPT_REVENUE", db: "REPORTING", schema: "MARTS" },
  { name: "RPT_DAILY_ACTIVE_USERS", db: "REPORTING", schema: "MARTS" },
  { name: "VW_EXEC_DASHBOARD", db: "REPORTING", schema: "MARTS" },
  { name: "ML_CHURN_FEATURES", db: "ANALYTICS", schema: "ML" },
  { name: "AGG_WEEKLY_REVENUE", db: "ANALYTICS", schema: "MARTS" },
];

const sourceObjects = [
  { name: "RAW_STRIPE_EVENTS", db: "RAW", schema: "INGEST" },
  { name: "STG_ORDERS", db: "STAGING", schema: "STAGING" },
  { name: "STG_USERS", db: "STAGING", schema: "STAGING" },
  { name: "DIM_CUSTOMERS", db: "ANALYTICS", schema: "CORE" },
];

const userPool = ["alice@company.com", "bob@company.com", "data_pipeline_svc", "carol@company.com", "etl_scheduler", "dave@company.com"];

export function getColumns(objectName: string): ColumnDef[] {
  _cseed = objectName.length * 419 + 73;
  const numCols = 5 + Math.floor(crand() * 8);
  const picked = commonColumns.slice(0, numCols);

  return picked.map((col) => {
    const numSources = Math.floor(crand() * 3);
    const numDown = 1 + Math.floor(crand() * 4);
    const sources = sourceObjects.slice(0, numSources).map((s) => ({
      object: s.name,
      column: col.name,
      database: s.db,
      schema: s.schema,
    }));

    const downstream = downstreamObjects.slice(0, numDown).map((d) => {
      const numUsers = 1 + Math.floor(crand() * 4);
      return {
        object: d.name,
        database: d.db,
        schema: d.schema,
        columns: [col.name, crand() > 0.5 ? `DERIVED_${col.name}` : col.name].slice(0, 1 + Math.floor(crand() * 2)),
        users: userPool.slice(0, numUsers),
        queryCount7d: Math.round(10 + crand() * 300),
      };
    });

    return {
      name: col.name,
      dataType: col.type,
      nullable: crand() > 0.4,
      description: col.desc,
      sourceColumns: sources,
      downstreamUsage: downstream,
    };
  });
}

// --- Component ---

export default function ColumnImpact({ objectName }: { objectName: string }) {
  const columns = getColumns(objectName);
  const [selectedCol, setSelectedCol] = useState<string | null>(null);
  const [searchCol, setSearchCol] = useState("");

  const filteredCols = searchCol
    ? columns.filter((c) => c.name.toLowerCase().includes(searchCol.toLowerCase()))
    : columns;

  const selected = columns.find((c) => c.name === selectedCol);

  const totalImpacted = selected
    ? new Set(selected.downstreamUsage.flatMap((d) => d.users)).size
    : 0;

  return (
    <div className="space-y-5">
      {/* Intro */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-1">Column-Level Impact Analysis</h3>
        <p className="text-xs text-gray-400 leading-relaxed">
          Select a column to see who depends on it. Use this before making schema changes — renaming,
          dropping, or changing a column type will impact all downstream objects and users listed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Column list */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Columns ({columns.length})</h4>
          </div>
          <div className="relative mb-3">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Filter columns..."
              value={searchCol}
              onChange={(e) => setSearchCol(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-400"
            />
          </div>
          <div className="space-y-1 max-h-[400px] overflow-y-auto">
            {filteredCols.map((col) => {
              const impactCount = col.downstreamUsage.length;
              const isSelected = selectedCol === col.name;
              return (
                <button
                  key={col.name}
                  onClick={() => setSelectedCol(isSelected ? null : col.name)}
                  className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all text-xs ${
                    isSelected
                      ? "bg-indigo-50 border border-indigo-200"
                      : "hover:bg-gray-50 border border-transparent"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium truncate ${isSelected ? "text-indigo-700" : "text-gray-700"}`}>
                      {col.name}
                    </div>
                    <div className="text-[10px] text-gray-400 font-mono">{col.dataType}</div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {col.name === "EMAIL" && (
                      <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200">PII</span>
                    )}
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                      impactCount >= 3
                        ? "bg-red-50 text-red-600"
                        : impactCount >= 2
                        ? "bg-amber-50 text-amber-600"
                        : "bg-gray-100 text-gray-500"
                    }`}>
                      {impactCount} dep{impactCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Impact detail */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="space-y-4">
              {/* Column summary */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{selected.name}</h4>
                    <p className="text-xs text-gray-400 mt-0.5">{selected.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{selected.dataType}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded ${selected.nullable ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"}`}>
                      {selected.nullable ? "NULLABLE" : "NOT NULL"}
                    </span>
                  </div>
                </div>

                {/* Impact summary banner */}
                <div className={`rounded-lg px-4 py-3 ${
                  selected.downstreamUsage.length >= 3
                    ? "bg-red-50 border border-red-200"
                    : "bg-amber-50 border border-amber-200"
                }`}>
                  <div className={`text-xs font-medium ${selected.downstreamUsage.length >= 3 ? "text-red-700" : "text-amber-700"}`}>
                    Changing this column will impact {selected.downstreamUsage.length} downstream object{selected.downstreamUsage.length !== 1 ? "s" : ""} and {totalImpacted} user{totalImpacted !== 1 ? "s" : ""}
                  </div>
                </div>
              </div>

              {/* Source lineage */}
              {selected.sourceColumns.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                    Source Columns ({selected.sourceColumns.length})
                  </h4>
                  <div className="space-y-2">
                    {selected.sourceColumns.map((src, i) => (
                      <Link
                        key={i}
                        href={`/data-product/${src.database}/${src.schema}?object=${src.object}`}
                        className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-2.5 hover:bg-indigo-50 border border-transparent hover:border-indigo-200 transition-all group"
                      >
                        <svg className="w-4 h-4 text-gray-300 group-hover:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                        <div>
                          <span className="text-xs font-medium text-gray-700 group-hover:text-indigo-700">{src.object}</span>
                          <span className="text-[10px] text-gray-400 ml-2 font-mono">.{src.column}</span>
                        </div>
                        <span className="text-[10px] text-gray-400 ml-auto">{src.database}.{src.schema}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Downstream impact */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                  Who Depends on This Column
                </h4>
                <div className="space-y-3">
                  {selected.downstreamUsage.map((dep, i) => (
                    <div key={i} className="border border-gray-100 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <Link
                          href={`/data-product/${dep.database}/${dep.schema}?object=${dep.object}`}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                        >
                          {dep.object}
                          <span className="text-gray-400 font-normal ml-1.5">{dep.database}.{dep.schema}</span>
                        </Link>
                        <span className="text-[10px] text-gray-400">{dep.queryCount7d} queries/7d</span>
                      </div>

                      {/* Dependent columns */}
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-[10px] text-gray-400">Uses as:</span>
                        {dep.columns.map((c) => (
                          <span key={c} className="text-[10px] font-mono bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded">
                            {c}
                          </span>
                        ))}
                      </div>

                      {/* Impacted users */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-gray-400">Users impacted:</span>
                        {dep.users.map((u) => (
                          <span
                            key={u}
                            className={`text-[10px] px-1.5 py-0.5 rounded ${
                              u.includes("_svc") || u.includes("scheduler")
                                ? "bg-amber-50 text-amber-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {u}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
              <svg className="w-10 h-10 text-gray-200 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
              </svg>
              <p className="text-sm text-gray-400">Select a column to see its impact analysis</p>
              <p className="text-xs text-gray-300 mt-1">See who and what would break if this column changes</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

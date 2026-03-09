import { useState, useMemo } from "react";
import Link from "next/link";
import { dataProducts, DataProduct } from "@/lib/mock-data";
import { getColumns, ColumnDef } from "./ColumnImpact";

export default function ColumnImpactGlobal() {
  const [selectedObject, setSelectedObject] = useState<DataProduct | null>(null);
  const [selectedCol, setSelectedCol] = useState<string | null>(null);
  const [objectSearch, setObjectSearch] = useState("");
  const [colSearch, setColSearch] = useState("");

  const filteredObjects = useMemo(() => {
    if (!objectSearch) return dataProducts;
    const q = objectSearch.toLowerCase();
    return dataProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.database.toLowerCase().includes(q) ||
        p.schema.toLowerCase().includes(q)
    );
  }, [objectSearch]);

  const columns = useMemo(() => {
    if (!selectedObject) return [];
    return getColumns(selectedObject.name);
  }, [selectedObject]);

  const filteredCols = colSearch
    ? columns.filter((c) => c.name.toLowerCase().includes(colSearch.toLowerCase()))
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
          Select a data product, then pick a column to see every downstream object and user that depends on it.
          Use this before schema changes — renaming, dropping, or retyping a column.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Panel 1: Object picker */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-gray-200 p-4">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            1. Select Object
          </h4>
          <div className="relative mb-3">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search objects..."
              value={objectSearch}
              onChange={(e) => setObjectSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-400"
            />
          </div>
          <div className="space-y-0.5 max-h-[500px] overflow-y-auto">
            {filteredObjects.map((p) => {
              const isSelected = selectedObject?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedObject(isSelected ? null : p);
                    setSelectedCol(null);
                    setColSearch("");
                  }}
                  className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-xs ${
                    isSelected
                      ? "bg-indigo-50 border border-indigo-200"
                      : "hover:bg-gray-50 border border-transparent"
                  }`}
                >
                  <div className={`flex-shrink-0 w-5 h-5 rounded text-[9px] font-bold flex items-center justify-center ${
                    p.type === "VIEW" ? "bg-indigo-50 text-indigo-600" : "bg-emerald-50 text-emerald-600"
                  }`}>
                    {p.type === "VIEW" ? "V" : "T"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium truncate ${isSelected ? "text-indigo-700" : "text-gray-700"}`}>
                      {p.name}
                    </div>
                    <div className="text-[10px] text-gray-400">{p.database}.{p.schema}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel 2: Column picker */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-gray-200 p-4">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            2. Select Column {selectedObject && `(${columns.length})`}
          </h4>
          {selectedObject ? (
            <>
              <div className="relative mb-3">
                <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Filter columns..."
                  value={colSearch}
                  onChange={(e) => setColSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-400"
                />
              </div>
              <div className="space-y-0.5 max-h-[450px] overflow-y-auto">
                {filteredCols.map((col) => {
                  const impactCount = col.downstreamUsage.length;
                  const isSelected = selectedCol === col.name;
                  return (
                    <button
                      key={col.name}
                      onClick={() => setSelectedCol(isSelected ? null : col.name)}
                      className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-xs ${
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
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {col.name === "EMAIL" && (
                          <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200">PII</span>
                        )}
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                          impactCount >= 3 ? "bg-red-50 text-red-600" :
                          impactCount >= 2 ? "bg-amber-50 text-amber-600" :
                          "bg-gray-100 text-gray-500"
                        }`}>
                          {impactCount}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <svg className="w-8 h-8 text-gray-200 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
              </svg>
              <p className="text-xs text-gray-400">Select an object first</p>
            </div>
          )}
        </div>

        {/* Panel 3: Impact detail */}
        <div className="lg:col-span-6">
          {selected ? (
            <div className="space-y-4">
              {/* Column summary + impact banner */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-[10px] text-gray-400 mb-1">
                      {selectedObject?.name}
                    </div>
                    <h4 className="text-sm font-bold text-gray-900">{selected.name}</h4>
                    <p className="text-xs text-gray-400 mt-0.5">{selected.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{selected.dataType}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded ${selected.nullable ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"}`}>
                      {selected.nullable ? "NULLABLE" : "NOT NULL"}
                    </span>
                  </div>
                </div>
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
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-[10px] text-gray-400">Uses as:</span>
                        {dep.columns.map((c) => (
                          <span key={c} className="text-[10px] font-mono bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded">
                            {c}
                          </span>
                        ))}
                      </div>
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
            <div className="bg-white rounded-xl border border-gray-200 p-16 text-center">
              <svg className="w-12 h-12 text-gray-200 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
              </svg>
              <p className="text-sm text-gray-400">
                {selectedObject ? "Select a column to see its impact" : "Select an object, then a column"}
              </p>
              <p className="text-xs text-gray-300 mt-1">See who and what would break if a column changes</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

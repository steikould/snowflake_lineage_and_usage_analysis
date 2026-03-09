import { useState, useMemo } from "react";
import { DataProduct } from "@/lib/mock-data";
import DataProductCard from "./DataProductCard";

type SortKey = "name" | "queryCount7d" | "lastAccessed" | "downstreamCount" | "freshnessMinutes";
type TypeFilter = "all" | "VIEW" | "TABLE";

export default function DataProductGrid({
  products,
  onSelectProduct,
}: {
  products: DataProduct[];
  onSelectProduct: (product: DataProduct) => void;
}) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("queryCount7d");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [dbFilter, setDbFilter] = useState<string>("all");

  const databases = useMemo(() => {
    const dbs = Array.from(new Set(products.map((p) => p.database))).sort();
    return ["all", ...dbs];
  }, [products]);

  const typeCounts = useMemo(() => {
    const counts = { all: products.length, VIEW: 0, TABLE: 0 };
    products.forEach((p) => counts[p.type]++);
    return counts;
  }, [products]);

  const filtered = useMemo(() => {
    let items = [...products];

    // Filter by type
    if (typeFilter !== "all") {
      items = items.filter((p) => p.type === typeFilter);
    }

    // Filter by database
    if (dbFilter !== "all") {
      items = items.filter((p) => p.database === dbFilter);
    }

    // Filter by search
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.database.toLowerCase().includes(q) ||
          p.schema.toLowerCase().includes(q) ||
          p.owner.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sort
    items.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "name") cmp = a.name.localeCompare(b.name);
      else if (sortBy === "queryCount7d") cmp = a.queryCount7d - b.queryCount7d;
      else if (sortBy === "lastAccessed") cmp = a.lastAccessed.localeCompare(b.lastAccessed);
      else if (sortBy === "downstreamCount") cmp = a.downstreamCount - b.downstreamCount;
      else if (sortBy === "freshnessMinutes") cmp = a.freshnessMinutes - b.freshnessMinutes;
      return sortDir === "desc" ? -cmp : cmp;
    });

    return items;
  }, [products, search, sortBy, sortDir, typeFilter, dbFilter]);

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-5">
        {/* Search */}
        <div className="relative flex-1 w-full sm:max-w-sm">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search data products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder-gray-400"
          />
        </div>

        {/* Type Filter Tabs */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
          {(["all", "VIEW", "TABLE"] as TypeFilter[]).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                typeFilter === t
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {t === "all" ? "All" : t === "VIEW" ? "Views" : "Tables"}{" "}
              <span className="text-gray-400">({typeCounts[t]})</span>
            </button>
          ))}
        </div>

        {/* Database Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">Database</span>
          <select
            value={dbFilter}
            onChange={(e) => setDbFilter(e.target.value)}
            className="text-xs bg-white border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-600"
          >
            {databases.map((db) => (
              <option key={db} value={db}>
                {db === "all" ? "All" : db}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">Sort by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="text-xs bg-white border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-600"
          >
            <option value="queryCount7d">Queries (7d)</option>
            <option value="name">Name</option>
            <option value="lastAccessed">Last Accessed</option>
            <option value="downstreamCount">Downstream Impact</option>
            <option value="freshnessMinutes">Freshness</option>
          </select>
          <button
            onClick={() => setSortDir(sortDir === "desc" ? "asc" : "desc")}
            className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-gray-500"
            title={sortDir === "desc" ? "Descending" : "Ascending"}
          >
            <svg className={`w-3.5 h-3.5 transition-transform ${sortDir === "asc" ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Results count + time window badge */}
      <div className="flex items-center gap-3 mb-4">
        <p className="text-xs text-gray-400">
          Showing {filtered.length} of {products.length} data products
        </p>
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-indigo-600 bg-indigo-50 border border-indigo-200 rounded-full px-2.5 py-0.5">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Queries & users based on last 7 days
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((product) => (
          <DataProductCard
            key={product.id}
            product={product}
            onDrawerOpen={() => onSelectProduct(product)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <p className="text-gray-400 text-sm">No data products match your filters.</p>
        </div>
      )}
    </div>
  );
}

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, Table2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EmptyState, Skeleton } from "./misc";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Valeur de tri ; si absente, la colonne n'est pas triable. */
  sortValue?: (row: T) => string | number;
  className?: string;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  /** Texte interrogé par la recherche plein texte. */
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  /** Filtres (menus déroulants) affichés à côté de la recherche. */
  filters?: ReactNode;
  isLoading?: boolean;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  defaultSortKey?: string;
  defaultSortDir?: "asc" | "desc";
  caption?: string;
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = "Rechercher…",
  filters,
  isLoading,
  emptyIcon = Table2,
  emptyTitle = "Aucune donnée",
  emptyDescription,
  emptyAction,
  onRowClick,
  pageSize = 12,
  defaultSortKey,
  defaultSortDir = "asc",
  caption,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | undefined>(defaultSortKey);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(defaultSortDir);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    const base = q ? rows.filter((r) => normalize(searchText(r)).includes(q)) : rows;
    const column = columns.find((c) => c.key === sortKey);
    if (!column?.sortValue) return base;
    const getValue = column.sortValue;
    const sign = sortDir === "asc" ? 1 : -1;
    return [...base].sort((a, b) => {
      const va = getValue(a);
      const vb = getValue(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * sign;
      return String(va).localeCompare(String(vb), "fr", { numeric: true, sensitivity: "base" }) * sign;
    });
  }, [rows, query, sortKey, sortDir, columns, searchText]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function toggleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const hasSearch = query.trim().length > 0;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-mist-200 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="input pl-9"
          />
        </div>
        {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-mist-50">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={`th ${col.className ?? ""}`} aria-sort={sortKey === col.key ? (sortDir === "asc" ? "ascending" : "descending") : undefined}>
                  {col.sortValue ? (
                    <button type="button" onClick={() => toggleSort(col.key)} className="inline-flex items-center gap-1.5 hover:text-brand-700">
                      {col.header}
                      {sortKey !== col.key ? <ArrowUpDown className="size-3.5 opacity-50" /> : sortDir === "asc" ? <ArrowUp className="size-3.5 text-brand-600" /> : <ArrowDown className="size-3.5 text-brand-600" />}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-200">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {columns.map((col) => (
                    <td key={col.key} className="td">
                      <Skeleton className="h-4 w-full max-w-[160px]" />
                    </td>
                  ))}
                </tr>
              ))}
            {!isLoading &&
              pageRows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors hover:bg-brand-50/50 ${onRowClick ? "cursor-pointer" : ""}`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={`td ${col.className ?? ""}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>

        {!isLoading && filtered.length === 0 && (
          hasSearch ? (
            <EmptyState icon={Search} title="Aucun résultat" description={`Aucune entrée ne correspond à « ${query.trim()} ».`} action={<button type="button" className="btn-secondary" onClick={() => setQuery("")}>Effacer la recherche</button>} />
          ) : (
            <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} action={emptyAction} />
          )
        )}
      </div>

      {!isLoading && filtered.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-mist-200 px-4 py-3 text-sm text-mist-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
            {filtered.length !== rows.length && ` sur ${rows.length}`}
          </span>
          {pageCount > 1 && (
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secondary px-2.5 py-1.5" onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1} aria-label="Page précédente">
                <ChevronLeft className="size-4" />
              </button>
              <span className="min-w-[90px] text-center font-medium text-ink">
                Page {currentPage} / {pageCount}
              </span>
              <button type="button" className="btn-secondary px-2.5 py-1.5" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pageCount} aria-label="Page suivante">
                <ChevronRight className="size-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Inbox } from 'lucide-react';

export interface PortalColumn<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number | null | undefined;
  align?: 'left' | 'center' | 'right';
  cellClassName?: string;
}

interface PortalTableProps<T> {
  columns: PortalColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  minWidth?: number;
  pageSize?: number;
  dense?: boolean;
  toolbar?: ReactNode;
}

function compare(a: string | number | null | undefined, b: string | number | null | undefined) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

const alignClass = (align?: 'left' | 'center' | 'right') =>
  align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

export function PortalTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'No records found.',
  minWidth = 860,
  pageSize = 0,
  dense = false,
  toolbar,
}: PortalTableProps<T>) {
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({ key: null, dir: null });
  const [page, setPage] = useState(1);

  const sortedRows = useMemo(() => {
    if (!sort.key) return rows;
    const column = columns.find((item) => item.key === sort.key);
    if (!column) return rows;
    const value = column.sortValue ?? ((row: T) => (row as Record<string, unknown>)[column.key]);
    const next = [...rows].sort((a, b) => compare(value(a) as never, value(b) as never));
    return sort.dir === 'desc' ? next.reverse() : next;
  }, [columns, rows, sort]);

  const paginated = pageSize > 0;
  const totalPages = paginated ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1;
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = paginated ? (currentPage - 1) * pageSize : 0;
  const visibleRows = paginated ? sortedRows.slice(start, start + pageSize) : sortedRows;

  useEffect(() => setPage(1), [rows.length, sort.key, sort.dir]);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const primaryColumn = columns[0];
  const detailColumns = columns.slice(1);
  const pad = dense ? 'px-4 py-2.5' : 'px-5 py-3.5';

  const renderCell = (column: PortalColumn<T>, row: T): ReactNode => {
    if (column.render) return column.render(row);
    const value = (row as Record<string, unknown>)[column.key];
    if (value == null) return '—';
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
    return String(value);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-panel shadow-glass">
      {toolbar && <div className="border-b border-white/10 px-5 py-4">{toolbar}</div>}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm" style={{ minWidth }}>
          <thead className="border-b border-white/10 bg-midnight/40">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={
                    sort.key === column.key
                      ? sort.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className={`${pad} font-display text-[10px] font-bold uppercase tracking-wider text-white/45 ${alignClass(column.align)}`}
                >
                  {column.sortValue ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSort((state) =>
                          state.key !== column.key
                            ? { key: column.key, dir: 'asc' }
                            : state.dir === 'asc'
                              ? { key: column.key, dir: 'desc' }
                              : { key: null, dir: null },
                        )
                      }
                      className="focus-ring inline-flex items-center gap-1 rounded transition-colors hover:text-lime"
                    >
                      {column.header}
                      {sort.key === column.key ? (
                        sort.dir === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />
                      ) : null}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="border-b border-white/[0.06] last:border-0">
                    {columns.map((column) => (
                      <td key={column.key} className={pad}>
                        <div className="h-3 w-24 animate-pulse rounded-full bg-white/10" />
                      </td>
                    ))}
                  </tr>
                ))
              : visibleRows.map((row) => (
                  <tr key={rowKey(row)} className="border-b border-white/[0.06] last:border-0 transition-colors hover:bg-white/[0.02]">
                    {columns.map((column) => (
                      <td key={column.key} className={`${pad} ${alignClass(column.align)} ${column.cellClassName ?? ''}`}>
                        {renderCell(column, row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-white/[0.06] md:hidden">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div key={`mobile-skeleton-${index}`} className="space-y-3 p-5">
                <div className="h-3 w-32 animate-pulse rounded-full bg-white/10" />
                <div className="h-3 w-48 animate-pulse rounded-full bg-white/10" />
              </div>
            ))
          : visibleRows.map((row) => (
              <div key={`mobile-${rowKey(row)}`} className="space-y-3 p-5">
                <div className="font-display text-sm font-bold text-pearl">
                  {primaryColumn ? renderCell(primaryColumn, row) : '—'}
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {detailColumns.map((column) => (
                    <div key={column.key} className="min-w-0">
                      <dt className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">{column.header}</dt>
                      <dd className="mt-1 truncate text-xs text-white/75">{renderCell(column, row)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
      </div>

      {!loading && visibleRows.length === 0 && (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-lime/10 text-lime">
            <Inbox size={26} aria-hidden="true" />
          </span>
          <h3 className="font-display text-base font-bold text-pearl">{emptyTitle}</h3>
          <p className="mt-1.5 max-w-sm text-sm text-white/50">{emptyMessage}</p>
        </div>
      )}

      {!loading && sortedRows.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-3.5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing {start + 1} to {Math.min(start + (paginated ? pageSize : sortedRows.length), sortedRows.length)} of {sortedRows.length}
          </span>
          {paginated && totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="focus-ring rounded-lg border border-white/15 px-3 py-1.5 text-white/65 disabled:opacity-40"
              >
                Prev
              </button>
              {Array.from({ length: totalPages }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setPage(index + 1)}
                  aria-current={currentPage === index + 1 ? 'page' : undefined}
                  className={`focus-ring rounded-lg px-3 py-1.5 ${currentPage === index + 1 ? 'bg-lime text-midnight' : 'border border-white/15 text-white/60'}`}
                >
                  {index + 1}
                </button>
              ))}
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                className="focus-ring rounded-lg border border-white/15 px-3 py-1.5 text-white/65 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { ChevronLeft, ChevronRight, ChevronsLeft } from "lucide-react";

interface PaginationBarProps {
  pageIndex: number;
  limit: number;
  itemCount: number;
  hasPrevious: boolean;
  hasNext: boolean;
  loading?: boolean;
  onLimitChange: (limit: number) => void;
  onFirst: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function PaginationBar({
  pageIndex,
  limit,
  itemCount,
  hasPrevious,
  hasNext,
  loading = false,
  onLimitChange,
  onFirst,
  onPrevious,
  onNext,
}: PaginationBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50/60 px-4 py-3 text-sm text-zinc-600">
      <div className="flex items-center gap-3">
        <span className="tabular-nums">
          Page <strong className="font-medium text-zinc-900">{pageIndex}</strong> ·{" "}
          {itemCount} {itemCount === 1 ? "record" : "records"}
        </span>
        <label className="flex items-center gap-1.5 text-xs text-zinc-500">
          <span>Rows</span>
          <select
            aria-label="Rows per page"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            disabled={loading}
            className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-800"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onFirst}
          disabled={!hasPrevious || loading}
          aria-label="First page"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
          First
        </button>
        <button
          type="button"
          onClick={onPrevious}
          disabled={!hasPrevious || loading}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!hasNext || loading}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

import type { AdminGym, AdminUser, AuditEvent, CursorPage } from "@gym/shared";
import { RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PaginationBar } from "../components/ui/PaginationBar";
import { EmptyState, ErrorBanner, LoadingRows } from "../components/ui/StateViews";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useCursorPage } from "../hooks/use-cursor-page";
import { apiClient } from "../lib/api";
import { formatTimestamp, shortId } from "../lib/format";

export function AuditActivityPage() {
  const fetchEvents = useCallback(
    ({ after, limit }: { after?: string; limit: number }) =>
      apiClient.get<CursorPage<AuditEvent>>("/admin/audit-events", {
        query: { after, limit },
      }),
    [],
  );

  const eventsPage = useCursorPage(fetchEvents, 25);

  // Best-effort lookup maps from first page of users/gyms so display names show when available
  const [userNames, setUserNames] = useState<Map<string, string>>(new Map());
  const [gymNames, setGymNames] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    void Promise.all([
      apiClient.get<CursorPage<AdminUser>>("/admin/users", { query: { limit: 100 } }),
      apiClient.get<CursorPage<AdminGym>>("/admin/gyms", { query: { limit: 100 } }),
    ])
      .then(([uRes, gRes]) => {
        setUserNames(
          new Map(uRes.items.map((u) => [u.id, u.displayName || u.login])),
        );
        setGymNames(new Map(gRes.items.map((g) => [g.id, g.name])));
      })
      .catch(() => {
        // Graceful fallback: IDs are shown if lookup pages fail
      });
  }, []);

  const [actionFilter, setActionFilter] = useState("");
  const [search, setSearch] = useState("");

  const uniqueActions = Array.from(
    new Set(eventsPage.items.map((e) => e.action)),
  ).sort();

  const filteredEvents = eventsPage.items.filter((ev) => {
    if (actionFilter && ev.action !== actionFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const actorName = userNames.get(ev.actorUserId) ?? "";
    const gymName = ev.gymId ? gymNames.get(ev.gymId) ?? "" : "";
    return (
      ev.action.toLowerCase().includes(q) ||
      ev.targetType.toLowerCase().includes(q) ||
      ev.targetId.toLowerCase().includes(q) ||
      ev.actorUserId.toLowerCase().includes(q) ||
      actorName.toLowerCase().includes(q) ||
      gymName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Audit activity
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Immutable platform and gym audit trail from{" "}
            <code className="text-xs">/admin/audit-events</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void eventsPage.refresh()}
          disabled={eventsPage.loading}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${eventsPage.loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {eventsPage.error ? (
        <ErrorBanner
          message={eventsPage.error}
          onRetry={() => void eventsPage.refresh()}
        />
      ) : null}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search current page..."
                aria-label="Filter current page of audit events"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50/50 py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter current page by action"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700"
            >
              <option value="">All actions (current page)</option>
              {uniqueActions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-zinc-500">
            API supports cursor pagination only; filters apply to the current page
          </span>
        </div>

        {eventsPage.loading ? (
          <LoadingRows rows={6} />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No audit events match"
            description="Try clearing the current-page filter or navigating to another page."
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Gym</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredEvents.map((ev) => {
                    const actorLabel = userNames.get(ev.actorUserId);
                    const gymLabel = ev.gymId ? gymNames.get(ev.gymId) : undefined;
                    return (
                      <tr key={ev._id} className="hover:bg-zinc-50/60">
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-zinc-900">
                            {actorLabel ?? "Unknown user"}
                          </p>
                          <p className="font-mono text-[11px] text-zinc-500">
                            {shortId(ev.actorUserId)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone="indigo">{ev.action}</StatusBadge>
                          {ev.metadata && Object.keys(ev.metadata).length > 0 ? (
                            <p className="mt-1 font-mono text-[11px] text-zinc-500">
                              {JSON.stringify(ev.metadata)}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-zinc-800">
                            {ev.targetType}
                          </p>
                          <p className="font-mono text-[11px] text-zinc-500">
                            {shortId(ev.targetId)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-600">
                          {ev.gymId ? (
                            <div>
                              <p className="font-medium text-zinc-800">
                                {gymLabel ?? "Gym"}
                              </p>
                              <p className="font-mono text-[11px] text-zinc-500">
                                {shortId(ev.gymId)}
                              </p>
                            </div>
                          ) : (
                            <span className="text-zinc-400">Platform</span>
                          )}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-xs text-zinc-600">
                          {formatTimestamp(ev.timestamp)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-zinc-100 md:hidden">
              {filteredEvents.map((ev) => {
                const actorLabel =
                  userNames.get(ev.actorUserId) ?? shortId(ev.actorUserId);
                const gymLabel = ev.gymId
                  ? gymNames.get(ev.gymId) ?? shortId(ev.gymId)
                  : "Platform";
                return (
                  <li key={ev._id} className="space-y-1.5 p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge tone="indigo">{ev.action}</StatusBadge>
                      <time className="tabular-nums text-xs text-zinc-500">
                        {formatTimestamp(ev.timestamp)}
                      </time>
                    </div>
                    <p className="text-xs text-zinc-700">
                      <strong>Actor:</strong> {actorLabel}
                    </p>
                    <p className="text-xs text-zinc-700">
                      <strong>Target:</strong> {ev.targetType} ({shortId(ev.targetId)})
                    </p>
                    <p className="text-xs text-zinc-500">
                      <strong>Scope:</strong> {gymLabel}
                    </p>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <PaginationBar
          pageIndex={eventsPage.pageIndex}
          limit={eventsPage.limit}
          itemCount={eventsPage.items.length}
          hasPrevious={eventsPage.hasPrevious}
          hasNext={eventsPage.hasNext}
          loading={eventsPage.loading}
          onLimitChange={eventsPage.setLimit}
          onFirst={eventsPage.goFirst}
          onPrevious={eventsPage.goPrevious}
          onNext={eventsPage.goNext}
        />
      </div>
    </div>
  );
}

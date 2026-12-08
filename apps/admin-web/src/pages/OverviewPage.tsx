import type { AdminGym, AdminUser, AuditEvent, CursorPage } from "@gym/shared";
import {
  Activity,
  ArrowRight,
  Building2,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState, ErrorBanner, LoadingRows } from "../components/ui/StateViews";
import { StatusBadge } from "../components/ui/StatusBadge";
import { apiClient, formatApiError } from "../lib/api";
import { formatTimestamp, shortId } from "../lib/format";

interface OverviewData {
  gymsPage: CursorPage<AdminGym>;
  usersPage: CursorPage<AdminUser>;
  auditPage: CursorPage<AuditEvent>;
}

export function OverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [gymsPage, usersPage, auditPage] = await Promise.all([
        apiClient.get<CursorPage<AdminGym>>("/admin/gyms", { query: { limit: 25 } }),
        apiClient.get<CursorPage<AdminUser>>("/admin/users", { query: { limit: 25 } }),
        apiClient.get<CursorPage<AuditEvent>>("/admin/audit-events", {
          query: { limit: 10 },
        }),
      ]);
      setData({ gymsPage, usersPage, auditPage });
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const userMap = new Map(
    (data?.usersPage.items ?? []).map((u) => [u.id, u.displayName || u.login]),
  );
  const gymMap = new Map((data?.gymsPage.items ?? []).map((g) => [g.id, g.name]));

  const hasMoreGyms = data?.gymsPage.nextCursor !== null;
  const hasMoreUsers = data?.usersPage.nextCursor !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Platform overview
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Provision gyms, manage platform accounts, and inspect audit activity.
          </p>
        </div>

        <Link
          to="/gyms?create=1"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-800"
        >
          <Plus className="h-4 w-4" />
          Create gym
        </Link>
      </div>

      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

      {/* Quick access cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/gyms?assign=1"
          className="group rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700">
              <Building2 className="h-4 w-4" />
            </span>
            <ArrowRight className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-700" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-zinc-900">
            Assign owners
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            {data
              ? hasMoreGyms
                ? `${data.gymsPage.items.length}+ gyms on platform (first page loaded)`
                : `${data.gymsPage.items.length} ${data.gymsPage.items.length === 1 ? "gym" : "gyms"} loaded`
              : "Link an active user as a gym owner"}
          </p>
        </Link>

        <Link
          to="/users"
          className="group rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-zinc-100 p-2 text-zinc-700">
              <Users className="h-4 w-4" />
            </span>
            <ArrowRight className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-700" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-zinc-900">
            Manage users
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            {data
              ? hasMoreUsers
                ? `${data.usersPage.items.length}+ accounts (first page loaded)`
                : `${data.usersPage.items.length} ${data.usersPage.items.length === 1 ? "account" : "accounts"} loaded`
              : "Create accounts, update roles, or deactivate"}
          </p>
        </Link>

        <Link
          to="/audit"
          className="group rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-zinc-100 p-2 text-zinc-700">
              <Activity className="h-4 w-4" />
            </span>
            <ArrowRight className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-700" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-zinc-900">
            Review audit activity
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Inspect platform and gym-level audit events
          </p>
        </Link>
      </div>

      {/* Note on cursor-only totals */}
      {data && (hasMoreGyms || hasMoreUsers) ? (
        <p className="text-xs text-zinc-500">
          Platform-wide totals are omitted because list endpoints return cursor-paginated pages without a total count.
        </p>
      ) : null}

      {/* Audit activity feed */}
      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Audit activity feed
            </h2>
            <p className="text-xs text-zinc-500">
              First page from <code className="text-[11px]">/admin/audit-events</code>{" "}
              (API returns events in ascending <code className="text-[11px]">_id</code> order).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/users?create=1"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              New user
            </Link>
            <Link
              to="/audit"
              className="text-xs font-medium text-indigo-700 hover:text-indigo-800"
            >
              View all →
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingRows rows={5} />
        ) : !data || data.auditPage.items.length === 0 ? (
          <EmptyState
            title="No audit events yet"
            description="Actions such as creating users, provisioning gyms, and assigning owners will appear here."
          />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {data.auditPage.items.map((ev) => {
              const actorLabel = userMap.get(ev.actorUserId) ?? shortId(ev.actorUserId);
              const gymLabel = ev.gymId
                ? gymMap.get(ev.gymId) ?? shortId(ev.gymId)
                : null;
              return (
                <li
                  key={ev._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone="indigo">{ev.action}</StatusBadge>
                      <span className="font-medium text-zinc-900">
                        {ev.targetType}
                      </span>
                      <span className="font-mono text-xs text-zinc-500">
                        {shortId(ev.targetId)}
                      </span>
                      {gymLabel ? (
                        <span className="text-xs text-zinc-500">
                          · Gym: <strong className="font-medium text-zinc-700">{gymLabel}</strong>
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-zinc-500">
                      Actor: <span className="text-zinc-700">{actorLabel}</span>
                    </p>
                  </div>
                  <time
                    dateTime={ev.timestamp}
                    className="tabular-nums text-xs text-zinc-500"
                  >
                    {formatTimestamp(ev.timestamp)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

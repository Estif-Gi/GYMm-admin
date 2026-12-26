import type {
  AdminGym,
  AdminUser,
  CursorPage,
  GymTheme,
  OpeningHour,
  ProvisionGymRequest,
  UpdateGymRequest,
} from "@gym/shared";
import {
  Building2,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Dialog } from "../components/ui/Dialog";
import { Drawer } from "../components/ui/Drawer";
import { PaginationBar } from "../components/ui/PaginationBar";
import { EmptyState, ErrorBanner, LoadingRows } from "../components/ui/StateViews";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useCursorPage } from "../hooks/use-cursor-page";
import { apiClient, formatApiError } from "../lib/api";
import { DAY_NAMES, slugify } from "../lib/format";
import { useUiStore } from "../stores/ui-store";

const OWNER_CAPABILITIES = { settings: "Gym settings and branding", members: "Member management", staff: "Staff and assignments", attendance: "Attendance", payments: "Payments and destinations", resources: "Plans, sessions, catalog and workouts", media: "Image uploads and media", notifications: "Announcements", reports: "Reports" };

const DEFAULT_THEME: GymTheme = {
  primary: "#16324F",
  secondary: "#547AA5",
  accent: "#FFB000",
  background: "#FFFFFF",
};

interface AssignmentConfirmation {
  userLabel: string;
  gymName: string;
  gymSlug: string;
  active: boolean;
}

export function GymsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pushToast = useUiStore((s) => s.pushToast);

  const fetchGyms = useCallback(
    ({ after, limit }: { after?: string; limit: number }) =>
      apiClient.get<CursorPage<AdminGym>>("/admin/gyms", {
        query: { after, limit },
      }),
    [],
  );

  const gymsPage = useCursorPage(fetchGyms, 25);

  // Eligible users for owner selection (first 100 from /admin/users)
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await apiClient.get<CursorPage<AdminUser>>("/admin/users", {
        query: { limit: 100 },
      });
      setUsers(res.items);
    } catch {
      // Handled inline if needed
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const activeUsers = users.filter((u) => u.status === "ACTIVE");

  // Client-side filter on current page
  const [search, setSearch] = useState("");
  const filteredGyms = gymsPage.items.filter((g) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      g.name.toLowerCase().includes(q) ||
      g.slug.toLowerCase().includes(q) ||
      (g.location ?? "").toLowerCase().includes(q)
    );
  });

  // Create / Edit drawer state
  const [drawerMode, setDrawerMode] = useState<"create" | "edit" | null>(null);
  const [editingGym, setEditingGym] = useState<AdminGym | null>(null);

  // Assign owner dialog state
  const [ownerGym, setOwnerGym] = useState<AdminGym | null>(null);
  const [assignmentBanner, setAssignmentBanner] =
    useState<AssignmentConfirmation | null>(null);

  // Handle ?create=1 or ?assign=1 from Overview quick actions
  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setDrawerMode("create");
      setEditingGym(null);
      setSearchParams({}, { replace: true });
    } else if (searchParams.get("assign") === "1" && gymsPage.items.length > 0) {
      setOwnerGym(gymsPage.items[0] ?? null);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, gymsPage.items]);

  const openCreate = () => {
    setEditingGym(null);
    setDrawerMode("create");
  };

  const openEdit = (gym: AdminGym) => {
    setEditingGym(gym);
    setDrawerMode("edit");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Gyms
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Provision gyms, configure publishing and regional settings, and assign
            owners.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-800"
        >
          <Plus className="h-4 w-4" />
          Create gym
        </button>
      </div>

      {assignmentBanner ? (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold">
                {assignmentBanner.active
                  ? "Owner assigned successfully"
                  : "Owner access revoked"}
              </p>
              <p className="mt-0.5 text-emerald-900">
                <strong>{assignmentBanner.userLabel}</strong>{" "}
                {assignmentBanner.active ? "now has OWNER access to" : "no longer has OWNER access to"}{" "}
                <strong>{assignmentBanner.gymName}</strong> (
                <code className="text-xs">{assignmentBanner.gymSlug}</code>).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAssignmentBanner(null)}
            className="text-xs font-medium text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {gymsPage.error ? (
        <ErrorBanner
          message={gymsPage.error}
          onRetry={() => void gymsPage.refresh()}
        />
      ) : null}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter current page by name or slug..."
              aria-label="Filter current page of gyms"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50/50 py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-zinc-500">
            Client-side filter covers current page only
          </span>
        </div>

        {gymsPage.loading ? (
          <LoadingRows rows={6} />
        ) : filteredGyms.length === 0 ? (
          <EmptyState
            title={search ? "No matching gyms on this page" : "No gyms provisioned yet"}
            description={
              search
                ? "Clear the filter or check the next page of results."
                : "Create your first gym and assign an owner to get started."
            }
            action={
              !search ? (
                <button
                  type="button"
                  onClick={openCreate}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-800"
                >
                  <Plus className="h-4 w-4" />
                  Create gym
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                    <th className="px-4 py-3">Gym</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Publication</th>
                    <th className="px-4 py-3">Region</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredGyms.map((gym) => (
                    <tr key={gym.id} className="hover:bg-zinc-50/60">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-zinc-200"
                            style={{
                              backgroundColor: gym.theme?.primary ?? "#16324F",
                            }}
                            title={`Primary theme ${gym.theme?.primary ?? "#16324F"}`}
                          />
                          <div className="min-w-0">
                            <Link className="font-medium text-indigo-700 underline" to={`/gyms/${gym.id}`}>{gym.name}</Link>
                      <p className="mt-1 text-xs text-zinc-500" title="Latest account sign-in among current gym owners, across all gyms">Last owner login {gym.lastOwnerLoginAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: gym.timezone }).format(new Date(gym.lastOwnerLoginAt)) + " - " + gym.lastOwnerLoginName : "No login recorded"}</p>
                            <p className="font-mono text-xs text-zinc-500">
                              {gym.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          tone={gym.active === false ? "danger" : "success"}
                        >
                          {gym.active === false ? "INACTIVE" : "ACTIVE"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={gym.published ? "indigo" : "neutral"}>
                          {gym.published ? "Published" : "Draft"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-600">
                        <div>{gym.timezone ?? "Default"}</div>
                        <div className="font-medium text-zinc-800">
                          {gym.currency ?? "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setOwnerGym(gym)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Owners
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(gym)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile summary cards */}
            <ul className="divide-y divide-zinc-100 md:hidden">
              {filteredGyms.map((gym) => (
                <li key={gym.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link className="font-medium text-indigo-700 underline" to={`/gyms/${gym.id}`}>{gym.name}</Link>
                      <p className="mt-1 text-xs text-zinc-500" title="Latest account sign-in among current gym owners, across all gyms">Last owner login {gym.lastOwnerLoginAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: gym.timezone }).format(new Date(gym.lastOwnerLoginAt)) + " - " + gym.lastOwnerLoginName : "No login recorded"}</p>
                      <p className="font-mono text-xs text-zinc-500">
                        {gym.slug}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge
                        tone={gym.active === false ? "danger" : "success"}
                      >
                        {gym.active === false ? "INACTIVE" : "ACTIVE"}
                      </StatusBadge>
                      <StatusBadge tone={gym.published ? "indigo" : "neutral"}>
                        {gym.published ? "Published" : "Draft"}
                      </StatusBadge>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>
                      {gym.timezone ?? "Default"} · {gym.currency ?? "—"}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setOwnerGym(gym)}
                        className="rounded-lg border border-zinc-200 px-2.5 py-1 font-medium text-zinc-700"
                      >
                        Owners
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(gym)}
                        className="rounded-lg border border-zinc-200 px-2.5 py-1 font-medium text-zinc-700"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        <PaginationBar
          pageIndex={gymsPage.pageIndex}
          limit={gymsPage.limit}
          itemCount={gymsPage.items.length}
          hasPrevious={gymsPage.hasPrevious}
          hasNext={gymsPage.hasNext}
          loading={gymsPage.loading}
          onLimitChange={gymsPage.setLimit}
          onFirst={gymsPage.goFirst}
          onPrevious={gymsPage.goPrevious}
          onNext={gymsPage.goNext}
        />
      </div>

      {/* Create / Edit Gym Drawer */}
      <GymFormDrawer
        mode={drawerMode}
        gym={editingGym}
        activeUsers={activeUsers}
        usersLoading={usersLoading}
        onUserCreated={(created) => setUsers((prev) => [created, ...prev])}
        onClose={() => setDrawerMode(null)}
        onSaved={async (savedName, mode) => {
          setDrawerMode(null);
          pushToast({
            tone: "success",
            title: mode === "create" ? "Gym provisioned" : "Gym updated",
            description: `${savedName} has been saved.`,
          });
          await gymsPage.refresh();
        }}
      />

      {/* Assign Owner Dialog */}
      <AssignOwnerDialog
        gym={ownerGym}
        activeUsers={activeUsers}
        onUserCreated={(created) => setUsers((prev) => [created, ...prev])}
        onClose={() => setOwnerGym(null)}
        onAssigned={(confirmation) => {
          setOwnerGym(null);
          setAssignmentBanner(confirmation);
          pushToast({
            tone: "success",
            title: confirmation.active ? "Owner assigned" : "Owner removed",
            description: `${confirmation.userLabel} · ${confirmation.gymName}`,
          });
        }}
      />
    </div>
  );
}

function GymFormDrawer({
  mode,
  gym,
  activeUsers,
  usersLoading,
  onUserCreated,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit" | null;
  gym: AdminGym | null;
  activeUsers: AdminUser[];
  usersLoading: boolean;
  onUserCreated: (user: AdminUser) => void;
  onClose: () => void;
  onSaved: (name: string, mode: "create" | "edit") => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [timezone, setTimezone] = useState("Africa/Addis_Ababa");
  const [currency, setCurrency] = useState("ETB");
  const [published, setPublished] = useState(false);
  const [active, setActive] = useState(true);
  const [ownerPermissions, setOwnerPermissions] = useState<Record<string, boolean>>({});
  const [reminderLeadDays, setReminderLeadDays] = useState("7");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [theme, setTheme] = useState<GymTheme>(DEFAULT_THEME);
  const [openingHours, setOpeningHours] = useState<OpeningHour[]>([]);

  // Inline new owner creation
  const [showInlineUser, setShowInlineUser] = useState(false);
  const [newOwnerName, setNewOwnerName] = useState("");
  const [newOwnerEmail, setNewOwnerEmail] = useState("");
  const [newOwnerPassword, setNewOwnerPassword] = useState("");
  const [creatingOwner, setCreatingOwner] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mode) return;
    setError(null);
    setShowInlineUser(false);
    if (mode === "edit" && gym) {
      setName(gym.name);
      setSlug(gym.slug);
      setSlugTouched(true);
      setDescription(gym.description ?? "");
      setLocation(gym.location ?? "");
      setTimezone(gym.timezone ?? "Africa/Addis_Ababa");
      setCurrency(gym.currency ?? "ETB");
      setPublished(Boolean(gym.published));
      setActive(gym.active !== false);
      setOwnerPermissions(gym.ownerPermissions ?? {});
      setReminderLeadDays(String(gym.reminderLeadDays ?? 7));
      setTheme(gym.theme ?? DEFAULT_THEME);
      setOpeningHours(gym.openingHours ?? []);
    } else {
      setName("");
      setSlug("");
      setSlugTouched(false);
      setDescription("");
      setLocation("");
      setTimezone("Africa/Addis_Ababa");
      setCurrency("ETB");
      setPublished(false);
      setActive(true);
      setOwnerPermissions({});
      setReminderLeadDays("7");
      setOwnerUserId(activeUsers[0]?.id ?? "");
      setTheme(DEFAULT_THEME);
      setOpeningHours([]);
    }
  }, [mode, gym, activeUsers]);

  const handleCreateInlineOwner = async () => {
    setError(null);
    const normalizedPhone = newOwnerEmail.trim().replace(/[\s()-]/g, "");
    if (
      !newOwnerName.trim() ||
      !/^\+[1-9]\d{7,14}$/.test(normalizedPhone) ||
      newOwnerPassword.length < 12
    ) {
      setError("New owner requires name, valid phone number with country code, and a password of at least 12 characters.");
      return;
    }
    setCreatingOwner(true);
    try {
      const created = await apiClient.post<AdminUser>("/admin/users", {
        displayName: newOwnerName.trim(),
        login: normalizedPhone,
        password: newOwnerPassword,
        platformRole: "USER",
      });
      onUserCreated(created);
      setOwnerUserId(created.id);
      setShowInlineUser(false);
      setNewOwnerName("");
      setNewOwnerEmail("");
      setNewOwnerPassword("");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setCreatingOwner(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!mode) return;
    setError(null);

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    if (!trimmedName) {
      setError("Gym name is required.");
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug)) {
      setError("Slug must contain lowercase letters, numbers, and hyphens only.");
      return;
    }

    const leadDays = Number(reminderLeadDays);
    if (Number.isNaN(leadDays) || leadDays < 0 || leadDays > 90) {
      setError("Reminder lead days must be between 0 and 90.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "create") {
        if (!ownerUserId) {
          setError("Select an active owner user before provisioning the gym.");
          setSubmitting(false);
          return;
        }
        const payload: ProvisionGymRequest = {
          ownerPermissions,
          name: trimmedName,
          slug: trimmedSlug,
          ownerUserId,
          published,
          reminderLeadDays: leadDays,
          theme,
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(location.trim() ? { location: location.trim() } : {}),
          ...(timezone.trim() ? { timezone: timezone.trim() } : {}),
          ...(currency.trim() ? { currency: currency.trim().toUpperCase() } : {}),
          ...(openingHours.length > 0 ? { openingHours } : {}),
        };
        const created = await apiClient.post<AdminGym>("/admin/gyms", payload);
        await onSaved(created.name, "create");
      } else if (gym) {
        const payload: UpdateGymRequest = {
          ownerPermissions,
          name: trimmedName,
          slug: trimmedSlug,
          description: description.trim(),
          location: location.trim(),
          ...(timezone.trim() ? { timezone: timezone.trim() } : {}),
          published,
          active,
          reminderLeadDays: leadDays,
          theme,
          openingHours,
        };
        const updated = await apiClient.patch<AdminGym>(
          `/admin/gyms/${gym.id}`,
          payload,
        );
        await onSaved(updated.name, "edit");
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open={mode !== null}
      onClose={onClose}
      title={mode === "create" ? "Provision new gym" : `Edit ${gym?.name ?? "gym"}`}
      description={
        mode === "create"
          ? "Creates the gym and assigns its initial OWNER."
          : "Update gym identity, status, publication, and settings."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset className="rounded-lg border border-zinc-200 p-4 space-y-2">
          <legend className="font-semibold">Owner permissions</legend>
          <p className="text-sm text-zinc-500">Choose which areas owners can access in this gym. Changes apply when you save.</p>
          {Object.entries(OWNER_CAPABILITIES).map(([key,label]) => <label key={key} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={ownerPermissions[key] !== false} onChange={e => setOwnerPermissions(current => ({...current,[key]:e.target.checked}))}/>{label}
          </label>)}
        </fieldset>
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
          >
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="gym-name" className="block text-xs font-medium text-zinc-700">
              Gym name *
            </label>
            <input
              id="gym-name"
              required
              value={name}
              onChange={(e) => {
                const v = e.target.value;
                setName(v);
                if (!slugTouched && mode === "create") {
                  setSlug(slugify(v));
                }
              }}
              placeholder="Apex Fitness Bole"
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="gym-slug" className="block text-xs font-medium text-zinc-700">
              URL slug *
            </label>
            <input
              id="gym-slug"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
              }}
              placeholder="apex-fitness-bole"
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>

        {mode === "create" ? (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="gym-owner"
                className="text-xs font-semibold text-zinc-800"
              >
                Initial Owner (ACTIVE user) *
              </label>
              <button
                type="button"
                onClick={() => setShowInlineUser((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {showInlineUser ? "Choose existing" : "Create new user"}
              </button>
            </div>

            {showInlineUser ? (
              <div className="space-y-2.5 rounded-lg border border-zinc-200 bg-white p-3">
                <input
                  type="text"
                  value={newOwnerName}
                  onChange={(e) => setNewOwnerName(e.target.value)}
                  placeholder="Owner full name"
                  className="block w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm"
                />
                <input
                  type="tel"
                  value={newOwnerEmail}
                  onChange={(e) => setNewOwnerEmail(e.target.value)}
                  placeholder="+254712345678"
                  className="block w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm"
                />
                <input
                  type="password"
                  value={newOwnerPassword}
                  onChange={(e) => setNewOwnerPassword(e.target.value)}
                  placeholder="Password (min 12 characters)"
                  className="block w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  disabled={creatingOwner}
                  onClick={() => void handleCreateInlineOwner()}
                  className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {creatingOwner ? "Creating..." : "Create & select owner"}
                </button>
              </div>
            ) : (
              <select
                id="gym-owner"
                value={ownerUserId}
                onChange={(e) => setOwnerUserId(e.target.value)}
                disabled={usersLoading}
                className="block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">
                  {usersLoading ? "Loading users..." : "Select an active user"}
                </option>
                {activeUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName} ({u.login})
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="gym-tz" className="block text-xs font-medium text-zinc-700">
              Timezone (IANA)
            </label>
            <input
              id="gym-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="Africa/Addis_Ababa"
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="gym-currency" className="block text-xs font-medium text-zinc-700">
              Currency (ISO 4217)
            </label>
            <input
              id="gym-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              maxLength={3}
              disabled={mode === "edit"}
              placeholder="ETB"
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm uppercase disabled:bg-zinc-100 disabled:text-zinc-500"
            />
            {mode === "edit" ? (
              <p className="mt-1 text-[11px] text-zinc-500">
                Immutable after creation (omitted by PATCH /admin/gyms/:id).
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="gym-location" className="block text-xs font-medium text-zinc-700">
            Location
          </label>
          <input
            id="gym-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Street address or district"
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="gym-desc" className="block text-xs font-medium text-zinc-700">
            Description
          </label>
          <textarea
            id="gym-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="gym-lead" className="block text-xs font-medium text-zinc-700">
              Reminder lead days
            </label>
            <input
              id="gym-lead"
              type="number"
              min={0}
              max={90}
              value={reminderLeadDays}
              onChange={(e) => setReminderLeadDays(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 pt-5 text-sm text-zinc-800">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 text-indigo-700"
            />
            Published
          </label>

          {mode === "edit" ? (
            <label className="flex items-center gap-2 pt-5 text-sm text-zinc-800">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-indigo-700"
              />
              Active
            </label>
          ) : null}
        </div>

        {/* Theme colors */}
        <div>
          <p className="text-xs font-medium text-zinc-700">Brand theme</p>
          <div className="mt-1.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(["primary", "secondary", "accent", "background"] as const).map((key) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
              >
                <input
                  type="color"
                  value={theme[key]}
                  onChange={(e) =>
                    setTheme((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="capitalize text-zinc-700">{key}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Opening hours */}
        <div>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-700">Opening hours</p>
            <button
              type="button"
              onClick={() =>
                setOpeningHours((prev) => [
                  ...prev,
                  { day: 1, opens: "06:00", closes: "21:00" },
                ])
              }
              className="text-xs font-medium text-indigo-700 hover:underline"
            >
              + Add slot
            </button>
          </div>
          {openingHours.length > 0 ? (
            <div className="mt-2 space-y-2">
              {openingHours.map((slot, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    aria-label="Day of week"
                    value={slot.day}
                    onChange={(e) =>
                      setOpeningHours((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, day: Number(e.target.value) } : item,
                        ),
                      )
                    }
                    className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs"
                  >
                    {DAY_NAMES.map((d, dayIdx) => (
                      <option key={d} value={dayIdx}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    aria-label="Opens"
                    value={slot.opens}
                    onChange={(e) =>
                      setOpeningHours((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, opens: e.target.value } : item,
                        ),
                      )
                    }
                    className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs"
                  />
                  <span className="text-xs text-zinc-400">–</span>
                  <input
                    type="time"
                    aria-label="Closes"
                    value={slot.closes}
                    onChange={(e) =>
                      setOpeningHours((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, closes: e.target.value } : item,
                        ),
                      )
                    }
                    className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    aria-label="Remove slot"
                    onClick={() =>
                      setOpeningHours((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : mode === "create"
                ? "Provision gym"
                : "Save changes"}
          </button>
        </div>
      </form>
    </Drawer>
  );
}

function AssignOwnerDialog({
  gym,
  activeUsers,
  onUserCreated,
  onClose,
  onAssigned,
}: {
  gym: AdminGym | null;
  activeUsers: AdminUser[];
  onUserCreated: (user: AdminUser) => void;
  onClose: () => void;
  onAssigned: (confirmation: AssignmentConfirmation) => void;
}) {
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [grantActive, setGrantActive] = useState(true);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gym) return;
    setError(null);
    setMode("existing");
    setGrantActive(true);
    setSelectedUserId(activeUsers[0]?.id ?? "");
    setDisplayName("");
    setEmail("");
    setPassword("");
  }, [gym, activeUsers]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!gym) return;
    setError(null);
    setSubmitting(true);

    try {
      let targetUserId = selectedUserId;
      let userLabel = "";

      if (mode === "new") {
        const normalizedPhone = email.trim().replace(/[\s()-]/g, "");
        if (
          !displayName.trim() ||
          !/^\+[1-9]\d{7,14}$/.test(normalizedPhone) ||
          password.length < 12
        ) {
          setError(
            "Provide display name, valid phone number with country code, and a password of at least 12 characters.",
          );
          setSubmitting(false);
          return;
        }
        const created = await apiClient.post<AdminUser>("/admin/users", {
          displayName: displayName.trim(),
          login: normalizedPhone,
          password,
          platformRole: "USER",
        });
        onUserCreated(created);
        targetUserId = created.id;
        userLabel = `${created.displayName} (${created.login})`;
      } else {
        const found = activeUsers.find((u) => u.id === selectedUserId);
        if (!found) {
          setError("Select an active user.");
          setSubmitting(false);
          return;
        }
        userLabel = `${found.displayName} (${found.login})`;
      }

      await apiClient.put(`/admin/gyms/${gym.id}/owners`, {
        userId: targetUserId,
        active: grantActive,
      });

      onAssigned({
        userLabel,
        gymName: gym.name,
        gymSlug: gym.slug,
        active: grantActive,
      });
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={gym !== null}
      onClose={onClose}
      title={gym ? `Assign owner · ${gym.name}` : "Assign owner"}
      description="Grant or revoke OWNER role for an active platform user."
    >
      <form onSubmit={handleSubmit} className="space-y-4">

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
          >
            {error}
          </div>
        ) : null}

        <div className="flex gap-2 rounded-lg bg-zinc-100 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode("existing")}
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === "existing" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-600"
            }`}
          >
            Existing active user
          </button>
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === "new" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-600"
            }`}
          >
            Create user & assign
          </button>
        </div>

        {mode === "existing" ? (
          <div>
            <label htmlFor="assign-user" className="block text-xs font-medium text-zinc-700">
              Eligible user
            </label>
            <select
              id="assign-user"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select an active user</option>
              {activeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName} ({u.login})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label htmlFor="new-owner-name" className="block text-xs font-medium text-zinc-700">
                Display name *
              </label>
              <input
                id="new-owner-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Jordan Owner"
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-owner-email" className="block text-xs font-medium text-zinc-700">
                Phone number *
              </label>
              <input
                id="new-owner-email"
                type="tel"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="+254712345678"
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-owner-pass" className="block text-xs font-medium text-zinc-700">
                Temporary password (min 12 chars) *
              </label>
              <input
                id="new-owner-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={grantActive}
              onChange={() => setGrantActive(true)}
            />
            Grant OWNER access
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={!grantActive}
              onChange={() => setGrantActive(false)}
            />
            Revoke OWNER access
          </label>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-50"
          >
            <Building2 className="h-4 w-4" />
            {submitting ? "Updating..." : "Confirm assignment"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

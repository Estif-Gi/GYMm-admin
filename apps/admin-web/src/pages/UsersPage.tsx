import type {
  AdminUser,
  CreateUserRequest,
  CursorPage,
  PlatformRole,
  UpdateUserRequest,
  UserStatus,
} from "@gym/shared";
import { Eye, EyeOff, Pencil, Search, UserPlus } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Drawer } from "../components/ui/Drawer";
import { PaginationBar } from "../components/ui/PaginationBar";
import { EmptyState, ErrorBanner, LoadingRows } from "../components/ui/StateViews";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useCursorPage } from "../hooks/use-cursor-page";
import { apiClient, formatApiError } from "../lib/api";
import { formatTimestamp } from "../lib/format";
import { useUiStore } from "../stores/ui-store";

export function UsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pushToast = useUiStore((s) => s.pushToast);

  const fetchUsers = useCallback(
    ({ after, limit }: { after?: string; limit: number }) =>
      apiClient.get<CursorPage<AdminUser>>("/admin/users", {
        query: { after, limit },
      }),
    [],
  );

  const usersPage = useCursorPage(fetchUsers, 25);

  const [search, setSearch] = useState("");
  const filteredUsers = usersPage.items.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.login.toLowerCase().includes(q) ||
      u.platformRole.toLowerCase().includes(q)
    );
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Users
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Platform directory, account provisioning, roles, and access status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-800"
        >
          <UserPlus className="h-4 w-4" />
          Create user
        </button>
      </div>

      {usersPage.error ? (
        <ErrorBanner
          message={usersPage.error}
          onRetry={() => void usersPage.refresh()}
        />
      ) : null}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter current page by name, email, role..."
              aria-label="Filter current page of users"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50/50 py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-zinc-500">
            Client-side filter covers current page only
          </span>
        </div>

        {usersPage.loading ? (
          <LoadingRows rows={6} />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            title={search ? "No matching users on this page" : "No users found"}
            description="Adjust your filter or create a new platform user."
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Platform role</th>
                    <th className="px-4 py-3">Last sign-in</th>
                    <th className="px-4 py-3">Last active</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-zinc-50/60">
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-zinc-900">
                          {user.displayName}
                        </p>
                        <p className="text-xs text-zinc-500">{user.login}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          tone={user.status === "ACTIVE" ? "success" : "danger"}
                        >
                          {user.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          tone={
                            user.platformRole === "SUPER_ADMIN"
                              ? "indigo"
                              : "neutral"
                          }
                        >
                          {user.platformRole}
                        </StatusBadge>
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-xs text-zinc-600">
                        {formatTimestamp(user.lastLoginAt)}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-xs text-zinc-600">
                        {formatTimestamp(user.lastSeenAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setEditingUser(user)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-zinc-100 md:hidden">
              {filteredUsers.map((user) => (
                <li key={user.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-zinc-900">
                        {user.displayName}
                      </p>
                      <p className="text-xs text-zinc-500">{user.login}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge
                        tone={user.status === "ACTIVE" ? "success" : "danger"}
                      >
                        {user.status}
                      </StatusBadge>
                      <StatusBadge
                        tone={
                          user.platformRole === "SUPER_ADMIN"
                            ? "indigo"
                            : "neutral"
                        }
                      >
                        {user.platformRole}
                      </StatusBadge>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <div>
                      <div>Sign-in: {formatTimestamp(user.lastLoginAt)}</div>
                      <div>Active: {formatTimestamp(user.lastSeenAt)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingUser(user)}
                      className="rounded-lg border border-zinc-200 px-2.5 py-1 font-medium text-zinc-700"
                    >
                      Edit
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        <PaginationBar
          pageIndex={usersPage.pageIndex}
          limit={usersPage.limit}
          itemCount={usersPage.items.length}
          hasPrevious={usersPage.hasPrevious}
          hasNext={usersPage.hasNext}
          loading={usersPage.loading}
          onLimitChange={usersPage.setLimit}
          onFirst={usersPage.goFirst}
          onPrevious={usersPage.goPrevious}
          onNext={usersPage.goNext}
        />
      </div>

      {/* Create User Drawer */}
      <CreateUserDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={async (created) => {
          setCreateOpen(false);
          pushToast({
            tone: "success",
            title: "User created",
            description: `${created.displayName} (${created.login})`,
          });
          await usersPage.refresh();
        }}
      />

      {/* Edit User Drawer */}
      <EditUserDrawer
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onUpdated={async (updated) => {
          setEditingUser(null);
          pushToast({
            tone: "success",
            title: "User updated",
            description: `${updated.displayName} · ${updated.status} · ${updated.platformRole}`,
          });
          await usersPage.refresh();
        }}
      />
    </div>
  );
}

function CreateUserDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (user: AdminUser) => Promise<void>;
}) {
  const [displayName, setDisplayName] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [platformRole, setPlatformRole] = useState<PlatformRole>("USER");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName("");
    setLogin("");
    setPassword("");
    setShowPassword(false);
    setPlatformRole("USER");
    setPhone("");
    setBio("");
    setError(null);
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!displayName.trim()) {
      setError("Display name is required.");
      return;
    }
    if (!login.trim() || !login.includes("@")) {
      setError("Valid email address is required.");
      return;
    }
    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateUserRequest = {
        displayName: displayName.trim(),
        login: login.trim().toLowerCase(),
        password,
        platformRole,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(bio.trim() ? { bio: bio.trim() } : {}),
      };
      const created = await apiClient.post<AdminUser>("/admin/users", payload);
      await onCreated(created);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Create user"
      description="Provision a new platform account."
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

        <div>
          <label htmlFor="cu-name" className="block text-xs font-medium text-zinc-700">
            Display name *
          </label>
          <input
            id="cu-name"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Alex Rivera"
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="cu-email" className="block text-xs font-medium text-zinc-700">
            Email (login) *
          </label>
          <input
            id="cu-email"
            type="email"
            required
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="alex@example.com"
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="cu-pass" className="block text-xs font-medium text-zinc-700">
            Password (12–128 chars) *
          </label>
          <div className="relative mt-1">
            <input
              id="cu-pass"
              type={showPassword ? "text" : "password"}
              required
              minLength={12}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full rounded-lg border border-zinc-300 py-2 pr-10 pl-3 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-700"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="cu-role" className="block text-xs font-medium text-zinc-700">
            Platform role
          </label>
          <select
            id="cu-role"
            value={platformRole}
            onChange={(e) => setPlatformRole(e.target.value as PlatformRole)}
            className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
          >
            <option value="USER">USER (standard / gym staff / member)</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN (platform operator)</option>
          </select>
        </div>

        <div>
          <label htmlFor="cu-phone" className="block text-xs font-medium text-zinc-700">
            Phone
          </label>
          <input
            id="cu-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="cu-bio" className="block text-xs font-medium text-zinc-700">
            Bio
          </label>
          <textarea
            id="cu-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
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
            {submitting ? "Creating..." : "Create user"}
          </button>
        </div>
      </form>
    </Drawer>
  );
}

function EditUserDrawer({
  user,
  onClose,
  onUpdated,
}: {
  user: AdminUser | null;
  onClose: () => void;
  onUpdated: (user: AdminUser) => Promise<void>;
}) {
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [status, setStatus] = useState<UserStatus>("ACTIVE");
  const [platformRole, setPlatformRole] = useState<PlatformRole>("USER");
  const [confirmDeactivateOpen, setConfirmDeactivateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    setPhone(user.phone ?? "");
    setBio(user.bio ?? "");
    setStatus(user.status);
    setPlatformRole(user.platformRole);
    setError(null);
    setConfirmDeactivateOpen(false);
  }, [user]);

  const executeUpdate = async () => {
    if (!user) return;
    setError(null);
    setSubmitting(true);
    try {
      const payload: UpdateUserRequest = {
        displayName: displayName.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        status,
        platformRole,
      };
      const updated = await apiClient.patch<AdminUser>(
        `/admin/users/${user.id}`,
        payload,
      );
      setConfirmDeactivateOpen(false);
      await onUpdated(updated);
    } catch (err) {
      setConfirmDeactivateOpen(false);
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!displayName.trim()) {
      setError("Display name is required.");
      return;
    }

    // Confirm deactivation when transitioning ACTIVE -> INACTIVE
    if (user.status === "ACTIVE" && status === "INACTIVE") {
      setConfirmDeactivateOpen(true);
      return;
    }

    await executeUpdate();
  };

  return (
    <>
      <Drawer
        open={user !== null}
        onClose={onClose}
        title={user ? `Edit ${user.displayName}` : "Edit user"}
        description={user?.login}
      >
        {user ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                {error}
              </div>
            ) : null}

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs text-zinc-600 space-y-1">
              <div>
                <span className="text-zinc-500">Last sign-in:</span>{" "}
                <strong className="font-medium text-zinc-800 tabular-nums">
                  {formatTimestamp(user.lastLoginAt)}
                </strong>
              </div>
              <div>
                <span className="text-zinc-500">Last active:</span>{" "}
                <strong className="font-medium text-zinc-800 tabular-nums">
                  {formatTimestamp(user.lastSeenAt)}
                </strong>
              </div>
            </div>

            <div>
              <label htmlFor="eu-name" className="block text-xs font-medium text-zinc-700">
                Display name *
              </label>
              <input
                id="eu-name"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="eu-status" className="block text-xs font-medium text-zinc-700">
                  Account status
                </label>
                <select
                  id="eu-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UserStatus)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>

              <div>
                <label htmlFor="eu-role" className="block text-xs font-medium text-zinc-700">
                  Platform role
                </label>
                <select
                  id="eu-role"
                  value={platformRole}
                  onChange={(e) => setPlatformRole(e.target.value as PlatformRole)}
                  className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="USER">USER</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="eu-phone" className="block text-xs font-medium text-zinc-700">
                Phone
              </label>
              <input
                id="eu-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="eu-bio" className="block text-xs font-medium text-zinc-700">
                Bio
              </label>
              <textarea
                id="eu-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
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
                {submitting ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={confirmDeactivateOpen}
        onClose={() => setConfirmDeactivateOpen(false)}
        onConfirm={() => void executeUpdate()}
        title="Confirm account deactivation"
        message={`Deactivating ${user?.displayName ?? "this user"} (${user?.login ?? ""}) immediately revokes all active refresh sessions and blocks sign-in.`}
        confirmLabel="Deactivate user"
        confirmTone="danger"
        submitting={submitting}
      />
    </>
  );
}

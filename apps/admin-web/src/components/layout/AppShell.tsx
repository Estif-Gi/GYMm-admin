import {
  Activity,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../lib/api";
import { useUiStore } from "../../stores/ui-store";
import { Drawer } from "../ui/Drawer";
import { Toaster } from "../ui/Toaster";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/gyms", label: "Gyms", icon: Building2, end: false },
  { to: "/users", label: "Users", icon: Users, end: false },
  { to: "/audit", label: "Audit activity", icon: Activity, end: false },
] as const;

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Primary navigation" className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive
                ? "bg-indigo-50 text-indigo-800"
                : "text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-900"
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const { mobileNavOpen, setMobileNavOpen } = useUiStore();

  return (
    <div className="min-h-screen bg-[#faf9f6] text-zinc-900 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-zinc-200 lg:bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-zinc-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-700 text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-zinc-900">
              Gym Platform
            </p>
            <p className="text-[11px] font-medium text-zinc-500">
              Super Admin Console
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <NavList />
        </div>

        <div className="border-t border-zinc-200 p-4">
          <div className="mb-3 min-w-0">
            <p className="truncate text-sm font-medium text-zinc-900">
              {user?.displayName ?? "Super Admin"}
            </p>
            <p className="truncate text-xs text-zinc-500">{user?.login}</p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-50"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold text-zinc-900">
            Gym Platform · Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          aria-label="Sign out"
          className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Sign out
        </button>
      </header>

      {/* Mobile drawer */}
      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        title="Navigation"
        description={user?.login}
        side="left"
      >
        <NavList onNavigate={() => setMobileNavOpen(false)} />
      </Drawer>

      {/* Main workspace */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      <Toaster />
    </div>
  );
}

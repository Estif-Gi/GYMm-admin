import { GymDetailPage } from "./pages/GymDetailPage";
import { MotionConfig } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { authStore, useAuth } from "./lib/api";
import { AuditActivityPage } from "./pages/AuditActivityPage";
import { GymsPage } from "./pages/GymsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SignInPage } from "./pages/SignInPage";
import { UsersPage } from "./pages/UsersPage";

function AdminGate() {
  const { status, platformRole } = useAuth();

  useEffect(() => {
    void authStore.getState().restoreSession();
  }, []);

  if (status === "idle" || status === "restoring") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#faf9f6] px-4 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-sm">
          <ShieldCheck className="h-5 w-5 animate-pulse" />
        </div>
        <p className="mt-3 text-sm font-medium text-zinc-700">
          Restoring session...
        </p>
      </div>
    );
  }

  if (status !== "authenticated" || platformRole !== "SUPER_ADMIN") {
    return <SignInPage />;
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/gyms" element={<GymsPage />} />
        <Route path="/gyms/:gymId" element={<GymDetailPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/audit" element={<AuditActivityPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AdminGate />
      </BrowserRouter>
    </MotionConfig>
  );
}

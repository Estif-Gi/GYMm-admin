import { Eye, EyeOff, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { formatApiError, useAuth } from "../lib/api";

export function SignInPage() {
  const { status, user, platformRole, login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isSignedInNonAdmin =
    status === "authenticated" && platformRole !== "SUPER_ADMIN";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim().replace(/[\s()-]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(trimmedEmail)) {
      setFormError("Enter a valid phone number with country code, e.g. +254712345678.");
      return;
    }
    if (!password) {
      setFormError("Enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
    } catch (err) {
      setFormError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#faf9f6] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
              Gym Platform Admin
            </h1>
            <p className="text-sm text-zinc-500">
              Super Admin operations console
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
          {isSignedInNonAdmin ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
              >
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="font-semibold">Access denied</p>
                  <p className="mt-1 text-rose-800">
                    Signed in as <span className="font-medium">{user?.login}</span>,
                    but this account does not have the{" "}
                    <code className="rounded bg-rose-100 px-1 py-0.5 text-xs">
                      SUPER_ADMIN
                    </code>{" "}
                    platform role required for Admin routes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition hover:bg-zinc-50"
              >
                Sign out and switch account
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Sign in to continue
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Use your Super Admin credentials to manage gyms, owners, and
                  platform users.
                </p>
              </div>

              {formError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
                >
                  {formError}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-zinc-700"
                >
                  Phone number (with country code)
                </label>
                <input
                  id="login-email"
                  type="tel"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="+254712345678"
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-zinc-700"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="block w-full rounded-lg border border-zinc-300 bg-white py-2 pr-10 pl-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-zinc-500">
          First-time setup? Provision the initial Super Admin using the backend{" "}
          <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-zinc-700">
            bun run bootstrap
          </code>{" "}
          command.
        </p>
      </div>
    </div>
  );
}

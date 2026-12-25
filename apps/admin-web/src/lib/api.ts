import {
  ApiClientError,
  createApiClient,
  createAuthStore,
  type AdminUser,
  type ApiClient,
  type CursorPage,
  type PlatformRole,
  type UserProfile,
} from "@gym/shared";
import { useStore } from "zustand";

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
export const API_BASE_URL =
  rawBaseUrl && rawBaseUrl.trim().length > 0
    ? rawBaseUrl.trim()
    : "http://localhost:3000/api/v1";

export const apiClient = createApiClient({
  baseUrl: API_BASE_URL,
  onSessionExpired: () => {
    authStore.getState().clearSession("Your session expired. Please sign in again.");
  },
});

/**
 * Backend `/auth/login` and `/me` serialize `userView` without `platformRole`.
 * Probe `/admin/users?limit=1` so the server's `requireSuperAdmin` middleware
 * remains the source of truth for Super Admin gating.
 */
async function resolvePlatformRole(
  client: ApiClient,
  user: UserProfile,
): Promise<PlatformRole | null> {
  if (user.platformRole) {
    return user.platformRole;
  }
  try {
    await client.get<CursorPage<AdminUser>>("/admin/users", {
      query: { limit: 1 },
    });
    return "SUPER_ADMIN";
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 403) {
      return "USER";
    }
    throw err;
  }
}

export const authStore = createAuthStore({
  apiClient,
  resolvePlatformRole,
});

export function useAuth() {
  return useStore(authStore);
}

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "Invalid phone number with country code or password, or your account is inactive.",
  PLATFORM_ADMIN_REQUIRED: "Access denied. This console requires a Super Admin account.",
  AUTH_REQUIRED: "Authentication required. Please sign in.",
  SESSION_REVOKED: "Your session has been revoked. Please sign in again.",
  REFRESH_REQUIRED: "Your session has expired. Please sign in again.",
  REFRESH_REVOKED: "Your session has expired. Please sign in again.",
  ACCOUNT_INACTIVE: "This account is inactive.",
  LAST_SUPER_ADMIN:
    "Safeguard triggered: you cannot deactivate or demote the final active Super Admin.",
  OWNER_NOT_FOUND: "The selected owner user was not found or is inactive.",
  USER_NOT_FOUND: "User not found or is inactive.",
  GYM_NOT_FOUND: "Gym not found.",
  DUPLICATE_OR_DAILY_LIMIT:
    "A record with this unique value (such as phone number or gym slug) already exists.",
  VALIDATION_ERROR: "Please check the highlighted fields and try again.",
  CSRF_HEADER_REQUIRED: "CSRF protection header missing.",
  ORIGIN_DENIED: "Request origin was denied by the API.",
};

export function formatApiError(err: unknown): string {
  if (err instanceof ApiClientError) {
    if (err.code === "VALIDATION_ERROR" && err.issues && err.issues.length > 0) {
      const detail = err.issues
        .map((i) => `${i.path.join(".") || "field"}: ${i.message}`)
        .join("; ");
      return `Validation error: ${detail}`;
    }
    return ERROR_MESSAGES[err.code] ?? `Request failed (${err.code})`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "An unexpected error occurred.";
}

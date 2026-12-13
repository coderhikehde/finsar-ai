import createClient from "openapi-fetch";
import type { paths } from "@/lib/api-schema";
import { SESSION_STORAGE_KEY } from "@/lib/session-storage";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

export const apiClient = createClient<paths>({ baseUrl: API_BASE });

apiClient.use({
  onRequest({ request }) {
    if (typeof window === "undefined") {
      return request;
    }
    try {
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return request;
      const token = (JSON.parse(raw) as { accessToken?: string }).accessToken;
      if (token) {
        request.headers.set("Authorization", `Bearer ${token}`);
      }
    } catch {
      // A malformed local session is handled by the auth provider.
    }
    return request;
  }
});

export { API_BASE };

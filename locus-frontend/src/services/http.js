import { API_BASE_URL } from "../config/api";
import { supabase } from "./supabase";

export function apiUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL.replace(/\/+$/, "")}${normalizedPath}`;
}

// Bearer token of the signed-in user
export async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Error from a failed API response
export async function responseError(res, fallback = "Request failed.") {
  const body = await res.json().catch(() => null);
  const error = new Error(
    res.status === 401
      ? "Your session has expired. Please sign in again."
      : body?.detail || body?.error || `${fallback} (${res.status})`
  );
  error.status = res.status;
  error.code = body?.code || null;
  error.data = body;
  return error;
}

export async function requestJson(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.auth ? await authHeaders() : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) throw await responseError(response);
  return response.json().catch(() => ({}));
}

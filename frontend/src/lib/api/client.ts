import { API_URL } from "@/lib/utils";

let csrfToken: string | null = null;

async function ensureCsrf() {
  if (csrfToken) return csrfToken;
  const res = await fetch(`${API_URL}/api/auth/csrf/`, {
    credentials: "include",
  });
  if (res.ok) {
    const data = await res.json();
    csrfToken = data.csrfToken;
  }
  return csrfToken;
}

export class ApiError extends Error {
  status: number;
  payload: unknown;
  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (method !== "GET" && method !== "HEAD") {
    const token = await ensureCsrf();
    if (token) headers.set("X-CSRFToken", token);
  }

  let res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && !path.includes("/auth/login") && !path.includes("/auth/refresh")) {
    const refreshed = await fetch(`${API_URL}/api/auth/refresh/`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRFToken": (await ensureCsrf()) || "" },
    });
    if (refreshed.ok) {
      res = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
        credentials: "include",
      });
    }
  }

  if (!res.ok) {
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = await res.text();
    }
    const detail =
      typeof payload === "object" && payload && "detail" in payload
        ? String((payload as { detail: unknown }).detail)
        : res.statusText;
    throw new ApiError(detail, res.status, payload);
  }

  if (res.status === 204) return undefined as T;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return res.blob() as Promise<T>;
}

/** Multipart upload helper — do not set Content-Type (browser sets boundary). */
export async function apiForm<T = unknown>(
  path: string,
  formData: FormData,
  method: "POST" | "PUT" | "PATCH" = "POST"
): Promise<T> {
  const headers = new Headers();
  const token = await ensureCsrf();
  if (token) headers.set("X-CSRFToken", token);

  let res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: formData,
    credentials: "include",
  });

  if (res.status === 401) {
    const refreshed = await fetch(`${API_URL}/api/auth/refresh/`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRFToken": (await ensureCsrf()) || "" },
    });
    if (refreshed.ok) {
      res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: formData,
        credentials: "include",
      });
    }
  }

  if (!res.ok) {
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = await res.text();
    }
    const detail =
      typeof payload === "object" && payload && "detail" in payload
        ? String((payload as { detail: unknown }).detail)
        : res.statusText;
    throw new ApiError(detail, res.status, payload);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

import { API_BASE_URL } from "../config/apiConfig";

const API_BASE = `${API_BASE_URL}/api/admin`;

export async function adminFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem("ishavya_admin_token");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const normalizedEndpoint = endpoint.startsWith("/onboarding")
    ? `/desk${endpoint}`
    : endpoint;

  const controller = new AbortController();
  const timeoutMs = 15000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${normalizedEndpoint}`, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new Error("Request timed out (15s). Please check that the backend server is running and try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const contentType = res.headers.get("content-type") || "";
  let data: any = {};

  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    if (res.status === 413) {
      throw new Error("Product image or payload is too large (413). Please use an image URL or smaller image file.");
    }
    throw new Error(`Server error (${res.status}). Please check backend logs or restart backend server.`);
  }

  if (!res.ok) {
    throw new Error(data.error || "An error occurred during request execution");
  }

  return data;
}

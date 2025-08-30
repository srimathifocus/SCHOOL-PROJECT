// Simple API helper with JWT support
export const API_BASE =
  (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000/api";

let authToken: string | null = null;

export function setToken(token: string | null) {
  authToken = token;
}

async function request(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text as unknown as any;
  }

  if (res.status === 401) {
    throw new Error((data && data.message) || "Unauthorized");
  }
  if (!res.ok) {
    const errorMessage =
      data && data.message
        ? `HTTP ${res.status}: ${data.message}`
        : `HTTP ${res.status}`;

    const err: any = new Error(errorMessage);
    if (data && data.details) err.details = data.details;

    // Log additional context for debugging
    console.error(`API Error ${res.status}:`, {
      url: `${API_BASE}${path}`,
      status: res.status,
      statusText: res.statusText,
      data: data,
      headers: Object.fromEntries(res.headers.entries()),
    });

    // Log detailed validation errors if available
    if (data && data.details) {
      console.error("Validation details:", data.details);
    }

    throw err;
  }

  return data as any;
}

export function get<T = any>(path: string): Promise<T> {
  return request(path, { method: "GET" });
}

export function post<T = any>(path: string, body?: any): Promise<T> {
  return request(path, {
    method: "POST",
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function put<T = any>(path: string, body?: any): Promise<T> {
  return request(path, {
    method: "PUT",
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function del<T = any>(path: string): Promise<T> {
  return request(path, { method: "DELETE" });
}

// Helper function for file uploads
export async function uploadFile<T = any>(
  path: string,
  file: File,
  additionalFields?: Record<string, string>
): Promise<T> {
  const formData = new FormData();
  formData.append("file", file);

  if (additionalFields) {
    Object.entries(additionalFields).forEach(([key, value]) => {
      formData.append(key, value);
    });
  }

  const headers: Record<string, string> = {};
  if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers,
    body: formData,
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text as unknown as any;
  }

  if (res.status === 401) {
    throw new Error((data && data.message) || "Unauthorized");
  }
  if (!res.ok) {
    const errorMessage =
      data && data.message
        ? `HTTP ${res.status}: ${data.message}`
        : `HTTP ${res.status}`;

    const err: any = new Error(errorMessage);
    if (data && data.details) err.details = data.details;

    console.error(`Upload Error ${res.status}:`, {
      url: `${API_BASE}${path}`,
      status: res.status,
      statusText: res.statusText,
      data: data,
      headers: Object.fromEntries(res.headers.entries()),
    });

    throw err;
  }

  return data as T;
}

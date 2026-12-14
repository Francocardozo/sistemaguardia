const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  return '';
};

export const API_BASE = getBaseUrl();

export async function apiFetch<T>(path: string, options?: RequestInit, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = Array.isArray(data?.detail)
        ? data.detail.map((d: any) => d.msg).join(' • ')
        : data?.detail;
      throw new Error(detail || `Error HTTP ${res.status}`);
    }
    return data as T;
  } finally {
    clearTimeout(id);
  }
}

export function getWebSocketUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/guardia`;
}

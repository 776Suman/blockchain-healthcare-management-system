const API = process.env.REACT_APP_API_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:5000" : "");
export async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, { ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

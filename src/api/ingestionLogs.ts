export interface IngestionJobLogItem {
  id: number;
  file_name: string;
  checksum: string;
  uploaded_by: number | null;
  status: "pending" | "processing" | "processed" | "partial" | "failed" | "duplicate";
  total_rows: number;
  accepted_count: number;
  quarantined_count: number;
  retry_count: number;
  archive_path: string;
  quarantine_path: string;
  error_summary: Array<Record<string, unknown>>;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
}

export interface IngestionLogFilters {
  status?: string;
  file_name?: string;
  from_date?: string;
  to_date?: string;
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token =
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("access_token");
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchIngestionLogs(
  filters: IngestionLogFilters = {}
): Promise<IngestionJobLogItem[]> {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
  const params = new URLSearchParams();

  if (filters.status) params.set("status", filters.status);
  if (filters.file_name?.trim()) params.set("file_name", filters.file_name.trim());
  if (filters.from_date) params.set("from_date", filters.from_date);
  if (filters.to_date) params.set("to_date", filters.to_date);

  const query = params.toString();
  const url = `${baseUrl}/api/ingestion/logs/${query ? `?${query}` : ""}`;

  const res = await fetch(url, {
    credentials: "include",
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch ingestion logs (${res.status})`);
  }

  const data = await res.json();
  return Array.isArray(data) ? data : (data.results ?? []);
}

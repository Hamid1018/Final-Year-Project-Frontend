import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FiRefreshCw, FiSearch } from "react-icons/fi";
import {
  fetchIngestionLogs,
  type IngestionJobLogItem,
} from "../api/ingestionLogs";

const STATUS_BADGE: Record<IngestionJobLogItem["status"], string> = {
  pending: "bg-slate-100 text-slate-700",
  processing: "bg-blue-100 text-blue-700",
  processed: "bg-emerald-100 text-emerald-700",
  partial: "bg-amber-100 text-amber-800",
  failed: "bg-rose-100 text-rose-700",
  duplicate: "bg-purple-100 text-purple-700",
};

export default function IngestionLogsPage() {
  const [logs, setLogs] = useState<IngestionJobLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [status, setStatus] = useState("");
  const [fileName, setFileName] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchIngestionLogs({
        status,
        file_name: fileName,
        from_date: fromDate,
        to_date: toDate,
      });
      setLogs(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load logs");
    } finally {
      setLoading(false);
    }
  }, [status, fileName, fromDate, toDate]);

  useEffect(() => {
    loadLogs();
  }, [status, fromDate, toDate, loadLogs]);

  const summary = useMemo(() => {
    return logs.reduce(
      (acc, item) => {
        acc.jobs += 1;
        acc.accepted += item.accepted_count || 0;
        acc.quarantined += item.quarantined_count || 0;
        acc.retries += item.retry_count || 0;
        return acc;
      },
      { jobs: 0, accepted: 0, quarantined: 0, retries: 0 }
    );
  }, [logs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  const handleReset = () => {
    setStatus("");
    setFileName("");
    setFromDate("");
    setToDate("");
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Ingestion Monitoring History
          </h1>
          <p className="text-sm text-slate-500">
            Track file jobs, retries, quarantine routing, and RBAC-scoped logs
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Total Jobs</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">{summary.jobs}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Accepted Rows</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-700">{summary.accepted}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Quarantined Rows</div>
          <div className="mt-1 text-2xl font-semibold text-amber-700">{summary.quarantined}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Retries</div>
          <div className="mt-1 text-2xl font-semibold text-blue-700">{summary.retries}</div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-5"
      >
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="processed">Processed</option>
          <option value="partial">Partial Quarantine</option>
          <option value="failed">Failed</option>
          <option value="duplicate">Duplicate</option>
        </select>

        <div className="relative">
          <FiSearch className="pointer-events-none absolute top-3 left-3 text-slate-400" />
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="File name..."
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-800"
          />
        </div>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
        />

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Filter"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-4 py-3">File</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Rows (Acc / Quar)</th>
              <th className="px-4 py-3">Retries</th>
              <th className="px-4 py-3">Archive / Quarantine Path</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 && !loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No ingestion job logs match the selected filters.
                </td>
              </tr>
            ) : (
              logs.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{row.file_name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[row.status]}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {row.accepted_count} / {row.quarantined_count}{" "}
                    <span className="text-slate-400">({row.total_rows})</span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{row.retry_count}</td>
                  <td className="max-w-xs truncate px-4 py-3 font-mono text-xs text-slate-600">
                    {row.archive_path || row.quarantine_path || "-"}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// SqlQueryModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { RxCross1 } from "react-icons/rx";

export default function SqlQueryModal({
  show,
  onHide,
  initialQuery = "",
  onQueryChange,
  onSaveVariables   // ← New prop to send variables back
}) {
  const [loading, setLoading] = useState(false);
  const [db, setDb] = useState(null);
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    const fetchDb = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get("db-structure/");
        if (!res.ok) {
          toast.error(extractErrorMessage(res?.data) || "Failed to load DB structure");
          return;
        }
        if (active) setDb(res?.data);
      } catch (err) {
        toast.error(err?.message || "Failed to load DB structure");
      } finally {
        setLoading(false);
      }
    };

    fetchDb();
    return () => { active = false; };
  }, []);

  const sampleQuery = useMemo(() => {
    const firstTable = db?.tables?.[0];
    if (!firstTable) return "-- Write your SQL here\n-- Example:\n-- SELECT * FROM table_name LIMIT 100;";
    const cols = (firstTable?.fields || []).map((f) => f.name).slice(0, 5);
    const colsStr = cols.length ? cols.join(", ") : "*";
    return `-- Example based on ${firstTable.table_name}\nSELECT ${colsStr} \nFROM ${firstTable.table_name} \nLIMIT 100;`;
  }, [db]);

  const handleUseSample = () => {
    setQuery(sampleQuery);
    if (onQueryChange) onQueryChange(sampleQuery);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(query || "");
      toast.success("Query copied to clipboard");
    } catch (e) {
      toast.error("Failed to copy query");
    }
  };

  const handleSave = () => {
    if (onQueryChange) onQueryChange(query);

    // normalize & remove zero-width chars
    const cleanQuery = (query || "")
      .normalize("NFKC")
      .replace(/[\u200B-\u200F\uFEFF]/g, "")
      .trim();

    const columns = new Set();
    const vars = new Set();

    // 1) Extract variables (three formats)
    // %(var)s
    const pythonFmtRe = /%\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\)\s*s/g;
    let m;
    while ((m = pythonFmtRe.exec(cleanQuery)) !== null) {
      vars.add(m[1]);
    }

    // :var  (avoid matching ::)
    const colonRe = /(^|[^:]):([a-zA-Z_][a-zA-Z0-9_]*)/g;
    while ((m = colonRe.exec(cleanQuery)) !== null) {
      if (m[2]) vars.add(m[2]);
    }

    // {{ var }}
    const mustacheRe = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
    while ((m = mustacheRe.exec(cleanQuery)) !== null) {
      vars.add(m[1]);
    }

    // 2) Extract columns from the SELECT clause only
    // Find the SELECT ... FROM segment (non-greedy)
    const selectRe = /select\s+([\s\S]*?)\s+from\s+/i;
    const sel = selectRe.exec(cleanQuery);
    if (sel && sel[1]) {
      const colsPart = sel[1].trim();

      // Split top-level commas only (ignore commas inside parentheses)
      const tokens = [];
      let cur = "";
      let depth = 0;
      for (let i = 0; i < colsPart.length; i++) {
        const ch = colsPart[i];
        if (ch === "(") {
          depth++;
          cur += ch;
        } else if (ch === ")") {
          depth = Math.max(0, depth - 1);
          cur += ch;
        } else if (ch === "," && depth === 0) {
          tokens.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      if (cur.trim()) tokens.push(cur.trim());

      // SQL keywords to ignore when picking identifier
      const sqlKeywords = new Set([
        "select", "from", "where", "group", "by", "order", "limit", "as", "distinct",
        "on", "join", "left", "right", "inner", "outer", "having", "union", "all"
      ]);

      // For each token, try to get the column name:
      // - handle "table.col AS alias"
      // - handle "col AS alias"
      // - handle "function(col) AS alias" -> extract inner identifier last
      tokens.forEach((token) => {
        if (!token) return;

        // remove trailing "AS alias" or " alias"
        let t = token.replace(/\s+AS\s+[\w$]+$/i, "").replace(/\s+["'`]?[_A-Za-z0-9$]+["'`]?$/i, "").trim();

        // If token is "*", ignore
        if (t === "*" || t === "COUNT(*)") return;

        // Find all identifier-like parts in token and pick the last meaningful one
        const idMatches = t.match(/[a-zA-Z_][a-zA-Z0-9_]*/g);
        if (idMatches && idMatches.length) {
          // take last identifier that is not a SQL keyword and not a common function name
          const fnNames = new Set(["count", "sum", "avg", "min", "max", "coalesce", "lower", "upper", "trim"]);
          for (let i = idMatches.length - 1; i >= 0; i--) {
            const candidate = idMatches[i];
            const candLower = candidate.toLowerCase();
            if (sqlKeywords.has(candLower)) continue;
            if (fnNames.has(candLower)) continue;
            // if candidate looks like a number skip (shouldn't happen)
            if (/^\d+$/.test(candidate)) continue;
            // add candidate as column
            columns.add(candidate);
            break;
          }
        }
      });
    }

    // 3) Combine columns + vars, return as array (deduped)
    const combined = Array.from(new Set([...columns, ...vars]));

    // send back
    if (onSaveVariables) {
      onSaveVariables(combined);
    }

    onHide();
  };


  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100" onClick={onHide}>
      <div className="bg-white rounded-lg shadow-lg w-full max-w-[1000px] min-w-[320px]" onClick={(e) => e.stopPropagation()}>
        {loading && <LoadingOverlay />}

        {/* Header */}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <div className="flex items-center gap-3">
            <h2 className="text-white text-xl font-semibold">SQL Editor</h2>
            <span className="text-white/80 text-sm hidden sm:inline">Write SQLite queries with :param</span>
          </div>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={onHide} />
        </div>

        {/* Body */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 max-h-[calc(100vh-220px)] overflow-hidden">
          {/* Schema */}
          <div className="md:col-span-5 border rounded-md overflow-auto p-3 max-h-[calc(100vh-260px)]">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">Database Structure</h3>
              <button type="button" className="btn_outline_primary" onClick={handleUseSample}>Use sample</button>
            </div>
            {!db && !loading && <div className="text-sm text-gray-500">No structure available</div>}
            {db?.tables?.map((t, i) => (
              <div key={i} className="mb-3">
                <div className="font-medium text-primary-700">{t.table_name}</div>
                <ul className="list-disc list-inside text-sm text-gray-700 mt-1">
                  {(t.fields || []).map((f) => (
                    <li key={`${t.table_name}.${f.name}`}>
                      <span className="font-mono">{f.name}</span>
                      <span className="text-gray-500"> : {f.type}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Editor */}
          <div className="md:col-span-7 border rounded-md overflow-hidden">
            <Editor
              height="calc(100vh - 260px)"
              defaultLanguage="sql"
              theme="vs-dark"
              value={query || ""}
              onChange={(v) => {
                const val = v || "";
                setQuery(val);
                if (onQueryChange) onQueryChange(val);
              }}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                lineNumbers: "on",
                wordWrap: "on",
                automaticLayout: true,
              }}
            />
          </div>
        </div>

        {/* Footer - Changed "Close" to "Save" */}
        <div className="px-4 py-3 border-t flex justify-end gap-3">
          <button className="btn_outline_primary" type="button" onClick={handleCopy}>Copy query</button>
          <button className="btn_primary" type="button" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
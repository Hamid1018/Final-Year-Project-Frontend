import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LuArrowLeft,
  LuBookOpen,
  LuBot,
  LuChevronDown,
  LuChevronUp,
  LuExternalLink,
  LuFileText,
  LuHistory,
  LuInfo,
  LuLoaderCircle,
  LuPlus,
  LuSend,
  LuShieldCheck,
  LuSparkles,
  LuTrash2,
  LuTriangleAlert,
  LuX,
} from "react-icons/lu";
import {
  askSopQuestion,
  deleteSopSession,
  fetchIndexedSopDocuments,
  fetchSopDocumentDetail,
  fetchSopIndexStatus,
  fetchSopSessionDetail,
  fetchSopSessions,
  triggerSopReindex,
} from "../api/sopChatApi";

const STARTER_QUESTIONS = [
  "What should I do if an instrument calibration is overdue?",
  "How should samples failing receipt inspection be handled?",
  "What actions are required on Westgard rejection rules?",
  "How do I issue an amended test report under Clause 7.8.8?",
];

const MAX_QUESTION_LENGTH = 1500;

function formatShortTime(isoStr) {
  if (!isoStr) return "";
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return String(isoStr);
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatShortDate(dateStr) {
  if (!dateStr) return "N/A";
  const parts = String(dateStr).split("-");
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return String(dateStr);
}

/**
 * Safely renders **bold** segments and interactive [S#] citation pills without HTML injection.
 */
function renderInlineTokens(text, messageId, onCitationClick, validLabels) {
  const regex = /(\*\*[^*]+\*\*|\[S\d+\])/g;
  const parts = String(text || "").split(regex);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-gray-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const citeMatch = /^\[(S\d+)\]$/.exec(part);
    if (citeMatch && validLabels.has(citeMatch[1])) {
      const label = citeMatch[1];
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onCitationClick(messageId, label)}
          className="mx-0.5 inline-flex items-center rounded bg-[#EAF0FC] px-1.5 py-0.5 text-[11px] font-semibold text-[#3056A3] hover:bg-[#D4E2FA] transition-colors align-baseline"
          title={`Inspect citation ${label}`}
        >
          {label}
        </button>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedAnswer({ content, messageId, citations, onCitationClick }) {
  const validLabels = new Set((citations || []).map((c) => c.citation_label));
  const lines = String(content || "").split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed text-gray-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4370C5]" />
              <div className="flex-1">
                {renderInlineTokens(
                  line.replace(/^[-*•]\s+/, ""),
                  messageId,
                  onCitationClick,
                  validLabels
                )}
              </div>
            </div>
          );
        }
        return (
          <p key={idx}>
            {renderInlineTokens(line, messageId, onCitationClick, validLabels)}
          </p>
        );
      })}
    </div>
  );
}

function AccessBadge({ level }) {
  if (!level || level === "standard") return null;
  const isConf = level === "confidential";
  return (
    <span
      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
        isConf
          ? "bg-[#FEF0F1] border border-[#F5B7BC] text-[#B91C1C]"
          : "bg-[#FEFCE6] border border-[#F5E0A0] text-[#8C6500]"
      }`}
    >
      {level}
    </span>
  );
}

function CitationCard({ citation, expanded, onToggle, onOpenDocument, domId }) {
  const sectionLabel = citation.section_number
    ? `Sec ${citation.section_number}${citation.section_title ? ` · ${citation.section_title}` : ""}`
    : citation.section_title || `Section ${citation.chunk_index + 1}`;

  return (
    <div
      id={domId}
      className={`rounded-lg border transition-colors ${
        expanded
          ? "border-[#4370C5] bg-[#F5F8FE]"
          : "border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#BFD0F2]"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
        aria-expanded={expanded}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center rounded bg-[#4370C5] px-1.5 py-0.5 text-[10px] font-bold text-white">
            {citation.citation_label}
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-gray-800">
              {citation.document_code} <span className="font-normal text-gray-500">v{citation.version}</span>
              {citation.iso17025_clause ? (
                <span className="ml-1.5 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#3056A3] border border-[#DCE6FA]">
                  Clause {citation.iso17025_clause}
                </span>
              ) : null}
            </div>
            <div className="truncate text-[11px] text-gray-500">
              {sectionLabel}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <AccessBadge level={citation.access_level} />
          {typeof citation.relevance_percentage === "number" && (
            <span className="rounded-full bg-[#EFF4E2] px-2 py-0.5 text-[10px] font-semibold text-[#4F6B1F]">
              {Math.round(citation.relevance_percentage)}%
            </span>
          )}
          {expanded ? (
            <LuChevronUp className="text-gray-500 text-sm" />
          ) : (
            <LuChevronDown className="text-gray-500 text-sm" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-[#DCE6FA] px-3 py-2.5 text-xs space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-gray-900">{citation.title}</p>
            {citation.is_synthetic && (
              <span className="shrink-0 rounded bg-[#FEFCE6] border border-[#F5E0A0] px-1.5 py-0.5 text-[10px] font-medium text-[#8C6500]">
                Demo SOP
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-gray-600">
            <div>
              <span className="font-medium text-gray-500">Version:</span> {citation.version}
            </div>
            <div>
              <span className="font-medium text-gray-500">Effective:</span>{" "}
              {formatShortDate(citation.effective_date)}
            </div>
            <div>
              <span className="font-medium text-gray-500">Page:</span> {citation.page_number || 1}
            </div>
            <div>
              <span className="font-medium text-gray-500">Clause:</span>{" "}
              {citation.iso17025_clause || "N/A"}
            </div>
            {citation.owner_role && (
              <div className="col-span-2">
                <span className="font-medium text-gray-500">Owner:</span> {citation.owner_role}
              </div>
            )}
          </div>

          {citation.excerpt && (
            <blockquote className="rounded border-l-2 border-[#4370C5] bg-white px-2.5 py-2 text-[11.5px] leading-relaxed text-gray-700">
              “{citation.excerpt}”
            </blockquote>
          )}

          <button
            type="button"
            onClick={() => onOpenDocument(citation.document_id, citation.chunk_index)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#4370C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4370C5] hover:bg-[#EAF0FC] transition-colors"
          >
            <LuExternalLink className="text-xs" />
            View Full SOP Document
          </button>
        </div>
      )}
    </div>
  );
}

export default function SopAssistantDrawer({ open, onClose }) {
  const [viewMode, setViewMode] = useState("chat"); // "chat" | "history" | "documents" | "document"
  const [previousView, setPreviousView] = useState("chat");

  const [sessionId, setSessionId] = useState(null);
  const [sessionTitle, setSessionTitle] = useState("");
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [expandedCitations, setExpandedCitations] = useState({});
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [indexStatus, setIndexStatus] = useState(null);
  const [reindexing, setReindexing] = useState(false);
  const [indexNotice, setIndexNotice] = useState("");

  const [activeDocument, setActiveDocument] = useState(null);
  const [highlightedChunkIndex, setHighlightedChunkIndex] = useState(null);
  const [loadingDocDetail, setLoadingDocDetail] = useState(false);

  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && viewMode === "chat") {
      const timer = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(timer);
    }
  }, [open, viewMode]);

  useEffect(() => {
    if (open && viewMode === "chat") {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, open, viewMode]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setError("");
    try {
      const list = await fetchSopSessions();
      setSessions(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    setError("");
    try {
      const [list, stats] = await Promise.all([
        fetchIndexedSopDocuments(),
        fetchSopIndexStatus().catch(() => null),
      ]);
      setDocuments(list);
      setIndexStatus(stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  const handleBulkReindex = async () => {
    setReindexing(true);
    setError("");
    setIndexNotice("");
    try {
      const res = await triggerSopReindex({ force: true });
      setIndexStatus(res.stats ? { ...res.stats, embedding_backend: res.embedding_backend, can_manage_index: true } : indexStatus);
      const list = await fetchIndexedSopDocuments();
      setDocuments(list);
      setIndexNotice(
        `Reindexed ${res.indexed_documents} effective SOP(s) (${res.total_active_vectors} vectors) and excluded ${res.excluded_documents}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setReindexing(false);
    }
  };

  const handleOpenHistory = () => {
    setViewMode("history");
    loadSessions();
  };

  const handleOpenDocuments = () => {
    setViewMode("documents");
    loadDocuments();
  };

  const handleNewChat = () => {
    setSessionId(null);
    setSessionTitle("");
    setMessages([]);
    setExpandedCitations({});
    setError("");
    setViewMode("chat");
  };

  const handleSelectSession = async (id) => {
    setError("");
    setLoadingSessions(true);
    try {
      const detail = await fetchSopSessionDetail(id);
      setSessionId(detail.id);
      setSessionTitle(detail.title);
      setMessages(Array.isArray(detail.messages) ? detail.messages : []);
      setExpandedCitations({});
      setViewMode("chat");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleDeleteSession = async (e, id) => {
    e.stopPropagation();
    setError("");
    try {
      await deleteSopSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (sessionId === id) {
        handleNewChat();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenDocument = async (documentId, chunkIndex = null) => {
    setPreviousView(viewMode === "document" ? previousView : viewMode);
    setViewMode("document");
    setHighlightedChunkIndex(chunkIndex);
    setActiveDocument(null);
    setLoadingDocDetail(true);
    setError("");
    try {
      const detail = await fetchSopDocumentDetail(documentId);
      setActiveDocument(detail);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDocDetail(false);
    }
  };

  const handleToggleCitation = (messageId, label) => {
    const key = `${messageId}:${label}`;
    setExpandedCitations((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleInlineCitationClick = (messageId, label) => {
    const key = `${messageId}:${label}`;
    setExpandedCitations((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      const el = document.getElementById(`cite-${messageId}-${label}`);
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  };

  const submitQuestion = async (rawText) => {
    const trimmed = (rawText ?? question).trim();
    if (!trimmed || sending) return;

    setError("");
    setQuestion("");
    setSending(true);
    setViewMode("chat");

    const tempId = `temp-${Date.now()}`;
    const optimisticUserMsg = {
      id: tempId,
      role: "user",
      content: trimmed,
      citations: [],
      created_at_iso: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const result = await askSopQuestion({
        question: trimmed,
        sessionId,
      });
      setSessionId(result.session_id);
      setSessionTitle(result.session_title);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        result.user_message,
        result.assistant_message,
      ]);

      // Automatically expand the top citation so document details are immediately visible
      if (result.assistant_message?.id && result.citations?.length > 0) {
        const firstLabel = result.citations[0].citation_label;
        setExpandedCitations((prev) => ({
          ...prev,
          [`${result.assistant_message.id}:${firstLabel}`]: true,
        }));
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setQuestion(trimmed);
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleComposerKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitQuestion();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[1190] bg-slate-900/20 backdrop-blur-[1px] transition-opacity duration-200 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Right-side Slide-over Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="SOP AI Assistant"
        className={`fixed inset-y-0 right-0 z-[1200] flex w-full sm:w-[460px] md:w-[500px] flex-col bg-white border-l border-[#E5E7EB] shadow-2xl transition-transform duration-250 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3 bg-white">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4370C5] text-white shadow-sm">
              <LuBot className="text-lg" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-sm font-bold text-gray-900">
                  SOP AI Assistant
                </h2>
                <span className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-[#EAF0FC] px-2 py-0.5 text-[10px] font-semibold text-[#3056A3]">
                  <LuSparkles className="text-[10px]" />
                  A1-01
                </span>
              </div>
              <p className="truncate text-[11px] text-gray-500">
                {sessionTitle && viewMode === "chat"
                  ? sessionTitle
                  : "Effective ISO/IEC 17025 SOPs · Cited Answers"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleOpenDocuments}
              title="Indexed SOP Documents"
              aria-label="Indexed SOP Documents"
              className={`rounded-lg p-2 text-base transition-colors ${
                viewMode === "documents" || viewMode === "document"
                  ? "bg-[#EAF0FC] text-[#4370C5]"
                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              }`}
            >
              <LuBookOpen />
            </button>
            <button
              type="button"
              onClick={handleOpenHistory}
              title="Chat History"
              aria-label="Chat History"
              className={`rounded-lg p-2 text-base transition-colors ${
                viewMode === "history"
                  ? "bg-[#EAF0FC] text-[#4370C5]"
                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              }`}
            >
              <LuHistory />
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              title="New Conversation"
              aria-label="New Conversation"
              className="rounded-lg p-2 text-base text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
            >
              <LuPlus />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close SOP Assistant"
              aria-label="Close SOP Assistant"
              className="rounded-lg p-2 text-base text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LuX />
            </button>
          </div>
        </header>

        {/* Error Banner */}
        {error && (
          <div className="mx-3 mt-2.5 flex items-start gap-2 rounded-lg border border-red-200 bg-[#FEF0F1] px-3 py-2 text-xs text-red-700">
            <LuTriangleAlert className="mt-0.5 shrink-0 text-sm" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="text-red-500 hover:text-red-700"
              aria-label="Dismiss error"
            >
              <LuX />
            </button>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto bg-[#F7F7F7] px-4 py-3">
          {/* CHAT VIEW */}
          {viewMode === "chat" && (
            <>
              {messages.length === 0 ? (
                <div className="flex h-full flex-col justify-center py-4">
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF0FC] text-[#4370C5]">
                      <LuFileText className="text-xl" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900">
                      Ask questions about approved SOPs
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                      Search effective ISO/IEC 17025 Standard Operating Procedures and receive
                      advisory answers with exact document codes, versions, sections, and clause
                      citations.
                    </p>

                    <div className="mt-4 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                        Try asking
                      </p>
                      {STARTER_QUESTIONS.map((sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => submitQuestion(sample)}
                          className="block w-full rounded-lg border border-[#E5E7EB] bg-[#F9FBFF] px-3 py-2 text-left text-xs text-gray-700 hover:border-[#4370C5] hover:bg-[#EAF0FC] hover:text-[#214284] transition-colors"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pb-2">
                  {messages.map((msg) => {
                    const isUser = msg.role === "user";
                    if (isUser) {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#4370C5] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white shadow-sm">
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                            <p className="mt-1 text-right text-[10px] text-blue-100">
                              {formatShortTime(msg.created_at_iso)}
                            </p>
                          </div>
                        </div>
                      );
                    }

                    const citations = Array.isArray(msg.citations) ? msg.citations : [];
                    const clarificationOptions = Array.isArray(msg.clarification_options)
                      ? msg.clarification_options
                      : [];
                    const isNoEvidence = msg.generation_mode === "no_evidence";
                    const isClarification = msg.generation_mode === "clarification" || msg.needs_clarification;
                    const modeBadge =
                      msg.generation_mode === "llm"
                        ? {
                            label: msg.model_used ? `AI · ${msg.model_used}` : "AI Generated",
                            cls: "bg-[#EAF0FC] text-[#3056A3]",
                          }
                        : isNoEvidence
                        ? {
                            label: "Insufficient SOP Evidence",
                            cls: "bg-[#FEFCE6] text-[#8C6500] border border-[#F5E0A0]",
                          }
                        : isClarification
                        ? {
                            label: "Clarification Needed",
                            cls: "bg-[#EEF4FF] text-[#284E9E] border border-[#C7DAFA]",
                          }
                        : {
                            label: "Grounded Extract",
                            cls: "bg-[#EFF4E2] text-[#4F6B1F]",
                          };

                    return (
                      <div key={msg.id} className="flex justify-start">
                        <div className="w-full max-w-[96%] rounded-2xl rounded-bl-sm border border-[#E5E7EB] bg-white p-3.5 shadow-sm space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${modeBadge.cls}`}>
                              {modeBadge.label}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {formatShortTime(msg.created_at_iso)}
                              {typeof msg.latency_ms === "number" ? ` · ${msg.latency_ms} ms` : ""}
                            </span>
                          </div>

                          {isNoEvidence && (
                            <div className="flex items-start gap-2 rounded-lg border border-[#F5E0A0] bg-[#FEFCE6] px-2.5 py-2 text-[11px] text-[#7A5900]">
                              <LuTriangleAlert className="mt-0.5 shrink-0 text-xs" />
                              <span>
                                No matching approved SOP evidence was found, so no instructions were
                                generated.
                              </span>
                            </div>
                          )}

                          {isClarification && (
                            <div className="flex items-start gap-2 rounded-lg border border-[#C7DAFA] bg-[#F4F8FF] px-2.5 py-2 text-[11px] text-[#284E9E]">
                              <LuInfo className="mt-0.5 shrink-0 text-xs" />
                              <span>
                                Please clarify which SOP procedure or section you need before acting.
                              </span>
                            </div>
                          )}

                          {msg.llm_notice && (
                            <div className="flex items-start gap-1.5 rounded-lg border border-[#F5E0A0] bg-[#FEFCE6] px-2.5 py-1.5 text-[11px] text-[#7A5900]">
                              <LuInfo className="mt-0.5 shrink-0 text-xs" />
                              <span>{msg.llm_notice}</span>
                            </div>
                          )}

                          <FormattedAnswer
                            content={msg.content}
                            messageId={msg.id}
                            citations={citations}
                            onCitationClick={handleInlineCitationClick}
                          />

                          {isClarification && clarificationOptions.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                                Select a Specific Procedure
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {clarificationOptions.map((opt, idx) => (
                                  <button
                                    key={`${msg.id}-opt-${idx}`}
                                    type="button"
                                    onClick={() => submitQuestion(opt.suggested_question)}
                                    disabled={sending}
                                    className="rounded-lg border border-[#BFD0F2] bg-[#F5F8FE] px-2.5 py-1.5 text-left text-[11px] font-medium text-[#214284] hover:border-[#4370C5] hover:bg-[#EAF0FC] transition-colors disabled:opacity-60"
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {!isNoEvidence && !isClarification && citations.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {citations.slice(0, 3).map((c) => (
                                <span
                                  key={`${msg.id}-prov-${c.citation_label}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 text-[10.5px] text-gray-600"
                                >
                                  <strong className="text-[#3056A3]">{c.document_code}</strong>
                                  <span>v{c.version}</span>
                                  <span>·</span>
                                  <span>
                                    {c.iso17025_clause
                                      ? `Clause ${c.iso17025_clause}`
                                      : c.section_number
                                      ? `Sec ${c.section_number}`
                                      : "General"}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}

                          {citations.length > 0 && (
                            <div className="border-t border-[#E5E7EB] pt-2.5 space-y-2">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                                Source Citations ({citations.length})
                              </p>
                              <div className="space-y-1.5">
                                {citations.map((cite) => {
                                  const key = `${msg.id}:${cite.citation_label}`;
                                  return (
                                    <CitationCard
                                      key={key}
                                      domId={`cite-${msg.id}-${cite.citation_label}`}
                                      citation={cite}
                                      expanded={Boolean(expandedCitations[key])}
                                      onToggle={() =>
                                        handleToggleCitation(msg.id, cite.citation_label)
                                      }
                                      onOpenDocument={handleOpenDocument}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {sending && (
                    <div className="flex justify-start">
                      <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#E5E7EB] bg-white px-4 py-3 text-xs text-gray-600 shadow-sm">
                        <LuLoaderCircle className="animate-spin text-sm text-[#4370C5]" />
                        Searching effective SOPs &amp; drafting cited answer...
                      </div>
                    </div>
                  )}
                  <div ref={endRef} />
                </div>
              )}
            </>
          )}

          {/* HISTORY VIEW */}
          {viewMode === "history" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setViewMode("chat")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4370C5] hover:underline"
                >
                  <LuArrowLeft /> Back to Chat
                </button>
                <span className="text-xs text-gray-500">{sessions.length} conversation(s)</span>
              </div>

              {loadingSessions ? (
                <div className="flex items-center justify-center py-10 text-xs text-gray-500 gap-2">
                  <LuLoaderCircle className="animate-spin text-[#4370C5]" /> Loading history...
                </div>
              ) : sessions.length === 0 ? (
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 text-center text-xs text-gray-500">
                  No saved SOP conversations yet. Start by asking a question!
                </div>
              ) : (
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => handleSelectSession(s.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") handleSelectSession(s.id);
                      }}
                      className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border bg-white p-3 transition-colors ${
                        s.id === sessionId
                          ? "border-[#4370C5] bg-[#F5F8FE]"
                          : "border-[#E5E7EB] hover:border-[#BFD0F2]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-gray-900">{s.title}</p>
                        {s.last_message_preview && (
                          <p className="mt-0.5 truncate text-[11px] text-gray-500">
                            {s.last_message_preview}
                          </p>
                        )}
                        <p className="mt-1 text-[10px] text-gray-400">
                          {s.message_count} message(s) · {s.updated_at}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSession(e, s.id)}
                        className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        title="Delete conversation"
                        aria-label="Delete conversation"
                      >
                        <LuTrash2 className="text-sm" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* INDEXED SOP DOCUMENTS LIST VIEW */}
          {viewMode === "documents" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setViewMode("chat")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4370C5] hover:underline"
                >
                  <LuArrowLeft /> Back to Chat
                </button>
                <span className="text-xs text-gray-500">{documents.length} effective SOP(s)</span>
              </div>

              <div className="rounded-lg border border-[#DCE6FA] bg-[#F5F8FE] px-3 py-2 text-[11px] text-[#3056A3] space-y-1.5">
                <p>
                  Only <strong>effective</strong> (approved) SOPs you are authorized to access
                  are retrieved. Obsolete and restricted documents are excluded unless permitted.
                </p>
                {indexStatus?.access_summary && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className="font-medium text-gray-600">Your scope:</span>
                    <span className="rounded bg-white px-1.5 py-0.5 border border-[#DCE6FA]">Standard</span>
                    {indexStatus.access_summary.can_view_restricted && (
                      <span className="rounded bg-[#FEFCE6] px-1.5 py-0.5 border border-[#F5E0A0] text-[#8C6500]">
                        Restricted
                      </span>
                    )}
                    {indexStatus.access_summary.can_view_confidential && (
                      <span className="rounded bg-[#FEF0F1] px-1.5 py-0.5 border border-[#F5B7BC] text-[#B91C1C]">
                        Confidential
                      </span>
                    )}
                  </div>
                )}
                {indexStatus && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE6FA] pt-1.5 text-[10.5px]">
                    <span>
                      <strong>{indexStatus.active_vector_count}</strong> vectors ·{" "}
                      <strong>{indexStatus.excluded_count}</strong> excluded ·{" "}
                      <code className="rounded bg-white px-1 py-0.5 text-[10px]">
                        {indexStatus.embedding_backend?.model_name || "vector-index"}
                      </code>
                    </span>
                    {indexStatus.can_manage_index && (
                      <button
                        type="button"
                        onClick={handleBulkReindex}
                        disabled={reindexing}
                        className="rounded border border-[#4370C5] bg-white px-2 py-0.5 font-semibold text-[#4370C5] hover:bg-[#EAF0FC] disabled:opacity-60"
                      >
                        {reindexing ? "Reindexing..." : "Reindex All"}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {indexNotice && (
                <div className="rounded-lg border border-[#CFE0AE] bg-[#EFF4E2] px-3 py-1.5 text-[11px] text-[#415916]">
                  {indexNotice}
                </div>
              )}

              {loadingDocs ? (
                <div className="flex items-center justify-center py-10 text-xs text-gray-500 gap-2">
                  <LuLoaderCircle className="animate-spin text-[#4370C5]" /> Loading SOP register...
                </div>
              ) : documents.length === 0 ? (
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 text-center text-xs text-gray-500">
                  No effective SOP documents are currently indexed.
                </div>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleOpenDocument(doc.id, null)}
                      className="block w-full rounded-xl border border-[#E5E7EB] bg-white p-3 text-left hover:border-[#4370C5] hover:bg-[#F9FBFF] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#3056A3]">
                          {doc.document_code} · v{doc.version}
                        </span>
                        <div className="flex items-center gap-1">
                          <AccessBadge level={doc.access_level} />
                          {doc.iso17025_clause && (
                            <span className="rounded bg-[#EAF0FC] px-1.5 py-0.5 text-[10px] font-medium text-[#3056A3]">
                              Clause {doc.iso17025_clause}
                            </span>
                          )}
                          {doc.is_synthetic && (
                            <span className="rounded bg-[#FEFCE6] border border-[#F5E0A0] px-1.5 py-0.5 text-[10px] font-medium text-[#8C6500]">
                              Demo
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-gray-900">{doc.title}</p>
                      <p className="mt-1 text-[11px] text-gray-500">
                        {doc.category || "General"} · Effective {formatShortDate(doc.effective_date)} ·{" "}
                        {doc.chunk_count} section(s)
                        {typeof doc.vector_count === "number" ? ` · ${doc.vector_count} vector(s)` : ""}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SINGLE SOP DOCUMENT DETAIL VIEW */}
          {viewMode === "document" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setViewMode(previousView || "chat")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4370C5] hover:underline"
              >
                <LuArrowLeft /> Back to {previousView === "documents" ? "SOP Register" : "Chat"}
              </button>

              {loadingDocDetail ? (
                <div className="flex items-center justify-center py-10 text-xs text-gray-500 gap-2">
                  <LuLoaderCircle className="animate-spin text-[#4370C5]" /> Loading SOP content...
                </div>
              ) : activeDocument ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded bg-[#4370C5] px-2 py-0.5 text-[10px] font-bold text-white">
                        {activeDocument.document_code} v{activeDocument.version}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <AccessBadge level={activeDocument.access_level} />
                        <span className="rounded-full bg-[#EFF4E2] px-2 py-0.5 text-[10px] font-semibold text-[#4F6B1F] uppercase">
                          {activeDocument.status}
                        </span>
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-gray-900">{activeDocument.title}</h3>
                    <div className="grid grid-cols-2 gap-1 text-[11px] text-gray-600 pt-1">
                      <div>
                        <span className="text-gray-400">Clause:</span>{" "}
                        {activeDocument.iso17025_clause || "N/A"}
                      </div>
                      <div>
                        <span className="text-gray-400">Effective:</span>{" "}
                        {formatShortDate(activeDocument.effective_date)}
                      </div>
                      <div className="col-span-2">
                        <span className="text-gray-400">Owner:</span>{" "}
                        {activeDocument.owner_role || "N/A"}
                      </div>
                    </div>
                    {activeDocument.is_synthetic && (
                      <p className="rounded bg-[#FEFCE6] border border-[#F5E0A0] px-2 py-1 text-[10.5px] text-[#7A5900]">
                        Synthetic ISO/IEC 17025 demo SOP for development &amp; testing.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(activeDocument.chunks || []).map((chunk) => {
                      const isHighlighted = highlightedChunkIndex === chunk.chunk_index;
                      return (
                        <div
                          key={chunk.id}
                          className={`rounded-xl border p-3 ${
                            isHighlighted
                              ? "border-[#4370C5] bg-[#F5F8FE] shadow-sm"
                              : "border-[#E5E7EB] bg-white"
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold text-gray-900">
                              {chunk.section_number ? `${chunk.section_number} ` : ""}
                              {chunk.section_title}
                            </h4>
                            <span className="text-[10px] text-gray-400">
                              p.{chunk.page_number}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed text-gray-700">
                            {chunk.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Composer Footer */}
        <footer className="border-t border-[#E5E7EB] bg-white px-3.5 py-3 space-y-2">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              rows={2}
              value={question}
              maxLength={MAX_QUESTION_LENGTH}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder="Ask about an SOP procedure, clause, or document code..."
              aria-label="Ask an SOP question"
              disabled={sending}
              className="flex-1 resize-none rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#4370C5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4370C5]/15 disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => submitQuestion()}
              disabled={sending || !question.trim()}
              aria-label="Send SOP question"
              title="Send (Enter)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4370C5] text-white shadow-sm hover:bg-[#355DA9] disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              {sending ? (
                <LuLoaderCircle className="animate-spin text-lg" />
              ) : (
                <LuSend className="text-base" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10.5px] text-gray-500">
            <span className="inline-flex items-center gap-1 truncate">
              <LuShieldCheck className="shrink-0 text-[#4370C5]" />
              Advisory only — verify against the official controlled SOP.
            </span>
            {question.length > 1100 && (
              <span className="shrink-0 font-medium text-gray-400">
                {question.length}/{MAX_QUESTION_LENGTH}
              </span>
            )}
          </div>
        </footer>
      </aside>
    </>
  );
}

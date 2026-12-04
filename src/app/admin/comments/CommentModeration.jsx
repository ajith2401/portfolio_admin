"use client";
// Comment moderation: new public comments arrive as "pending" and appear on the site only once approved.
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/editor/writing-client";

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected / spam" },
  { value: "all", label: "All" },
];
const PARENTS = [
  { value: "", label: "All content" },
  { value: "Writing", label: "Writings" },
  { value: "TechBlog", label: "Tech blog" },
  { value: "Project", label: "Projects" },
];
const BADGE = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-gray-200 text-gray-700",
};
const input = "rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500";
const btn = "rounded px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50";

const fmt = (d) => {
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
};

export default function CommentModeration() {
  const [status, setStatus] = useState("pending");
  const [parent, setParent] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  // Query after typing pauses.
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchText.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchText]);

  useEffect(() => {
    const id = ++requestId.current; // only the latest request may update the list
    const q = new URLSearchParams({ status, page: String(page) });
    if (parent) q.set("parent", parent);
    if (search) q.set("search", search);
    apiRequest("GET", `/api/comments?${q}`).then((r) => {
      if (id !== requestId.current) return;
      if (r.ok) { setData(r.data); setError(""); }
      else setError(r.status === 401 ? "Please sign in again." : r.data?.error || "Could not load comments.");
      setLoading(false);
    });
  }, [status, parent, search, page, reloadKey]);

  const startLoad = (fn) => (...args) => { setLoading(true); setSelected(new Set()); fn(...args); };
  const changeStatus = startLoad((v) => { setStatus(v); setPage(1); });
  const changeParent = startLoad((v) => { setParent(v); setPage(1); });
  const changePage = startLoad((p) => setPage(p));
  const reload = startLoad(() => setReloadKey((k) => k + 1));

  const comments = data?.comments || [];
  const pages = data?.pagination?.pages || 1;
  const allSelected = comments.length > 0 && comments.every((c) => selected.has(c._id));

  const toggle = (id) => setSelected((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(comments.map((c) => c._id)));

  async function moderate(ids, next) {
    if (!ids.length) return;
    if (ids.length > 1 && !window.confirm(`${next === "approved" ? "Approve" : next === "rejected" ? "Reject" : "Move to pending"} ${ids.length} comments?`)) return;
    setBusy(true);
    const r = await apiRequest("PATCH", "/api/comments", { ids, status: next });
    setBusy(false);
    if (r.ok) {
      const label = next === "approved" ? "approved — now visible on the site" : next === "rejected" ? "rejected" : "moved back to pending";
      setNotice(`${r.data.modified} comment${r.data.modified === 1 ? "" : "s"} ${label}.`);
      reload();
    } else {
      setNotice("");
      setError(r.status === 403 ? "You do not have permission to moderate comments." : r.data?.error || "Could not update the comments.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold text-gray-900">Comments</h1>
        <p className="mt-1 text-sm text-gray-600">New comments wait here as pending. Only approved comments appear on the public site.</p>
      </header>

      <div role="tablist" aria-label="Comment status" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={status === t.value}
            onClick={() => changeStatus(t.value)}
            className={`${btn} border ${status === t.value ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-800 hover:bg-gray-50"}`}
          >
            {t.label}
            {t.value !== "all" && data?.counts && <span className="ml-1.5 tabular-nums">({data.counts[t.value] ?? 0})</span>}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="comment-search">Search comments</label>
        <input id="comment-search" type="search" placeholder="Search name, email or text" className={`${input} min-w-[12rem] flex-1`} value={searchText} onChange={(e) => { setLoading(true); setSearchText(e.target.value); }} />
        <label className="sr-only" htmlFor="comment-parent">Content type</label>
        <select id="comment-parent" className={input} value={parent} onChange={(e) => changeParent(e.target.value)}>
          {PARENTS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      </div>

      {notice && <p role="status" className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}

      {comments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded border border-gray-200 bg-gray-50 px-3 py-2">
          <label className="flex items-center gap-2 text-sm text-gray-800">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4" />
            Select all on this page
          </label>
          <span className="text-sm text-gray-600" aria-live="polite">{selected.size} selected</span>
          <div className="ml-auto flex gap-2">
            <button type="button" disabled={!selected.size || busy} onClick={() => moderate([...selected], "approved")} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>Approve selected</button>
            <button type="button" disabled={!selected.size || busy} onClick={() => moderate([...selected], "rejected")} className={`${btn} bg-white text-red-700 border border-red-300 hover:bg-red-50`}>Reject selected</button>
          </div>
        </div>
      )}

      {error ? (
        <div role="alert" className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p>{error}</p>
          <button type="button" onClick={reload} className={`${btn} mt-2 border border-red-300 bg-white text-red-800 hover:bg-red-100`}>Try again</button>
        </div>
      ) : loading && !comments.length ? (
        <p role="status" className="py-12 text-center text-sm text-gray-600">Loading comments…</p>
      ) : !comments.length ? (
        <p className="py-12 text-center text-sm text-gray-600">
          {search ? `No comments match “${search}”.` : status === "pending" ? "No comments are waiting for review." : "No comments here."}
        </p>
      ) : (
        <ul className={`space-y-3 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          {comments.map((c) => (
            <li key={c._id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <input type="checkbox" aria-label={`Select comment by ${c.name}`} checked={selected.has(c._id)} onChange={() => toggle(c._id)} className="mt-1 h-4 w-4" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium text-gray-900" dir="auto">{c.name}</span>
                    <span className="break-all text-gray-600">{c.email}</span>
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${BADGE[c.status] || ""}`}>{c.status}</span>
                    <span className="text-gray-600" aria-label={`Rating ${c.rating} of 5`}>{"★".repeat(c.rating || 0)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words leading-relaxed text-gray-900" dir="auto">{c.comment}</p>
                  <p className="mt-2 text-xs text-gray-600">
                    {fmt(c.createdAt)} · on {c.parentModel === "TechBlog" ? "tech blog" : c.parentModel?.toLowerCase()}{" "}
                    {c.parent ? <span dir="auto" className="font-medium text-gray-800">“{c.parent.title}”</span> : <span>(content deleted)</span>}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                {c.status !== "approved" && <button type="button" disabled={busy} onClick={() => moderate([c._id], "approved")} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>Approve</button>}
                {c.status !== "rejected" && <button type="button" disabled={busy} onClick={() => moderate([c._id], "rejected")} className={`${btn} border border-red-300 bg-white text-red-700 hover:bg-red-50`}>Reject</button>}
                {c.status !== "pending" && <button type="button" disabled={busy} onClick={() => moderate([c._id], "pending")} className={`${btn} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50`}>Back to pending</button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Comment pages" className="flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1 || loading} onClick={() => changePage(page - 1)} className={`${btn} border border-gray-300 bg-white`}>Previous</button>
          <span className="text-sm text-gray-700">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages || loading} onClick={() => changePage(page + 1)} className={`${btn} border border-gray-300 bg-white`}>Next</button>
        </nav>
      )}
    </div>
  );
}

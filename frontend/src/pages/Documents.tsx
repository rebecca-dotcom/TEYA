import { useEffect, useRef, useState } from "react";
import { api, type DocumentOut, type DocumentCategory } from "../api";
import { useAuth } from "../context/AuthContext";

const CATEGORIES: DocumentCategory[] = ["constitution", "minutes", "report", "handover", "letter", "other"];

const CAT_COLORS: Record<DocumentCategory, string> = {
  constitution: "#8b5cf6",
  minutes:      "#6366f1",
  report:       "#0891b2",
  handover:     "#f97316",
  letter:       "#10b981",
  other:        "#94a3b8",
};

export default function Documents() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<DocumentOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("other");
  const [description, setDescription] = useState("");
  const [committee, setCommittee] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const canManage = user?.role !== "member";

  async function load() {
    const { data } = await api.get<DocumentOut[]>("/documents");
    setDocuments(data);
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const file = fileRef.current?.files?.[0];
    if (!file) { setError("Choose a file to upload."); return; }
    const formData = new FormData();
    formData.append("title", title);
    formData.append("category", category);
    if (description) formData.append("description", description);
    if (committee) formData.append("committee", committee);
    formData.append("file", file);
    try {
      await api.post("/documents", formData);
      setTitle(""); setDescription(""); setCategory("other"); setCommittee("");
      if (fileRef.current) fileRef.current.value = "";
      setShowForm(false);
      await load();
    } catch { setError("Could not upload document."); }
  }

  async function handleDownload(doc: DocumentOut) {
    const res = await api.get(`/documents/${doc.id}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url; a.download = doc.filename; a.click();
    window.URL.revokeObjectURL(url);
  }

  async function handleDelete(id: number) {
    await api.delete(`/documents/${id}`);
    await load();
  }

  const catCounts = CATEGORIES.reduce((acc, c) => {
    acc[c] = documents.filter(d => d.category === c).length;
    return acc;
  }, {} as Record<string, number>);

  const topCat = CATEGORIES.reduce((a, b) => catCounts[a] >= catCounts[b] ? a : b);

  return (
    <div className="module-page">

      <div className="module-banner module-banner--documents">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Documents App</div>
            <h1>Documents</h1>
            <p className="module-banner-desc">Store constitutions, minutes, reports and official letters</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ Upload Document"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{documents.length}</div>
          <div className="module-stat-box-label">Total Documents</div>
        </div>
        {CATEGORIES.filter(c => catCounts[c] > 0).slice(0, 3).map(c => (
          <div key={c} className="module-stat-box">
            <div className="module-stat-box-value" style={{ color: CAT_COLORS[c] }}>{catCounts[c]}</div>
            <div className="module-stat-box-label" style={{ textTransform: "capitalize" }}>{c}</div>
          </div>
        ))}
        {documents.length > 0 && (
          <div className="module-stat-box">
            <div className="module-stat-box-value" style={{ fontSize: "0.9rem", textTransform: "capitalize" }}>{topCat}</div>
            <div className="module-stat-box-label">Most Common</div>
          </div>
        )}
      </div>

      <div className="module-content">

        {showForm && (
          <form className="card inline-form" onSubmit={handleUpload} style={{ marginBottom: "1.5rem" }}>
            {error && <div className="error">{error}</div>}
            <label>Title</label>
            <input value={title} onChange={e => setTitle(e.target.value)} required />
            <label>Category</label>
            <select value={category} onChange={e => setCategory(e.target.value as DocumentCategory)}>
              {CATEGORIES.map(c => <option key={c} value={c} style={{ textTransform: "capitalize" }}>{c}</option>)}
            </select>
            <label>Description</label>
            <input value={description} onChange={e => setDescription(e.target.value)} />
            <label>Committee (leave blank for all)</label>
            <input value={committee} onChange={e => setCommittee(e.target.value)} placeholder="e.g. Finance" />
            <label>File</label>
            <input type="file" ref={fileRef} required />
            <button type="submit">Upload</button>
          </form>
        )}

        {CATEGORIES.filter(c => catCounts[c] > 0).map(cat => (
          <div key={cat} style={{ marginBottom: "2rem" }}>
            <div className="module-section-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: CAT_COLORS[cat], display: "inline-block" }} />
              {cat.charAt(0).toUpperCase() + cat.slice(1)} ({catCounts[cat]})
            </div>
            <table className="table">
              <thead>
                <tr><th>Title</th><th>Uploaded by</th><th>Date</th><th></th></tr>
              </thead>
              <tbody>
                {documents.filter(d => d.category === cat).map(d => (
                  <tr key={d.id}>
                    <td>
                      {d.title}
                      {d.committee && <span style={{ marginLeft: "0.4rem", fontSize: "0.72rem", background: "#e0f0ff", padding: "1px 5px", borderRadius: 4 }}>🔒 {d.committee}</span>}
                    </td>
                    <td>{d.uploaded_by.full_name}</td>
                    <td>{new Date(d.uploaded_at).toLocaleDateString("en-GB")}</td>
                    <td style={{ display: "flex", gap: "0.4rem" }}>
                      <button onClick={() => handleDownload(d)}>Download</button>
                      {canManage && <button onClick={() => handleDelete(d.id)}>Delete</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {documents.length === 0 && <p className="subtitle">No documents yet.</p>}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { api, type DocumentOut, type DocumentCategory } from "../api";
import { useAuth } from "../context/AuthContext";

const CATEGORIES: DocumentCategory[] = ["constitution", "minutes", "report", "handover", "letter", "other"];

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

  const canManage = user?.role === "president" || user?.role === "secretary";

  async function load() {
    const { data } = await api.get<DocumentOut[]>("/documents");
    setDocuments(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }
    const formData = new FormData();
    formData.append("title", title);
    formData.append("category", category);
    if (description) formData.append("description", description);
    if (committee) formData.append("committee", committee);
    formData.append("file", file);

    try {
      await api.post("/documents", formData);
      setTitle("");
      setDescription("");
      setCategory("other");
      setCommittee("");
      if (fileRef.current) fileRef.current.value = "";
      setShowForm(false);
      await load();
    } catch {
      setError("Could not upload document.");
    }
  }

  async function handleDownload(doc: DocumentOut) {
    const res = await api.get(`/documents/${doc.id}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.filename;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  async function handleDelete(id: number) {
    await api.delete(`/documents/${id}`);
    await load();
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Documents ({documents.length})</h2>
        {canManage && (
          <button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Upload document"}</button>
        )}
      </div>

      {showForm && (
        <form className="card inline-form" onSubmit={handleUpload}>
          {error && <div className="error">{error}</div>}
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          <label>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label>Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
          <label>Restrict to committee (leave blank for all)</label>
          <input value={committee} onChange={(e) => setCommittee(e.target.value)} placeholder="e.g. Finance" />
          <label>File</label>
          <input type="file" ref={fileRef} required />
          <button type="submit">Upload</button>
        </form>
      )}

      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Category</th>
            <th>Uploaded by</th>
            <th>Date</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {documents.map((d) => (
            <tr key={d.id}>
              <td>{d.title}{d.committee && <span style={{ marginLeft: "0.4rem", fontSize: "0.75rem", background: "#e0f0ff", padding: "1px 5px", borderRadius: "4px" }}>🔒 {d.committee}</span>}</td>
              <td>{d.category}</td>
              <td>{d.uploaded_by.full_name}</td>
              <td>{new Date(d.uploaded_at).toLocaleDateString()}</td>
              <td>
                <button onClick={() => handleDownload(d)}>Download</button>
                {canManage && (
                  <button onClick={() => handleDelete(d.id)} style={{ marginLeft: "0.5rem" }}>
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
          {documents.length === 0 && (
            <tr>
              <td colSpan={5} className="empty">
                No documents yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

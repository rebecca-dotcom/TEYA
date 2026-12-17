import { useEffect, useRef, useState } from "react";
import { api, type GalleryPhotoOut } from "../api";
import { useAuth } from "../context/AuthContext";

const IMG_URL = (id: number) => {
  const base = import.meta.env.VITE_API_URL || "http://localhost:8000";
  const token = localStorage.getItem("teya_token") || "";
  return `${base}/gallery/${id}/image?token=${encodeURIComponent(token)}`;
};

export default function Gallery() {
  const { user } = useAuth();
  const canManage = user?.role !== "member";
  const [photos, setPhotos] = useState<GalleryPhotoOut[]>([]);
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<GalleryPhotoOut | null>(null);
  const [showForm, setShowForm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const { data } = await api.get<GalleryPhotoOut[]>("/gallery");
    setPhotos(data);
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError(""); setUploading(true);
    try {
      const form = new FormData();
      if (caption) form.append("caption", caption);
      form.append("file", file);
      await api.post("/gallery", form, { headers: { "Content-Type": "multipart/form-data" } });
      setCaption(""); setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setShowForm(false);
      await load();
    } catch (err: any) { setError(err?.response?.data?.detail || "Upload failed."); }
    finally { setUploading(false); }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this photo?")) return;
    await api.delete(`/gallery/${id}`);
    await load();
  }

  const recent = photos.slice().sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime());

  return (
    <div className="module-page">

      <div className="module-banner module-banner--gallery">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Gallery App</div>
            <h1>Gallery</h1>
            <p className="module-banner-desc">Photos and memories from TEYA events and activities</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ Upload Photo"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{photos.length}</div>
          <div className="module-stat-box-label">Total Photos</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">
            {photos.filter(p => {
              const d = new Date(p.uploaded_at);
              const n = new Date();
              return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
            }).length}
          </div>
          <div className="module-stat-box-label">This Month</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ fontSize: "0.9rem" }}>
            {photos.length > 0 ? photos[photos.length - 1].uploaded_by.full_name.split(" ")[0] : "—"}
          </div>
          <div className="module-stat-box-label">Last Upload By</div>
        </div>
      </div>

      <div className="module-content">

        {error && <div className="error">{error}</div>}

        {showForm && canManage && (
          <form onSubmit={handleUpload} className="card" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-end", marginBottom: "1.5rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", marginBottom: "0.25rem" }}>Caption (optional)</label>
              <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add a caption..." style={{ width: "200px" }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", marginBottom: "0.25rem" }}>Photo *</label>
              <input ref={fileRef} type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} required />
            </div>
            <button type="submit" disabled={uploading || !file}>{uploading ? "Uploading…" : "Upload"}</button>
          </form>
        )}

        {photos.length === 0 ? (
          <p className="subtitle">No photos yet. {canManage ? "Upload the first one!" : ""}</p>
        ) : (
          <>
            <div className="module-section-title">All Photos ({photos.length})</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem" }}>
              {recent.map(p => (
                <div key={p.id} style={{ position: "relative", cursor: "pointer" }}>
                  <img
                    src={IMG_URL(p.id)}
                    alt={p.caption || p.filename}
                    onClick={() => setPreview(p)}
                    style={{ width: "100%", height: "165px", objectFit: "cover", borderRadius: "10px", display: "block", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
                  />
                  {p.caption && <div style={{ fontSize: "0.78rem", marginTop: "0.3rem", color: "var(--text-secondary)", fontStyle: "italic" }}>{p.caption}</div>}
                  <div style={{ fontSize: "0.7rem", color: "var(--muted)" }}>by {p.uploaded_by.full_name}</div>
                  {canManage && (
                    <button
                      onClick={() => handleDelete(p.id)}
                      style={{ position: "absolute", top: "6px", right: "6px", padding: "2px 7px", fontSize: "0.75rem", background: "rgba(0,0,0,0.5)", color: "white", border: "none", borderRadius: 4 }}
                    >✕</button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {preview && (
          <div onClick={() => setPreview(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, cursor: "zoom-out" }}>
            <div onClick={e => e.stopPropagation()} style={{ maxWidth: "90vw", maxHeight: "90vh", textAlign: "center" }}>
              <img src={IMG_URL(preview.id)} alt={preview.caption || ""} style={{ maxWidth: "100%", maxHeight: "80vh", borderRadius: "10px" }} />
              {preview.caption && <p style={{ color: "#fff", marginTop: "0.75rem", fontStyle: "italic" }}>{preview.caption}</p>}
              <button onClick={() => setPreview(null)} style={{ marginTop: "0.5rem" }}>Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

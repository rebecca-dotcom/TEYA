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
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const { data } = await api.get<GalleryPhotoOut[]>("/gallery");
    setPhotos(data);
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const form = new FormData();
      if (caption) form.append("caption", caption);
      form.append("file", file);
      await api.post("/gallery", form, { headers: { "Content-Type": "multipart/form-data" } });
      setCaption("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this photo?")) return;
    await api.delete(`/gallery/${id}`);
    await load();
  }

  return (
    <div className="page">
      <h2>Gallery</h2>

      {canManage && (
        <form onSubmit={handleUpload} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem", alignItems: "flex-end" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.85rem", marginBottom: "0.25rem" }}>Caption (optional)</label>
            <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add a caption..." style={{ width: "200px" }} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "0.85rem", marginBottom: "0.25rem" }}>Photo *</label>
            <input ref={fileRef} type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} required />
          </div>
          <button type="submit" disabled={uploading || !file}>{uploading ? "Uploading..." : "Upload"}</button>
        </form>
      )}

      {error && <div className="error">{error}</div>}

      {photos.length === 0 ? (
        <p>No photos yet. Upload the first one!</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem" }}>
          {photos.map(p => (
            <div key={p.id} style={{ position: "relative", cursor: "pointer" }}>
              <img
                src={IMG_URL(p.id)}
                alt={p.caption || p.filename}
                onClick={() => setPreview(p)}
                style={{ width: "100%", height: "160px", objectFit: "cover", borderRadius: "6px", display: "block" }}
              />
              {p.caption && (
                <div style={{ fontSize: "0.8rem", marginTop: "0.3rem", color: "var(--color-text-muted, #888)" }}>{p.caption}</div>
              )}
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted, #888)" }}>by {p.uploaded_by.full_name}</div>
              {canManage && (
                <button
                  onClick={() => handleDelete(p.id)}
                  style={{ position: "absolute", top: "4px", right: "4px", padding: "2px 6px", fontSize: "0.75rem" }}
                >✕</button>
              )}
            </div>
          ))}
        </div>
      )}

      {preview && (
        <div
          onClick={() => setPreview(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, cursor: "zoom-out"
          }}
        >
          <div onClick={e => e.stopPropagation()} style={{ maxWidth: "90vw", maxHeight: "90vh", textAlign: "center" }}>
            <img src={IMG_URL(preview.id)} alt={preview.caption || ""} style={{ maxWidth: "100%", maxHeight: "80vh", borderRadius: "8px" }} />
            {preview.caption && <p style={{ color: "#fff", marginTop: "0.5rem" }}>{preview.caption}</p>}
            <button onClick={() => setPreview(null)} style={{ marginTop: "0.5rem" }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

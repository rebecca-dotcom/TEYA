import { useEffect, useState } from "react";
import { api, type AnnouncementOut } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Announcements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<AnnouncementOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState("");

  const canManage = user?.role === "president" || user?.role === "secretary";

  async function load() {
    const { data } = await api.get<AnnouncementOut[]>("/announcements");
    setAnnouncements(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/announcements", { title, body, pinned });
      setTitle("");
      setBody("");
      setPinned(false);
      setShowForm(false);
      await load();
    } catch {
      setError("Could not post announcement.");
    }
  }

  async function handleDelete(id: number) {
    await api.delete(`/announcements/${id}`);
    await load();
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Announcements ({announcements.length})</h2>
        {canManage && (
          <button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ New announcement"}</button>
        )}
      </div>

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          {error && <div className="error">{error}</div>}
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          <label>Message</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} required />
          <label>
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> Pin to top
          </label>
          <button type="submit">Post announcement</button>
        </form>
      )}

      <ul className="announcement-list">
        {announcements.map((a) => (
          <li key={a.id} className="card">
            <div className="page-header">
              <strong>{a.pinned ? "📌 " : ""}{a.title}</strong>
              {canManage && <button onClick={() => handleDelete(a.id)}>Delete</button>}
            </div>
            <p>{a.body}</p>
            <span className="subtitle">
              {a.posted_by.full_name} · {new Date(a.created_at).toLocaleString()}
            </span>
          </li>
        ))}
        {announcements.length === 0 && <p className="subtitle">No announcements yet.</p>}
      </ul>
    </div>
  );
}

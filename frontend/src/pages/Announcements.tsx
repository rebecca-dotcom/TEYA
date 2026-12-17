import { useEffect, useState } from "react";
import { api, type AnnouncementOut } from "../api";
import { useAuth } from "../context/AuthContext";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function Announcements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<AnnouncementOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState("");

  const canManage = user?.role !== "member";

  async function load() {
    const { data } = await api.get<AnnouncementOut[]>("/announcements");
    setAnnouncements(data);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/announcements", { title, body, pinned });
      setTitle(""); setBody(""); setPinned(false);
      setShowForm(false);
      await load();
    } catch { setError("Could not post announcement."); }
  }

  async function handleDelete(id: number) {
    await api.delete(`/announcements/${id}`);
    await load();
  }

  const pinned_items = announcements.filter(a => a.pinned);
  const recent_items = announcements.filter(a => !a.pinned);
  const thisMonth = announcements.filter(a => {
    const d = new Date(a.created_at);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <div className="module-page">

      <div className="module-banner module-banner--announcements">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Announcements App</div>
            <h1>Announcements</h1>
            <p className="module-banner-desc">Post updates and notify all members instantly</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ New Announcement"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{announcements.length}</div>
          <div className="module-stat-box-label">Total</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{pinned_items.length}</div>
          <div className="module-stat-box-label">Pinned</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{thisMonth}</div>
          <div className="module-stat-box-label">This Month</div>
        </div>
      </div>

      <div className="module-content">

        {showForm && (
          <form className="card" onSubmit={handleCreate} style={{ marginBottom: "1.5rem" }}>
            {error && <div className="error">{error}</div>}
            <label>Title</label>
            <input value={title} onChange={e => setTitle(e.target.value)} required />
            <label>Message</label>
            <textarea value={body} onChange={e => setBody(e.target.value)} rows={4} required />
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
              <input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)} />
              Pin to top
            </label>
            <button type="submit">Post Announcement</button>
          </form>
        )}

        {pinned_items.length > 0 && (
          <>
            <div className="module-section-title">📌 Pinned</div>
            <ul className="announcement-list" style={{ marginBottom: "2rem" }}>
              {pinned_items.map(a => (
                <li key={a.id} className="card" style={{ borderLeft: "4px solid #f43f5e" }}>
                  <div className="page-header">
                    <strong>{a.title}</strong>
                    {canManage && <button onClick={() => handleDelete(a.id)}>Delete</button>}
                  </div>
                  <p style={{ margin: "0.5rem 0" }}>{a.body}</p>
                  <span className="subtitle">{a.posted_by.full_name} · {timeAgo(a.created_at)}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="module-section-title">Recent Announcements</div>
        {announcements.length === 0 ? (
          <p className="subtitle">No announcements yet.</p>
        ) : (
          <ul className="announcement-list">
            {recent_items.map(a => (
              <li key={a.id} className="card">
                <div className="page-header">
                  <strong>{a.title}</strong>
                  {canManage && <button onClick={() => handleDelete(a.id)}>Delete</button>}
                </div>
                <p style={{ margin: "0.5rem 0" }}>{a.body}</p>
                <span className="subtitle">{a.posted_by.full_name} · {timeAgo(a.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

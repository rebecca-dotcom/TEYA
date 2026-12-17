import { useEffect, useState } from "react";
import { api, type MeetingOut } from "../api";
import { useAuth } from "../context/AuthContext";

function fmt(dt: string) {
  return new Date(dt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default function Meetings() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState<MeetingOut[]>([]);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", starts_at: "", location: "", meeting_link: "" });

  const canManage = user?.role !== "member";

  async function load() {
    const { data } = await api.get<MeetingOut[]>("/meetings");
    setMeetings(data);
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/meetings", { ...form, starts_at: new Date(form.starts_at).toISOString() });
      setForm({ title: "", description: "", starts_at: "", location: "", meeting_link: "" });
      setShowForm(false);
      await load();
    } catch (err: any) { setError(err?.response?.data?.detail || "Could not schedule meeting."); }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this meeting?")) return;
    await api.delete(`/meetings/${id}`);
    await load();
  }

  const now = new Date();
  const upcoming = meetings.filter(m => new Date(m.starts_at) >= now).sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const past     = meetings.filter(m => new Date(m.starts_at) < now).sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
  const nextMeeting = upcoming[0];

  return (
    <div className="module-page">

      <div className="module-banner module-banner--meetings">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Meetings App</div>
            <h1>Meetings</h1>
            <p className="module-banner-desc">Schedule meetings, share agendas and join video calls</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ Schedule Meeting"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{meetings.length}</div>
          <div className="module-stat-box-label">Total</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: "#6366f1" }}>{upcoming.length}</div>
          <div className="module-stat-box-label">Upcoming</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{past.length}</div>
          <div className="module-stat-box-label">Past</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ fontSize: "0.95rem" }}>
            {nextMeeting ? new Date(nextMeeting.starts_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "None"}
          </div>
          <div className="module-stat-box-label">Next Meeting</div>
        </div>
      </div>

      <div className="module-content">

        {error && <div className="error">{error}</div>}

        {showForm && (
          <form className="card" onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.6rem", maxWidth: "520px", marginBottom: "1.5rem" }}>
            <input required placeholder="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <textarea placeholder="Agenda / description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
            <label style={{ fontSize: "0.85rem" }}>Date &amp; Time *
              <input required type="datetime-local" value={form.starts_at} onChange={e => setForm(f => ({ ...f, starts_at: e.target.value }))} style={{ display: "block", marginTop: "0.2rem" }} />
            </label>
            <input placeholder="Location (e.g. Community Hall)" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            <input placeholder="Video call link (Zoom / Google Meet)" value={form.meeting_link} onChange={e => setForm(f => ({ ...f, meeting_link: e.target.value }))} />
            <button type="submit">Save Meeting</button>
          </form>
        )}

        {nextMeeting && (
          <>
            <div className="module-section-title">Next Meeting</div>
            <div className="card" style={{ borderLeft: "4px solid #6366f1", marginBottom: "2rem", display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
              <div style={{ background: "#6366f1", color: "white", borderRadius: 10, padding: "0.75rem 1rem", textAlign: "center", flexShrink: 0 }}>
                <div style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", opacity: 0.85 }}>
                  {new Date(nextMeeting.starts_at).toLocaleDateString("en-GB", { month: "short" }).toUpperCase()}
                </div>
                <div style={{ fontSize: "1.8rem", fontWeight: 900, lineHeight: 1 }}>{new Date(nextMeeting.starts_at).getDate()}</div>
              </div>
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: "1.05rem" }}>{nextMeeting.title}</strong>
                <div style={{ fontSize: "0.875rem", color: "var(--muted)", marginTop: "0.25rem" }}>
                  {fmt(nextMeeting.starts_at)}{nextMeeting.location ? ` · ${nextMeeting.location}` : ""}
                </div>
                {nextMeeting.description && <p style={{ margin: "0.4rem 0 0", fontSize: "0.875rem" }}>{nextMeeting.description}</p>}
                {nextMeeting.meeting_link && (
                  <a href={nextMeeting.meeting_link} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: "0.75rem", fontSize: "0.85rem", fontWeight: 600, color: "#6366f1" }}>
                    Join video call →
                  </a>
                )}
              </div>
              {canManage && <button onClick={() => handleDelete(nextMeeting.id)}>Delete</button>}
            </div>
          </>
        )}

        {upcoming.length > 1 && (
          <>
            <div className="module-section-title">Upcoming ({upcoming.length})</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem" }}>
              {upcoming.slice(1).map(m => (
                <div key={m.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <strong>{m.title}</strong>
                    <div style={{ fontSize: "0.85rem", color: "var(--muted)", marginTop: "0.2rem" }}>
                      {fmt(m.starts_at)}{m.location ? ` · ${m.location}` : ""}
                    </div>
                    {m.meeting_link && <a href={m.meeting_link} target="_blank" rel="noreferrer" style={{ fontSize: "0.8rem" }}>Join call →</a>}
                  </div>
                  {canManage && <button onClick={() => handleDelete(m.id)}>Delete</button>}
                </div>
              ))}
            </div>
          </>
        )}

        {past.length > 0 && (
          <>
            <div className="module-section-title">Past Meetings ({past.length})</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {past.map(m => (
                <div key={m.id} className="card" style={{ opacity: 0.8, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <strong>{m.title}</strong>
                    <div style={{ fontSize: "0.85rem", color: "var(--muted)", marginTop: "0.2rem" }}>
                      {fmt(m.starts_at)}{m.location ? ` · ${m.location}` : ""}
                    </div>
                    {m.description && <p style={{ fontSize: "0.85rem", margin: "0.3rem 0 0" }}>{m.description}</p>}
                  </div>
                  {canManage && <button onClick={() => handleDelete(m.id)}>Delete</button>}
                </div>
              ))}
            </div>
          </>
        )}

        {meetings.length === 0 && <p className="subtitle">No meetings scheduled yet.</p>}
      </div>
    </div>
  );
}

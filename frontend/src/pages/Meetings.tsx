import { useEffect, useState } from "react";
import { api, type MeetingOut } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Meetings() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState<MeetingOut[]>([]);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", starts_at: "", location: "", meeting_link: "" });

  const canManage = user?.role === "president" || user?.role === "secretary";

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
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not schedule meeting.");
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this meeting?")) return;
    await api.delete(`/meetings/${id}`);
    await load();
  }

  function formatDate(dt: string) {
    return new Date(dt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Meetings ({meetings.length})</h2>
        {canManage && <button onClick={() => setShowForm(v => !v)}>{showForm ? "Cancel" : "+ Schedule Meeting"}</button>}
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.6rem", maxWidth: "480px", margin: "1rem 0" }}>
          <input required placeholder="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          <textarea placeholder="Agenda / description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
          <label style={{ fontSize: "0.85rem" }}>Date & Time *
            <input required type="datetime-local" value={form.starts_at} onChange={e => setForm(f => ({ ...f, starts_at: e.target.value }))} style={{ display: "block", marginTop: "0.2rem" }} />
          </label>
          <input placeholder="Location (e.g. Community Hall)" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
          <input placeholder="Video link (Zoom / Google Meet URL)" value={form.meeting_link} onChange={e => setForm(f => ({ ...f, meeting_link: e.target.value }))} />
          <button type="submit">Save Meeting</button>
        </form>
      )}

      {meetings.length === 0 ? (
        <p>No meetings scheduled yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
          {meetings.map(m => (
            <div key={m.id} style={{ border: "1px solid var(--color-border, #ddd)", borderRadius: "8px", padding: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <strong style={{ fontSize: "1.05rem" }}>{m.title}</strong>
                  <div style={{ fontSize: "0.9rem", marginTop: "0.3rem", color: "var(--color-text-muted, #666)" }}>
                    {formatDate(m.starts_at)}
                    {m.location && ` · ${m.location}`}
                  </div>
                  {m.description && <p style={{ marginTop: "0.4rem", fontSize: "0.9rem" }}>{m.description}</p>}
                  {m.meeting_link && (
                    <a href={m.meeting_link} target="_blank" rel="noreferrer" style={{ fontSize: "0.85rem" }}>
                      Join video call →
                    </a>
                  )}
                </div>
                {canManage && <button onClick={() => handleDelete(m.id)}>Delete</button>}
              </div>
              <div style={{ fontSize: "0.75rem", marginTop: "0.5rem", color: "var(--color-text-muted, #888)" }}>
                Scheduled by {m.created_by.full_name}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

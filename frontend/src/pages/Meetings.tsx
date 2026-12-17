import { useEffect, useRef, useState } from "react";
import { api, type MeetingOut } from "../api";
import { useAuth } from "../context/AuthContext";

function fmt(dt: string) {
  return new Date(dt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function Meetings() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState<MeetingOut[]>([]);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", starts_at: "", location: "", meeting_link: "" });
  const [expanded, setExpanded] = useState<number | null>(null);
  const [minutesForm, setMinutesForm] = useState<Record<number, { body: string; editing: boolean }>>({});
  const [minutesFile, setMinutesFile] = useState<Record<number, File | null>>({});
  const [savingMinutes, setSavingMinutes] = useState<number | null>(null);
  const fileRefs = useRef<Record<number, HTMLInputElement | null>>({});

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

  async function handleSaveMinutes(meetingId: number) {
    const mf = minutesForm[meetingId];
    const file = minutesFile[meetingId];
    setSavingMinutes(meetingId);
    try {
      const fd = new FormData();
      if (mf?.body) fd.append("body", mf.body);
      if (file) fd.append("file", file);
      await api.post(`/meetings/${meetingId}/minutes`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setMinutesForm(prev => ({ ...prev, [meetingId]: { body: mf?.body ?? "", editing: false } }));
      setMinutesFile(prev => ({ ...prev, [meetingId]: null }));
      if (fileRefs.current[meetingId]) fileRefs.current[meetingId]!.value = "";
      await load();
    } catch { setError("Could not save minutes."); }
    finally { setSavingMinutes(null); }
  }

  async function handleDeleteMinutes(meetingId: number) {
    if (!window.confirm("Delete the minutes for this meeting?")) return;
    await api.delete(`/meetings/${meetingId}/minutes`);
    await load();
  }

  async function downloadFile(meetingId: number, filename: string) {
    const res = await api.get(`/meetings/${meetingId}/minutes/file`, { responseType: "blob" });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    window.URL.revokeObjectURL(url);
  }

  const now = new Date();
  const upcoming = meetings.filter(m => new Date(m.starts_at) >= now).sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const past     = meetings.filter(m => new Date(m.starts_at) < now).sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
  const nextMeeting = upcoming[0];
  const withMinutes = past.filter(m => m.minutes).length;

  function MeetingCard({ m, isPast }: { m: MeetingOut; isPast: boolean }) {
    const isExpanded = expanded === m.id;
    const hasMinutes = !!m.minutes;
    const mForm = minutesForm[m.id] ?? { body: m.minutes?.body ?? "", editing: false };

    return (
      <div className="card" style={{ marginBottom: "0.75rem", borderLeft: isPast && hasMinutes ? "4px solid var(--primary)" : isPast ? "4px solid var(--border)" : "4px solid #6366f1" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.3rem" }}>
              <strong style={{ fontSize: "1rem" }}>{m.title}</strong>
              {hasMinutes && (
                <span style={{ background: "var(--primary-100)", color: "var(--primary-dark)", fontSize: "0.68rem", fontWeight: 700, padding: "2px 7px", borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  ✓ Minutes
                </span>
              )}
              {!hasMinutes && isPast && canManage && (
                <span style={{ background: "#fef3c7", color: "#92400e", fontSize: "0.68rem", fontWeight: 700, padding: "2px 7px", borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  No Minutes
                </span>
              )}
            </div>
            <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
              {fmt(m.starts_at)}{m.location ? ` · ${m.location}` : ""}
            </div>
            {m.description && <p style={{ margin: "0.3rem 0 0", fontSize: "0.875rem", color: "var(--text-secondary)" }}>{m.description}</p>}
            {m.meeting_link && !isExpanded && (
              <a href={m.meeting_link} target="_blank" rel="noreferrer" style={{ fontSize: "0.82rem", fontWeight: 600, color: "#6366f1", display: "inline-block", marginTop: "0.4rem" }}>Join video call →</a>
            )}
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexShrink: 0 }}>
            <button onClick={() => setExpanded(isExpanded ? null : m.id)} style={{ fontSize: "0.78rem" }}>
              {isExpanded ? "▲ Collapse" : "▼ Details"}
            </button>
            {canManage && <button onClick={() => handleDelete(m.id)} style={{ fontSize: "0.78rem" }}>Delete</button>}
          </div>
        </div>

        {isExpanded && (
          <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>

            {/* Meeting link */}
            {m.meeting_link && (
              <div style={{ marginBottom: "1rem" }}>
                <a href={m.meeting_link} target="_blank" rel="noreferrer" style={{ fontSize: "0.875rem", fontWeight: 600, color: "#6366f1" }}>📹 Join video call →</a>
              </div>
            )}

            {/* Minutes section */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <span style={{ fontWeight: 700, fontSize: "0.82rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted)" }}>Meeting Minutes</span>
                {hasMinutes && canManage && (
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button onClick={() => setMinutesForm(prev => ({ ...prev, [m.id]: { body: m.minutes?.body ?? "", editing: !mForm.editing } }))} style={{ fontSize: "0.75rem" }}>
                      {mForm.editing ? "Cancel" : "Edit"}
                    </button>
                    <button onClick={() => handleDeleteMinutes(m.id)} style={{ fontSize: "0.75rem" }}>Delete</button>
                  </div>
                )}
              </div>

              {/* Show existing minutes */}
              {hasMinutes && !mForm.editing && (
                <div>
                  {m.minutes!.body && (
                    <div style={{ background: "var(--bg)", borderRadius: 8, padding: "1rem", fontSize: "0.875rem", lineHeight: 1.6, whiteSpace: "pre-wrap", marginBottom: "0.75rem" }}>
                      {m.minutes!.body}
                    </div>
                  )}
                  {m.minutes!.filename && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      <button onClick={() => downloadFile(m.id, m.minutes!.filename!)} style={{ fontSize: "0.82rem", textDecoration: "underline", background: "none", border: "none", cursor: "pointer", color: "var(--primary)", padding: 0 }}>
                        {m.minutes!.filename}
                      </button>
                      <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>· Recorded by {m.minutes!.recorded_by.full_name} · {timeAgo(m.minutes!.updated_at)}</span>
                    </div>
                  )}
                  {!m.minutes!.body && !m.minutes!.filename && (
                    <p style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Minutes recorded (no content).</p>
                  )}
                </div>
              )}

              {/* Add/Edit minutes form */}
              {canManage && (!hasMinutes || mForm.editing) && (
                <div style={{ background: "var(--bg)", borderRadius: 8, padding: "1rem" }}>
                  <label style={{ fontSize: "0.82rem", fontWeight: 600, display: "block", marginBottom: "0.4rem" }}>Minutes / Decisions</label>
                  <textarea
                    value={mForm.body}
                    onChange={e => setMinutesForm(prev => ({ ...prev, [m.id]: { ...mForm, body: e.target.value } }))}
                    rows={6}
                    placeholder="Record the key decisions, discussion points and action items from this meeting..."
                    style={{ width: "100%", boxSizing: "border-box", marginBottom: "0.75rem" }}
                  />
                  <label style={{ fontSize: "0.82rem", fontWeight: 600, display: "block", marginBottom: "0.4rem" }}>Attach file (optional — PDF, Word, etc.)</label>
                  <input
                    type="file"
                    ref={el => { fileRefs.current[m.id] = el; }}
                    onChange={e => setMinutesFile(prev => ({ ...prev, [m.id]: e.target.files?.[0] || null }))}
                    style={{ marginBottom: "0.75rem", display: "block" }}
                  />
                  <button
                    onClick={() => handleSaveMinutes(m.id)}
                    disabled={savingMinutes === m.id}
                  >
                    {savingMinutes === m.id ? "Saving…" : hasMinutes ? "Update Minutes" : "Save Minutes"}
                  </button>
                </div>
              )}

              {!hasMinutes && !canManage && (
                <p style={{ color: "var(--muted)", fontSize: "0.875rem", fontStyle: "italic" }}>No minutes recorded for this meeting yet.</p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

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
            <p className="module-banner-desc">Schedule meetings, record minutes and preserve decisions</p>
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
          <div className="module-stat-box-value" style={{ color: "var(--primary)" }}>{withMinutes}</div>
          <div className="module-stat-box-label">With Minutes</div>
        </div>
      </div>

      <div className="module-content">

        {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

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
            <div className="module-section-title">Upcoming ({upcoming.length - 1})</div>
            {upcoming.slice(1).map(m => <MeetingCard key={m.id} m={m} isPast={false} />)}
          </>
        )}

        {past.length > 0 && (
          <>
            <div className="module-section-title" style={{ marginTop: "2rem" }}>
              Past Meetings ({past.length}) · {withMinutes} with minutes
            </div>
            {past.map(m => <MeetingCard key={m.id} m={m} isPast={true} />)}
          </>
        )}

        {meetings.length === 0 && <p className="subtitle">No meetings scheduled yet.</p>}
      </div>
    </div>
  );
}

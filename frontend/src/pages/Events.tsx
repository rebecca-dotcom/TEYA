import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type EventOut } from "../api";
import { useAuth } from "../context/AuthContext";

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default function Events() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const canManage = user?.role !== "member";

  async function loadEvents() {
    const { data } = await api.get<EventOut[]>("/events");
    setEvents(data);
  }

  useEffect(() => { loadEvents(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/events", { title, starts_at: new Date(startsAt).toISOString(), location: location || null, description: description || null });
      setTitle(""); setStartsAt(""); setLocation(""); setDescription("");
      setShowForm(false);
      await loadEvents();
    } catch { setError("Could not create event."); }
  }

  const now = new Date();
  const upcoming = events.filter(e => new Date(e.starts_at) >= now).sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const past     = events.filter(e => new Date(e.starts_at) < now).sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
  const nextEvent = upcoming[0];

  return (
    <div className="module-page">

      <div className="module-banner module-banner--events">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Events App</div>
            <h1>Events</h1>
            <p className="module-banner-desc">Schedule, manage and track association events</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ New Event"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{events.length}</div>
          <div className="module-stat-box-label">Total Events</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: "#f97316" }}>{upcoming.length}</div>
          <div className="module-stat-box-label">Upcoming</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{past.length}</div>
          <div className="module-stat-box-label">Past</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ fontSize: "0.95rem" }}>
            {nextEvent ? new Date(nextEvent.starts_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "None"}
          </div>
          <div className="module-stat-box-label">Next Event</div>
        </div>
      </div>

      <div className="module-content">

        {showForm && (
          <form className="card inline-form" onSubmit={handleCreate} style={{ marginBottom: "1.5rem" }}>
            {error && <div className="error">{error}</div>}
            <label>Title</label>
            <input value={title} onChange={e => setTitle(e.target.value)} required />
            <label>Date &amp; time</label>
            <input type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} required />
            <label>Location</label>
            <input value={location} onChange={e => setLocation(e.target.value)} />
            <label>Description</label>
            <input value={description} onChange={e => setDescription(e.target.value)} />
            <button type="submit">Save event</button>
          </form>
        )}

        {nextEvent && (
          <>
            <div className="module-section-title">Next Event</div>
            <div className="event-next-card" style={{ marginBottom: "2rem" }}>
              <div className="event-next-date">
                <div className="event-next-month">{new Date(nextEvent.starts_at).toLocaleDateString("en-GB", { month: "short" }).toUpperCase()}</div>
                <div className="event-next-day">{new Date(nextEvent.starts_at).getDate()}</div>
              </div>
              <div>
                <div className="event-next-title">{nextEvent.title}</div>
                <div className="event-next-meta">
                  {fmt(nextEvent.starts_at)}{nextEvent.location ? ` · ${nextEvent.location}` : ""}
                </div>
                {nextEvent.description && <p style={{ margin: "0.4rem 0 0", fontSize: "0.875rem", color: "var(--text-secondary)" }}>{nextEvent.description}</p>}
                <Link to={`/events/${nextEvent.id}/check-in`} style={{ display: "inline-block", marginTop: "0.75rem", fontSize: "0.85rem", fontWeight: 600, color: "#f97316" }}>
                  Manage check-in →
                </Link>
              </div>
            </div>
          </>
        )}

        {upcoming.length > 0 && (
          <>
            <div className="module-section-title">Upcoming ({upcoming.length})</div>
            <table className="table" style={{ marginBottom: "2rem" }}>
              <thead><tr><th>Title</th><th>Date</th><th>Location</th><th>Check-in</th></tr></thead>
              <tbody>
                {upcoming.map(ev => (
                  <tr key={ev.id}>
                    <td><strong>{ev.title}</strong></td>
                    <td>{fmt(ev.starts_at)}</td>
                    <td>{ev.location || "—"}</td>
                    <td><Link to={`/events/${ev.id}/check-in`}>Check-in</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {past.length > 0 && (
          <>
            <div className="module-section-title">Past Events ({past.length})</div>
            <table className="table">
              <thead><tr><th>Title</th><th>Date</th><th>Location</th><th>Attendance</th></tr></thead>
              <tbody>
                {past.map(ev => (
                  <tr key={ev.id}>
                    <td>{ev.title}</td>
                    <td>{fmt(ev.starts_at)}</td>
                    <td>{ev.location || "—"}</td>
                    <td><Link to={`/events/${ev.id}/check-in`}>View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {events.length === 0 && <p className="subtitle">No events yet.</p>}
      </div>
    </div>
  );
}

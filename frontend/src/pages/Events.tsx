import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type EventOut } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Events() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");

  const canManage = user?.role === "president" || user?.role === "secretary";

  async function loadEvents() {
    const { data } = await api.get<EventOut[]>("/events");
    setEvents(data);
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/events", {
        title,
        starts_at: new Date(startsAt).toISOString(),
        location: location || null,
      });
      setTitle("");
      setStartsAt("");
      setLocation("");
      setShowForm(false);
      await loadEvents();
    } catch {
      setError("Could not create event.");
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Events ({events.length})</h2>
        {canManage && (
          <button onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancel" : "+ New event"}
          </button>
        )}
      </div>

      {showForm && (
        <form className="card inline-form" onSubmit={handleCreate}>
          {error && <div className="error">{error}</div>}
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          <label>Date &amp; time</label>
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            required
          />
          <label>Location</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} />
          <button type="submit">Save event</button>
        </form>
      )}

      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Date</th>
            <th>Location</th>
            <th>Attendance</th>
          </tr>
        </thead>
        <tbody>
          {events.map((ev) => (
            <tr key={ev.id}>
              <td>{ev.title}</td>
              <td>{new Date(ev.starts_at).toLocaleString()}</td>
              <td>{ev.location || "—"}</td>
              <td>
                <Link to={`/events/${ev.id}/check-in`}>Check-in</Link>
              </td>
            </tr>
          ))}
          {events.length === 0 && (
            <tr>
              <td colSpan={4} className="empty">
                No events yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

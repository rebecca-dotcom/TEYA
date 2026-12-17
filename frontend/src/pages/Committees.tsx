import { useEffect, useState } from "react";
import { api, type CommitteeOut } from "../api";
import { useAuth } from "../context/AuthContext";

const COMMITTEE_COLORS = ["#0891b2","#6366f1","#f97316","#10b981","#f43f5e","#8b5cf6","#f59e0b","#ec4899"];

export default function Committees() {
  const { user } = useAuth();
  const [committees, setCommittees] = useState<CommitteeOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const canManage = user?.role !== "member";

  async function load() {
    const { data } = await api.get<CommitteeOut[]>("/committees");
    setCommittees(data);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/committees", { name, description: description || null });
      setName(""); setDescription("");
      setShowForm(false);
      await load();
    } catch { setError("Could not create committee."); }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this committee?")) return;
    try {
      await api.delete(`/committees/${id}`);
      await load();
    } catch { setError("Could not delete committee."); }
  }

  return (
    <div className="module-page">

      <div className="module-banner module-banner--committees">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Committees App</div>
            <h1>Committees</h1>
            <p className="module-banner-desc">Organise working groups and sub-committees</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ New Committee"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{committees.length}</div>
          <div className="module-stat-box-label">Total Committees</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{committees.filter(c => c.description).length}</div>
          <div className="module-stat-box-label">With Description</div>
        </div>
      </div>

      <div className="module-content">

        {error && <div className="error">{error}</div>}

        {showForm && (
          <form className="card inline-form" onSubmit={handleCreate} style={{ marginBottom: "1.5rem" }}>
            <label>Name</label>
            <input value={name} onChange={e => setName(e.target.value)} required />
            <label>Description</label>
            <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Purpose of this committee" />
            <button type="submit">Save committee</button>
          </form>
        )}

        <div className="module-section-title">All Committees ({committees.length})</div>

        {committees.length === 0 ? (
          <p className="subtitle">No committees yet.</p>
        ) : (
          <div className="card-grid">
            {committees.map((c, i) => (
              <div key={c.id} className="card" style={{ borderTop: `4px solid ${COMMITTEE_COLORS[i % COMMITTEE_COLORS.length]}`, position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: COMMITTEE_COLORS[i % COMMITTEE_COLORS.length], display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "0.75rem" }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                      </svg>
                    </div>
                    <h3 style={{ margin: "0 0 0.4rem" }}>{c.name}</h3>
                    <p className="subtitle" style={{ margin: 0 }}>{c.description || "No description provided"}</p>
                  </div>
                  {canManage && (
                    <button onClick={() => handleDelete(c.id)} style={{ padding: "0.25rem 0.5rem", fontSize: "0.75rem" }}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

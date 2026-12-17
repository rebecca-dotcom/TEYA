import { useEffect, useState } from "react";
import { api, type LeadershipTermOut } from "../api";
import { useAuth } from "../context/AuthContext";

const POSITIONS = [
  "Chairman", "Deputy Chairman", "Chairlady", "Deputy Chairlady",
  "Secretary", "Treasurer", "Sports & Culture", "Information Officer",
  "Youth Representative", "Welfare Officer", "Other",
];

const POSITION_COLORS: Record<string, string> = {
  "Chairman":           "#1d4ed8",
  "Deputy Chairman":    "#3b82f6",
  "Chairlady":          "#7c3aed",
  "Deputy Chairlady":   "#8b5cf6",
  "Secretary":          "#0891b2",
  "Treasurer":          "#10b981",
  "Sports & Culture":   "#f97316",
  "Information Officer":"#ec4899",
  "Youth Representative":"#f59e0b",
  "Welfare Officer":    "#6366f1",
  "Other":              "#94a3b8",
};

function termLabel(t: LeadershipTermOut) {
  return t.term_year_end ? `${t.term_year_start} – ${t.term_year_end}` : `${t.term_year_start} – Present`;
}

function isCurrent(t: LeadershipTermOut) {
  return !t.term_year_end || t.term_year_end >= new Date().getFullYear();
}

export default function Leadership() {
  const { user } = useAuth();
  const [terms, setTerms] = useState<LeadershipTermOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    term_year_start: new Date().getFullYear(),
    term_year_end: "" as number | "",
    position: POSITIONS[0],
    full_name: "",
    notes: "",
  });
  const [error, setError] = useState("");

  const canManage = user?.role !== "member";

  async function load() {
    const { data } = await api.get<LeadershipTermOut[]>("/leadership");
    setTerms(data);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/leadership", {
        term_year_start: Number(form.term_year_start),
        term_year_end: form.term_year_end === "" ? null : Number(form.term_year_end),
        position: form.position,
        full_name: form.full_name,
        notes: form.notes || null,
      });
      setForm({ term_year_start: new Date().getFullYear(), term_year_end: "", position: POSITIONS[0], full_name: "", notes: "" });
      setShowForm(false);
      await load();
    } catch { setError("Could not save leadership record."); }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Remove this leadership record?")) return;
    await api.delete(`/leadership/${id}`);
    await load();
  }

  // Group by term period
  const groups = terms.reduce((acc, t) => {
    const key = termLabel(t);
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {} as Record<string, LeadershipTermOut[]>);

  const groupKeys = Object.keys(groups).sort((a, b) => {
    const aYear = parseInt(a.split(" – ")[1] === "Present" ? String(new Date().getFullYear() + 1) : a.split(" – ")[1] || a.split(" – ")[0]);
    const bYear = parseInt(b.split(" – ")[1] === "Present" ? String(new Date().getFullYear() + 1) : b.split(" – ")[1] || b.split(" – ")[0]);
    return bYear - aYear;
  });

  const totalTerms = new Set(groupKeys).size;
  const currentGroup = groupKeys.find(k => k.includes("Present") || groups[k].some(isCurrent));
  const totalPeople = new Set(terms.map(t => t.full_name)).size;

  return (
    <div className="module-page">

      <div className="module-banner module-banner--leadership">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Leadership Archive</div>
            <h1>Leadership History</h1>
            <p className="module-banner-desc">A permanent record of every leader who served TEYA</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ Add Record"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{totalTerms}</div>
          <div className="module-stat-box-label">Terms on Record</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{totalPeople}</div>
          <div className="module-stat-box-label">People Served</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{terms.length}</div>
          <div className="module-stat-box-label">Leadership Roles</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ fontSize: "0.9rem" }}>
            {currentGroup ? currentGroup.replace("Present", "Now") : "—"}
          </div>
          <div className="module-stat-box-label">Current Term</div>
        </div>
      </div>

      <div className="module-content">

        {error && <div className="error">{error}</div>}

        {showForm && (
          <div className="card" style={{ marginBottom: "2rem", maxWidth: 560 }}>
            <h3 style={{ margin: "0 0 1rem" }}>Add Leadership Record</h3>
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ fontSize: "0.82rem", fontWeight: 600, display: "block", marginBottom: "0.3rem" }}>Year From *</label>
                  <input type="number" min="1990" max="2100" value={form.term_year_start}
                    onChange={e => setForm(f => ({ ...f, term_year_start: Number(e.target.value) }))} required />
                </div>
                <div>
                  <label style={{ fontSize: "0.82rem", fontWeight: 600, display: "block", marginBottom: "0.3rem" }}>Year To (blank = current)</label>
                  <input type="number" min="1990" max="2100" value={form.term_year_end}
                    onChange={e => setForm(f => ({ ...f, term_year_end: e.target.value === "" ? "" : Number(e.target.value) }))}
                    placeholder="e.g. 2026" />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 600, display: "block", marginBottom: "0.3rem" }}>Position *</label>
                <select value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} required>
                  {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 600, display: "block", marginBottom: "0.3rem" }}>Full Name *</label>
                <input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} required placeholder="Name of person who held this position" />
              </div>
              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 600, display: "block", marginBottom: "0.3rem" }}>Notes / Achievements (optional)</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} placeholder="Key achievements, mandate summary, notable contributions..." />
              </div>
              <button type="submit">Save Record</button>
            </form>
          </div>
        )}

        {terms.length === 0 ? (
          <div style={{ textAlign: "center", padding: "4rem 2rem", color: "var(--muted)" }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: "1rem", opacity: 0.4 }}>
              <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
            </svg>
            <p style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>No leadership records yet.</p>
            <p style={{ fontSize: "0.875rem" }}>Start building TEYA's history by adding the first leadership term.</p>
          </div>
        ) : (
          <div style={{ position: "relative" }}>
            {groupKeys.map((key, gi) => {
              const groupTerms = groups[key];
              const isCurrentTerm = groupTerms.some(isCurrent);
              return (
                <div key={key} style={{ marginBottom: "2.5rem", position: "relative", paddingLeft: "2rem" }}>
                  {/* Timeline line */}
                  <div style={{
                    position: "absolute", left: 0, top: 0, bottom: gi === groupKeys.length - 1 ? "50%" : 0,
                    width: 2, background: isCurrentTerm ? "var(--primary)" : "var(--border)"
                  }} />
                  {/* Timeline dot */}
                  <div style={{
                    position: "absolute", left: -7, top: 6, width: 16, height: 16,
                    borderRadius: "50%",
                    background: isCurrentTerm ? "var(--primary)" : "var(--border)",
                    border: `3px solid ${isCurrentTerm ? "var(--primary-100)" : "white"}`,
                    boxShadow: isCurrentTerm ? "0 0 0 3px var(--primary-100)" : "none",
                  }} />

                  {/* Term heading */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                    <h2 style={{ margin: 0, fontSize: "1.25rem", color: isCurrentTerm ? "var(--primary-dark)" : "var(--text)" }}>{key}</h2>
                    {isCurrentTerm && (
                      <span style={{ background: "var(--primary)", color: "white", fontSize: "0.65rem", fontWeight: 700, padding: "2px 8px", borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                        Current
                      </span>
                    )}
                  </div>

                  {/* Leadership cards */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "0.75rem" }}>
                    {groupTerms.map(t => {
                      const color = POSITION_COLORS[t.position] ?? "#94a3b8";
                      return (
                        <div key={t.id} className="card" style={{ borderLeft: `4px solid ${color}`, position: "relative" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color, marginBottom: "0.3rem" }}>
                                {t.position}
                              </div>
                              <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.3rem" }}>{t.full_name}</div>
                              {t.notes && (
                                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", margin: 0, lineHeight: 1.4 }}>{t.notes}</p>
                              )}
                            </div>
                            {canManage && (
                              <button onClick={() => handleDelete(t.id)} style={{ padding: "2px 7px", fontSize: "0.72rem", flexShrink: 0, marginLeft: "0.5rem" }}>✕</button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

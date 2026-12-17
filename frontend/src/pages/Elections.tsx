import { useEffect, useState } from "react";
import { api, type ElectionOut, type ElectionResults } from "../api";
import { useAuth } from "../context/AuthContext";

interface CandidateDraft { name: string; bio: string; }

export default function Elections() {
  const { user } = useAuth();
  const [elections, setElections] = useState<ElectionOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [position, setPosition] = useState("");
  const [description, setDescription] = useState("");
  const [candidates, setCandidates] = useState<CandidateDraft[]>([{ name: "", bio: "" }]);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Record<number, ElectionResults | string>>({});
  const [selectedCandidate, setSelectedCandidate] = useState<Record<number, number>>({});
  const [voteMessage, setVoteMessage] = useState<Record<number, string>>({});

  const canManage = user?.role !== "member";

  async function load() {
    const { data } = await api.get<ElectionOut[]>("/elections");
    setElections(data);
  }

  useEffect(() => { load(); }, []);

  function updateCandidate(i: number, field: keyof CandidateDraft, value: string) {
    setCandidates(prev => prev.map((c, idx) => idx === i ? { ...c, [field]: value } : c));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/elections", {
        title, position, description: description || null,
        candidates: candidates.filter(c => c.name.trim()).map(c => ({ name: c.name, bio: c.bio || null })),
      });
      setTitle(""); setPosition(""); setDescription(""); setCandidates([{ name: "", bio: "" }]);
      setShowForm(false);
      await load();
    } catch { setError("Could not create election."); }
  }

  async function handleOpen(id: number)  { await api.post(`/elections/${id}/open`);  await load(); }
  async function handleClose(id: number) { await api.post(`/elections/${id}/close`); await load(); }

  async function handleVote(electionId: number) {
    const candidateId = selectedCandidate[electionId];
    if (!candidateId) return;
    try {
      await api.post(`/elections/${electionId}/vote`, { candidate_id: candidateId });
      setVoteMessage(m => ({ ...m, [electionId]: "Vote recorded. Thank you." }));
    } catch (err: any) {
      setVoteMessage(m => ({ ...m, [electionId]: err?.response?.data?.detail || "Could not cast vote." }));
    }
  }

  async function loadResults(electionId: number) {
    try {
      const { data } = await api.get<ElectionResults>(`/elections/${electionId}/results`);
      setResults(r => ({ ...r, [electionId]: data }));
    } catch (err: any) {
      setResults(r => ({ ...r, [electionId]: err?.response?.data?.detail || "Results not available yet." }));
    }
  }

  const open   = elections.filter(e => e.status === "open").length;
  const closed = elections.filter(e => e.status === "closed").length;
  const draft  = elections.filter(e => e.status === "draft").length;

  return (
    <div className="module-page">

      <div className="module-banner module-banner--elections">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Elections App</div>
            <h1>Elections</h1>
            <p className="module-banner-desc">Run transparent elections and collect member votes</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ New Election"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{elections.length}</div>
          <div className="module-stat-box-label">Total</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: "#10b981" }}>{open}</div>
          <div className="module-stat-box-label">Open</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: "#ef4444" }}>{closed}</div>
          <div className="module-stat-box-label">Closed</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value" style={{ color: "var(--muted)" }}>{draft}</div>
          <div className="module-stat-box-label">Draft</div>
        </div>
      </div>

      <div className="module-content">

        {showForm && (
          <form className="card" onSubmit={handleCreate} style={{ marginBottom: "1.5rem" }}>
            {error && <div className="error">{error}</div>}
            <label>Title</label>
            <input value={title} onChange={e => setTitle(e.target.value)} required />
            <label>Position</label>
            <input value={position} onChange={e => setPosition(e.target.value)} required />
            <label>Description</label>
            <input value={description} onChange={e => setDescription(e.target.value)} />
            <label>Candidates</label>
            {candidates.map((c, i) => (
              <div key={i} className="inline-form" style={{ marginBottom: "0.5rem" }}>
                <input placeholder="Name" value={c.name} onChange={e => updateCandidate(i, "name", e.target.value)} />
                <input placeholder="Bio (optional)" value={c.bio} onChange={e => updateCandidate(i, "bio", e.target.value)} />
              </div>
            ))}
            <button type="button" onClick={() => setCandidates(prev => [...prev, { name: "", bio: "" }])}>+ Add candidate</button>
            <button type="submit">Save election</button>
          </form>
        )}

        {open > 0 && (
          <>
            <div className="module-section-title">🟢 Open Elections</div>
            {elections.filter(el => el.status === "open").map(el => (
              <div key={el.id} className="card" style={{ borderLeft: "4px solid #10b981", marginBottom: "1rem" }}>
                <div className="page-header">
                  <h3 style={{ margin: 0 }}>{el.title} <span className="badge badge-open">{el.status}</span></h3>
                  {canManage && <button onClick={() => handleClose(el.id)}>Close voting</button>}
                </div>
                <p className="subtitle">Position: {el.position}{el.description ? ` · ${el.description}` : ""}</p>
                <div style={{ margin: "0.75rem 0" }}>
                  {el.candidates.map(c => (
                    <label key={c.id} style={{ display: "block", marginBottom: "0.4rem", cursor: "pointer" }}>
                      <input type="radio" name={`election-${el.id}`}
                        checked={selectedCandidate[el.id] === c.id}
                        onChange={() => setSelectedCandidate(s => ({ ...s, [el.id]: c.id }))} />{" "}
                      <strong>{c.name}</strong>{c.bio && <span className="subtitle"> — {c.bio}</span>}
                    </label>
                  ))}
                </div>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
                  <button onClick={() => handleVote(el.id)}>Cast vote</button>
                  <button onClick={() => loadResults(el.id)}>View results</button>
                  {voteMessage[el.id] && <span className="subtitle">{voteMessage[el.id]}</span>}
                </div>
                {results[el.id] && typeof results[el.id] === "object" && (
                  <table className="table" style={{ marginTop: "0.75rem" }}>
                    <thead><tr><th>Candidate</th><th>Votes</th></tr></thead>
                    <tbody>
                      {(results[el.id] as ElectionResults).results.map(r => (
                        <tr key={r.id}><td>{r.name}</td><td><strong>{r.vote_count}</strong></td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </>
        )}

        {draft > 0 && (
          <>
            <div className="module-section-title">Draft Elections</div>
            {elections.filter(el => el.status === "draft").map(el => (
              <div key={el.id} className="card" style={{ marginBottom: "1rem" }}>
                <div className="page-header">
                  <h3 style={{ margin: 0 }}>{el.title} <span className="badge badge-draft">{el.status}</span></h3>
                  {canManage && <button onClick={() => handleOpen(el.id)}>Open voting</button>}
                </div>
                <p className="subtitle">Position: {el.position}</p>
                <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.25rem" }}>
                  {el.candidates.map(c => <li key={c.id}>{c.name}{c.bio && <span className="subtitle"> — {c.bio}</span>}</li>)}
                </ul>
              </div>
            ))}
          </>
        )}

        {closed > 0 && (
          <>
            <div className="module-section-title">Closed Elections</div>
            {elections.filter(el => el.status === "closed").map(el => (
              <div key={el.id} className="card" style={{ opacity: 0.85, marginBottom: "1rem" }}>
                <div className="page-header">
                  <h3 style={{ margin: 0 }}>{el.title} <span className="badge badge-closed">{el.status}</span></h3>
                  <button onClick={() => loadResults(el.id)}>View results</button>
                </div>
                <p className="subtitle">Position: {el.position}</p>
                {results[el.id] && typeof results[el.id] === "string" && <p className="subtitle">{results[el.id] as string}</p>}
                {results[el.id] && typeof results[el.id] === "object" && (
                  <table className="table" style={{ marginTop: "0.5rem" }}>
                    <thead><tr><th>Candidate</th><th>Votes</th></tr></thead>
                    <tbody>
                      {(results[el.id] as ElectionResults).results.map(r => (
                        <tr key={r.id}><td>{r.name}</td><td><strong>{r.vote_count}</strong></td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </>
        )}

        {elections.length === 0 && <p className="subtitle">No elections yet.</p>}
      </div>
    </div>
  );
}

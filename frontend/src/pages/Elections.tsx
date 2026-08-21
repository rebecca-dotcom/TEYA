import { useEffect, useState } from "react";
import { api, type ElectionOut, type ElectionResults } from "../api";
import { useAuth } from "../context/AuthContext";

interface CandidateDraft {
  name: string;
  bio: string;
}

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

  const canManage = user?.role === "president" || user?.role === "secretary";

  async function load() {
    const { data } = await api.get<ElectionOut[]>("/elections");
    setElections(data);
  }

  useEffect(() => {
    load();
  }, []);

  function updateCandidate(i: number, field: keyof CandidateDraft, value: string) {
    setCandidates((prev) => prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/elections", {
        title,
        position,
        description: description || null,
        candidates: candidates.filter((c) => c.name.trim()).map((c) => ({ name: c.name, bio: c.bio || null })),
      });
      setTitle("");
      setPosition("");
      setDescription("");
      setCandidates([{ name: "", bio: "" }]);
      setShowForm(false);
      await load();
    } catch {
      setError("Could not create election.");
    }
  }

  async function handleOpen(id: number) {
    await api.post(`/elections/${id}/open`);
    await load();
  }

  async function handleClose(id: number) {
    await api.post(`/elections/${id}/close`);
    await load();
  }

  async function handleVote(electionId: number) {
    const candidateId = selectedCandidate[electionId];
    if (!candidateId) return;
    try {
      await api.post(`/elections/${electionId}/vote`, { candidate_id: candidateId });
      setVoteMessage((m) => ({ ...m, [electionId]: "Vote recorded. Thank you." }));
    } catch (err: any) {
      setVoteMessage((m) => ({ ...m, [electionId]: err?.response?.data?.detail || "Could not cast vote." }));
    }
  }

  async function loadResults(electionId: number) {
    try {
      const { data } = await api.get<ElectionResults>(`/elections/${electionId}/results`);
      setResults((r) => ({ ...r, [electionId]: data }));
    } catch (err: any) {
      setResults((r) => ({
        ...r,
        [electionId]: err?.response?.data?.detail || "Results are not available yet.",
      }));
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Elections ({elections.length})</h2>
        {canManage && (
          <button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ New election"}</button>
        )}
      </div>

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          {error && <div className="error">{error}</div>}
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          <label>Position</label>
          <input value={position} onChange={(e) => setPosition(e.target.value)} required />
          <label>Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} />

          <label>Candidates</label>
          {candidates.map((c, i) => (
            <div key={i} className="inline-form" style={{ marginBottom: "0.5rem" }}>
              <input
                placeholder="Name"
                value={c.name}
                onChange={(e) => updateCandidate(i, "name", e.target.value)}
              />
              <input
                placeholder="Bio (optional)"
                value={c.bio}
                onChange={(e) => updateCandidate(i, "bio", e.target.value)}
              />
            </div>
          ))}
          <button type="button" onClick={() => setCandidates((prev) => [...prev, { name: "", bio: "" }])}>
            + Add candidate
          </button>
          <button type="submit">Save election</button>
        </form>
      )}

      {elections.map((el) => (
        <div className="card" key={el.id}>
          <div className="page-header">
            <h3>
              {el.title} <span className={`badge badge-${el.status}`}>{el.status}</span>
            </h3>
            {canManage && (
              <div>
                {el.status === "draft" && <button onClick={() => handleOpen(el.id)}>Open voting</button>}
                {el.status === "open" && <button onClick={() => handleClose(el.id)}>Close voting</button>}
              </div>
            )}
          </div>
          <p className="subtitle">
            Position: {el.position}
            {el.description ? ` · ${el.description}` : ""}
          </p>

          {el.status === "open" && (
            <div>
              {el.candidates.map((c) => (
                <label key={c.id} style={{ display: "block", marginBottom: "0.25rem" }}>
                  <input
                    type="radio"
                    name={`election-${el.id}`}
                    checked={selectedCandidate[el.id] === c.id}
                    onChange={() => setSelectedCandidate((s) => ({ ...s, [el.id]: c.id }))}
                  />{" "}
                  {c.name} {c.bio && <span className="subtitle">— {c.bio}</span>}
                </label>
              ))}
              <button onClick={() => handleVote(el.id)}>Cast vote</button>
              {voteMessage[el.id] && <p className="subtitle">{voteMessage[el.id]}</p>}
            </div>
          )}

          {el.status !== "open" && (
            <ul>
              {el.candidates.map((c) => (
                <li key={c.id}>
                  {c.name} {c.bio && <span className="subtitle">— {c.bio}</span>}
                </li>
              ))}
            </ul>
          )}

          <button onClick={() => loadResults(el.id)}>View results</button>
          {results[el.id] && typeof results[el.id] === "string" && (
            <p className="subtitle">{results[el.id] as string}</p>
          )}
          {results[el.id] && typeof results[el.id] === "object" && (
            <table className="table" style={{ marginTop: "0.75rem" }}>
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Votes</th>
                </tr>
              </thead>
              <tbody>
                {(results[el.id] as ElectionResults).results.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.vote_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
      {elections.length === 0 && <p className="subtitle">No elections yet.</p>}
    </div>
  );
}

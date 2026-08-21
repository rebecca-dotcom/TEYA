import { useEffect, useState } from "react";
import { api, type CommitteeOut } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Committees() {
  const { user } = useAuth();
  const [committees, setCommittees] = useState<CommitteeOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const canManage = user?.role === "president" || user?.role === "secretary";

  async function load() {
    const { data } = await api.get<CommitteeOut[]>("/committees");
    setCommittees(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/committees", { name, description: description || null });
      setName("");
      setDescription("");
      setShowForm(false);
      await load();
    } catch {
      setError("Could not create committee.");
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Committees ({committees.length})</h2>
        {canManage && (
          <button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ New committee"}</button>
        )}
      </div>

      {showForm && (
        <form className="card inline-form" onSubmit={handleCreate}>
          {error && <div className="error">{error}</div>}
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
          <label>Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
          <button type="submit">Save committee</button>
        </form>
      )}

      <div className="card-grid">
        {committees.map((c) => (
          <div className="card" key={c.id}>
            <h3>{c.name}</h3>
            <p className="subtitle">{c.description || "No description"}</p>
          </div>
        ))}
        {committees.length === 0 && <p className="subtitle">No committees yet.</p>}
      </div>
    </div>
  );
}

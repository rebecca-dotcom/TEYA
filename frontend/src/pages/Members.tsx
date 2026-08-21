import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type MemberOut, type MemberLoginOut } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Members() {
  const { user } = useAuth();
  const [members, setMembers] = useState<MemberOut[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [committee, setCommittee] = useState("");
  const [error, setError] = useState("");
  const [newLogin, setNewLogin] = useState<MemberLoginOut | null>(null);

  const canManage = user?.role === "president" || user?.role === "secretary";

  async function loadMembers() {
    const { data } = await api.get<MemberOut[]>("/members");
    setMembers(data);
  }

  useEffect(() => {
    loadMembers();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/members", {
        full_name: fullName,
        email: email || null,
        phone: phone || null,
        committee: committee || null,
      });
      setFullName("");
      setEmail("");
      setPhone("");
      setCommittee("");
      setShowForm(false);
      await loadMembers();
    } catch {
      setError("Could not register member.");
    }
  }

  async function handleCreateLogin(memberId: number) {
    setError("");
    try {
      const { data } = await api.post<MemberLoginOut>(`/members/${memberId}/create-login`);
      setNewLogin(data);
      await loadMembers();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not create login.");
    }
  }

  async function handleDelete(member: MemberOut) {
    if (!window.confirm(`Remove ${member.full_name}${member.username ? " and their login" : ""}? This can't be undone.`)) {
      return;
    }
    setError("");
    try {
      await api.delete(`/members/${member.id}`);
      await loadMembers();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not remove member.");
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Members ({members.length})</h2>
        {canManage && (
          <button onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancel" : "+ Register member"}
          </button>
        )}
      </div>

      {error && <div className="error">{error}</div>}

      {newLogin && (
        <div className="success">
          Login created for <strong>{newLogin.member_name}</strong> — username{" "}
          <strong>{newLogin.username}</strong>, password <strong>{newLogin.password}</strong>. Write this
          down now, it won't be shown again.{" "}
          <button className="link-button" onClick={() => setNewLogin(null)} style={{ color: "var(--success)" }}>
            Dismiss
          </button>
        </div>
      )}

      {showForm && (
        <form className="card inline-form" onSubmit={handleCreate}>
          <label>Full name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label>Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          <label>Committee</label>
          <input value={committee} onChange={(e) => setCommittee(e.target.value)} />
          <button type="submit">Save member</button>
        </form>
      )}

      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Committee</th>
            <th>Email</th>
            <th>Joined</th>
            <th>Login</th>
            <th>Digital ID</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.id}>
              <td>{m.full_name}</td>
              <td>{m.committee || "—"}</td>
              <td>{m.email || "—"}</td>
              <td>{m.joined_at}</td>
              <td>
                {m.username ? (
                  m.username
                ) : canManage ? (
                  <button onClick={() => handleCreateLogin(m.id)}>Create login</button>
                ) : (
                  "—"
                )}
              </td>
              <td>
                <Link to={`/members/${m.id}/card`}>View card</Link>
              </td>
              <td>{canManage && <button onClick={() => handleDelete(m)}>Delete</button>}</td>
            </tr>
          ))}
          {members.length === 0 && (
            <tr>
              <td colSpan={7} className="empty">
                No members yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

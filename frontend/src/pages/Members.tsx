import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type MemberOut, type MemberLoginOut } from "../api";
import { useAuth } from "../context/AuthContext";

function initials(name: string) {
  return name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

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

  const canManage = user?.role !== "member";

  async function loadMembers() {
    const { data } = await api.get<MemberOut[]>("/members");
    setMembers(data);
  }

  useEffect(() => { loadMembers(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/members", { full_name: fullName, email: email || null, phone: phone || null, committee: committee || null });
      setFullName(""); setEmail(""); setPhone(""); setCommittee("");
      setShowForm(false);
      await loadMembers();
    } catch { setError("Could not register member."); }
  }

  async function handleCreateLogin(memberId: number) {
    setError("");
    try {
      const { data } = await api.post<MemberLoginOut>(`/members/${memberId}/create-login`);
      setNewLogin(data);
      await loadMembers();
    } catch (err: any) { setError(err?.response?.data?.detail || "Could not create login."); }
  }

  async function handleDelete(m: MemberOut) {
    if (!window.confirm(`Remove ${m.full_name}${m.username ? " and their login" : ""}? This can't be undone.`)) return;
    setError("");
    try {
      await api.delete(`/members/${m.id}`);
      await loadMembers();
    } catch (err: any) { setError(err?.response?.data?.detail || "Could not remove member."); }
  }

  const active = members.filter(m => m.is_active).length;
  const withLogin = members.filter(m => m.username).length;
  const recent = members.slice().sort((a, b) => new Date(b.joined_at).getTime() - new Date(a.joined_at).getTime()).slice(0, 6);

  return (
    <div className="module-page">

      <div className="module-banner module-banner--members">
        <div className="module-banner-left">
          <div className="module-banner-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>
          <div>
            <div className="module-banner-label">Members App</div>
            <h1>Members</h1>
            <p className="module-banner-desc">Register, manage and track association members</p>
          </div>
        </div>
        {canManage && (
          <button className="module-banner-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? "✕ Cancel" : "+ Register Member"}
          </button>
        )}
      </div>

      <div className="module-stats-row">
        <div className="module-stat-box">
          <div className="module-stat-box-value">{members.length}</div>
          <div className="module-stat-box-label">Total Members</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{active}</div>
          <div className="module-stat-box-label">Active</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{members.length - active}</div>
          <div className="module-stat-box-label">Inactive</div>
        </div>
        <div className="module-stat-box">
          <div className="module-stat-box-value">{withLogin}</div>
          <div className="module-stat-box-label">With Login</div>
        </div>
      </div>

      <div className="module-content">

        {error && <div className="error">{error}</div>}

        {newLogin && (
          <div className="success" style={{ marginBottom: "1rem" }}>
            Login created for <strong>{newLogin.member_name}</strong> — username <strong>{newLogin.username}</strong>, password <strong>{newLogin.password}</strong>. Write this down — it won't be shown again.{" "}
            <button className="link-button" onClick={() => setNewLogin(null)} style={{ color: "var(--success)" }}>Dismiss</button>
          </div>
        )}

        {showForm && (
          <form className="card inline-form" onSubmit={handleCreate} style={{ marginBottom: "1.5rem" }}>
            <label>Full name</label>
            <input value={fullName} onChange={e => setFullName(e.target.value)} required />
            <label>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} />
            <label>Phone</label>
            <input value={phone} onChange={e => setPhone(e.target.value)} />
            <label>Committee</label>
            <input value={committee} onChange={e => setCommittee(e.target.value)} />
            <button type="submit">Save member</button>
          </form>
        )}

        {recent.length > 0 && (
          <>
            <div className="module-section-title">Recent Members</div>
            <div className="member-avatar-row" style={{ marginBottom: "2rem" }}>
              {recent.map(m => (
                <div key={m.id} className="member-avatar-chip">
                  <div className="member-avatar-circle">{initials(m.full_name)}</div>
                  <div>
                    <div className="member-avatar-name">{m.full_name}</div>
                    <div className="member-avatar-role">{m.committee || "Member"}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="module-section-title">All Members ({members.length})</div>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Committee</th>
              <th>Email</th>
              <th>Joined</th>
              <th>Login</th>
              <th>Digital ID</th>
              {canManage && <th></th>}
            </tr>
          </thead>
          <tbody>
            {members.map(m => (
              <tr key={m.id}>
                <td><strong>{m.full_name}</strong></td>
                <td>{m.committee || "—"}</td>
                <td>{m.email || "—"}</td>
                <td>{m.joined_at}</td>
                <td>
                  {m.username ? m.username : canManage
                    ? <button onClick={() => handleCreateLogin(m.id)}>Create login</button>
                    : "—"}
                </td>
                <td><Link to={`/members/${m.id}/card`}>View card</Link></td>
                {canManage && <td><button onClick={() => handleDelete(m)}>Delete</button></td>}
              </tr>
            ))}
            {members.length === 0 && (
              <tr><td colSpan={7} className="empty">No members yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

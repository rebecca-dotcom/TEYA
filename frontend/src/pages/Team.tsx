import { useEffect, useState } from "react";
import { api, type UserOut, type Role } from "../api";
import { useAuth } from "../context/AuthContext";

const ROLES: Role[] = ["president", "secretary", "treasurer", "member"];

export default function Team() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<UserOut[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const { data } = await api.get<UserOut[]>("/users");
    setUsers(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRoleChange(userId: number, role: Role) {
    setError("");
    try {
      await api.patch(`/users/${userId}/role`, { role });
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not update role.");
    }
  }

  async function handleTitleSave(userId: number, title: string) {
    setError("");
    try {
      await api.patch(`/users/${userId}/title`, { title: title.trim() || null });
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not update title.");
    }
  }

  async function handleApprove(u: UserOut) {
    setError("");
    try {
      await api.post(`/users/${u.id}/approve`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not approve account.");
    }
  }

  async function handleDelete(u: UserOut) {
    if (!window.confirm(`Remove the login for ${u.full_name} (${u.username})? This can't be undone.`)) {
      return;
    }
    setError("");
    try {
      await api.delete(`/users/${u.id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not remove account.");
    }
  }

  const pending = users.filter((u) => !u.is_approved);
  const approved = users.filter((u) => u.is_approved);

  return (
    <div className="page">
      <h2>Team ({approved.length})</h2>
      {error && <div className="error">{error}</div>}

      {pending.length > 0 && (
        <>
          <h3 style={{ marginTop: "1.5rem", color: "var(--color-accent, #c8a000)" }}>
            Pending Approval ({pending.length})
          </h3>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pending.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name}</td>
                  <td>{u.username}</td>
                  <td style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => handleApprove(u)}>Approve</button>
                    <button onClick={() => handleDelete(u)}>Reject</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 style={{ marginTop: "1.5rem" }}>Approved Members ({approved.length})</h3>
        </>
      )}

      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Username</th>
            <th>Role</th>
            <th>Display title</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {approved.map((u) => (
            <tr key={u.id}>
              <td>{u.full_name}</td>
              <td>{u.username}</td>
              <td>
                {u.id === me?.id ? (
                  <span>{u.role} (you)</span>
                ) : (
                  <select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                )}
              </td>
              <td>
                <input
                  key={u.title || ""}
                  defaultValue={u.title || ""}
                  placeholder="e.g. Developer"
                  onBlur={(e) => {
                    if (e.target.value !== (u.title || "")) {
                      handleTitleSave(u.id, e.target.value);
                    }
                  }}
                />
              </td>
              <td>{u.id !== me?.id && <button onClick={() => handleDelete(u)}>Delete</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

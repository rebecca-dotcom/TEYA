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

  return (
    <div className="page">
      <h2>Team ({users.length})</h2>
      <p className="subtitle">
        Assign Secretary / Treasurer to members who need those permissions. Only the President can do this.
        "Display title" is optional and just changes what shows next to someone's name in the sidebar (e.g.
        "Developer") — it doesn't affect their actual permissions.
      </p>
      {error && <div className="error">{error}</div>}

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
          {users.map((u) => (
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

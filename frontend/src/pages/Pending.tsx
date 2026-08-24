import { useAuth } from "../context/AuthContext";

export default function Pending() {
  const { user, logout } = useAuth();

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", gap: "1rem", padding: "2rem", textAlign: "center" }}>
      <h2>Account Pending Approval</h2>
      <p>Hi <strong>{user?.full_name}</strong>, your account has been created successfully.</p>
      <p>The administrator will review and approve your account shortly. You'll be able to access TEYA Connect once approved.</p>
      <button className="link-button" onClick={logout} style={{ marginTop: "1rem" }}>Log out</button>
    </div>
  );
}

import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await login(username, password);
        navigate("/home");
        return;
      } catch (err: any) {
        const status = err?.response?.status;
        if (status === 401) {
          setError("Incorrect username or password.");
          return;
        }
        if (attempt < 3) {
          setError(`Server is starting up, retrying… (${attempt}/3)`);
          await new Promise(r => setTimeout(r, 10000));
        } else {
          setError("Could not reach the server. Wait 1 minute and try again.");
        }
      }
    }
  }

  return (
    <div className="auth-page">
      <form className="card" onSubmit={handleSubmit}>
        <h1>TEYA Connect</h1>
        <p className="subtitle">Sign in with your username and password</p>
        {error && <div className="error">{error}</div>}
        <label>Username</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoCapitalize="none"
          autoCorrect="off"
          required
        />
        <label>Password</label>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ flex: 1 }}
          />
          <button type="button" onClick={() => setShowPassword(v => !v)} style={{ whiteSpace: "nowrap", padding: "0 0.75rem" }}>
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <button type="submit">Sign in</button>
        <p className="subtitle">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </div>
  );
}

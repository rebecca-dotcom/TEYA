import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await register(username, password, fullName, email);
        navigate("/home");
        return;
      } catch (err: any) {
        const detail = err?.response?.data?.detail;
        if (detail === "Username already taken") {
          setError("That username is already taken. Choose a different one.");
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
        <p className="subtitle">Create your TEYA Connect account — choose any username and password.</p>
        {error && <div className="error">{error}</div>}
        <label>Full name</label>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <label>Username</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoCapitalize="none"
          autoCorrect="off"
          required
        />
        <label>Email address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
        <label>Password</label>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={4}
            required
            style={{ flex: 1 }}
          />
          <button type="button" onClick={() => setShowPassword(v => !v)} style={{ whiteSpace: "nowrap", padding: "0 0.75rem" }}>
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <button type="submit">Create account</button>
        <p className="subtitle">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}

import { createContext, useContext, useState, type ReactNode } from "react";
import { api, type UserOut, type TokenResponse } from "../api";

interface AuthContextValue {
  user: UserOut | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, fullName: string, email?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserOut | null>(() => {
    const raw = localStorage.getItem("teya_user");
    return raw ? JSON.parse(raw) : null;
  });

  function persist(data: TokenResponse) {
    localStorage.setItem("teya_token", data.access_token);
    localStorage.setItem("teya_user", JSON.stringify(data.user));
    setUser(data.user);
  }

  async function login(username: string, password: string) {
    const { data } = await api.post<TokenResponse>("/auth/login", { username, password });
    persist(data);
  }

  async function register(username: string, password: string, fullName: string, email?: string) {
    const { data } = await api.post<TokenResponse>("/auth/register", {
      username,
      password,
      full_name: fullName,
      email: email || undefined,
    });
    persist(data);
  }

  function logout() {
    localStorage.removeItem("teya_token");
    localStorage.removeItem("teya_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

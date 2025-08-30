import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { post } from "./api";
import { setToken as setApiToken } from "./api";

type User = { email: string; role: "admin" | "accounts" } | null;

type AuthContextType = {
  user: User;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User>(null);
  const [token, setToken] = useState<string | null>(null);

  // Restore session from localStorage
  useEffect(() => {
    const t = localStorage.getItem("token");
    const u = localStorage.getItem("user");
    if (t && u) {
      setToken(t);
      setApiToken(t);
      setUser(JSON.parse(u));
    }
  }, []);

  const login = async (email: string, password: string) => {
    const data = await post<{
      token: string;
      role: "admin" | "accounts";
      email: string;
    }>("/auth/login", { email, password });
    setToken(data.token);
    setApiToken(data.token);
    const u: User = { email: data.email, role: data.role };
    setUser(u);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(u));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setApiToken(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  const value = useMemo(() => ({ user, token, login, logout }), [user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

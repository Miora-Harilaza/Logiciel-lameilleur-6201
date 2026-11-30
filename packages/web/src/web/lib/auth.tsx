import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { DEMO_ACCOUNTS } from "./data";
import { can as canPermission, type Permission } from "./permissions";
import type { DemoAccount, RoleId } from "./types";

// Authentification de démonstration : choix d'un compte, pas de mot de passe.
// Pour une vraie authentification, remplacer login/logout par un appel API (cookie de session).
const SESSION_KEY = "lemeilleur:session";

interface AuthValue {
  account: DemoAccount | null;
  role: RoleId | null;
  login: (accountId: string) => DemoAccount | null;
  logout: () => void;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

function readSession(): string | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(SESSION_KEY) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accountId, setAccountId] = useState<string | null>(() => readSession());

  const account = useMemo(() => DEMO_ACCOUNTS.find((a) => a.id === accountId) ?? null, [accountId]);

  const login = useCallback((id: string) => {
    const found = DEMO_ACCOUNTS.find((a) => a.id === id) ?? null;
    if (found) {
      localStorage.setItem(SESSION_KEY, id);
      setAccountId(id);
    }
    return found;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setAccountId(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      account,
      role: account?.role ?? null,
      login,
      logout,
      can: (permission) => canPermission(account?.role, permission),
    }),
    [account, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>.");
  return ctx;
}

/** Page d'accueil après connexion, selon le rôle. */
export function homePathFor(role: RoleId | null): string {
  return role === "parent" ? "/espace-parent" : "/admin";
}

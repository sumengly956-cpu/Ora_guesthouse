import { useState } from "react";
import { AuthContext } from "./authContext";
import { AUTH_KEY, getStoredUser } from "../utils/authStorage";
import { roleOf } from "../utils/permissions";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);

  const login = (u) => {
    localStorage.setItem(AUTH_KEY, JSON.stringify(u));
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem(AUTH_KEY);
    setUser(null);
  };

  // Updates the saved session, for example after the person edits their name
  const refreshUser = (changes) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...changes };
      localStorage.setItem(AUTH_KEY, JSON.stringify(next));
      return next;
    });
  };

  const role = roleOf(user);
  const value = {
    user,
    role,
    isAdmin: role === "ADMIN",
    isStaff: role === "STAFF",
    canManage: role === "ADMIN" || role === "STAFF",
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

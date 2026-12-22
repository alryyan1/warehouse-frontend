import { createContext, useCallback, useContext, useEffect, useState } from "react";
import client from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });

  function storeUser(nextUser) {
    localStorage.setItem("user", JSON.stringify(nextUser));
    setUser(nextUser);
  }

  // Permissions can change while the user is signed in (an admin edits their role),
  // so refresh the stored copy from the server on every app load.
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    client
      .get("/user")
      .then(({ data }) => storeUser(data))
      .catch(() => {});
  }, []);

  async function login(username, password) {
    const { data } = await client.post("/login", { username, password });
    localStorage.setItem("token", data.token);
    storeUser(data.user);
    return data.user;
  }

  async function logout() {
    try {
      await client.post("/logout");
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setUser(null);
    }
  }

  /** True if the user has the permission, or any of them when given an array. */
  const can = useCallback(
    (permission) => {
      const granted = user?.permissions ?? [];
      const wanted = Array.isArray(permission) ? permission : [permission];
      return wanted.some((p) => granted.includes(p));
    },
    [user]
  );

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser: storeUser, isAdmin, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

"use client";
// context/AuthContext.tsx  ← replaces context/AuthContext.js entirely
//
// Non-technical: Remembers who is logged in across every page and every refresh.
// Technical: React Context that stores the user in state + localStorage.
// Exports: user, loading, login(), logout(), updateUser()
//
// updateUser() merges partial updates (e.g. new loyalty_points) without logging out.
// Called by the payment page to update the points badge instantly after purchase.
//
// ⚠ Delete context/AuthContext.js — this file replaces it.

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type User = {
  id:             number;
  username:       string;
  name:           string;
  role:           'customer' | 'producer' | 'admin';
  loyalty_points: number;
};

type AuthContextType = {
  user:       User | null;
  loading:    boolean;
  login:      (userData: User) => void;
  logout:     () => void;
  updateUser: (updates: Partial<User>) => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null, loading: true,
  login: () => {}, logout: () => {}, updateUser: () => {},
});

// Keeps the stored account object predictable across both dashboards.
// If a display name is missing, we safely fall back to the login username.
function normalizeUser(userData: User): User {
  return {
    ...userData,
    name: userData.name?.trim() || userData.username,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,    setUser]    = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // On first render: restore session from localStorage.
  // The finally block ALWAYS runs — it sets loading=false which unblocks
  // every page's loading spinner regardless of whether a user was found.
  useEffect(() => {
    try {
      const saved = localStorage.getItem('glh_user');
      if (saved) setUser(normalizeUser(JSON.parse(saved)));
    } catch {
      localStorage.removeItem('glh_user');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (userData: User) => {
    const normalized = normalizeUser(userData);
    setUser(normalized);
    localStorage.setItem('glh_user', JSON.stringify(normalized));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('glh_user');
    router.push('/AuthPage');
  };

  // Merges partial changes into the user object without requiring re-login.
  // Example: updateUser({ loyalty_points: 250 }) after a purchase
  const updateUser = (updates: Partial<User>) => {
    setUser(prev => {
      if (!prev) return prev;
      const updated = normalizeUser({ ...prev, ...updates } as User);
      localStorage.setItem('glh_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import type { EducationLevel } from '@/types';
import { API_BASE_URL } from '@/lib/opportunities';

export interface User {
  id: string;
  name: string;
  email: string;
  role?: 'STUDENT' | 'ADMIN';
  educationLevel?: EducationLevel;
  majorId?: string | null;
  major?: {
    id: string;
    name: string;
    category?: string;
    educationLevel?: EducationLevel;
  } | null;
  university?: string | null;
  avatarUrl?: string | null;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthModalOpen: boolean;
  login: (token: string, user: User) => void;
  updateUser: (updatedUser: User) => void;
  logout: () => void;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const defaultAuthContext: AuthContextType = {
  user: null,
  token: null,
  isAuthModalOpen: false,
  login: () => {},
  updateUser: () => {},
  logout: () => {},
  openAuthModal: () => {},
  closeAuthModal: () => {},
};

const AuthContext = createContext<AuthContextType>(defaultAuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('kesempatankita_token');
    const savedUser = localStorage.getItem('kesempatankita_user');
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error('Gagal memuat sesi user:', e);
      }

      fetch(`${API_BASE_URL}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.data) {
            setUser(json.data);
            localStorage.setItem('kesempatankita_user', JSON.stringify(json.data));
          }
        })
        .catch(() => {});
    }
  }, []);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('kesempatankita_token', newToken);
    localStorage.setItem('kesempatankita_user', JSON.stringify(newUser));
    setIsAuthModalOpen(false);
  };

  const updateUser = (updatedUser: User) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedUser };
      localStorage.setItem('kesempatankita_user', JSON.stringify(merged));
      return merged;
    });
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('kesempatankita_token');
    localStorage.removeItem('kesempatankita_user');
    localStorage.removeItem('kesempatankita_applications');
    window.dispatchEvent(new Event('kesempatankita:logout'));
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthModalOpen,
        login,
        updateUser,
        logout,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  return context || defaultAuthContext;
}

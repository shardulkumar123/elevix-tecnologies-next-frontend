"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { LOCAL_STORAGE_KEYS } from "@/constants";
import { axiosInstance } from "@/lib/api-client";

import { DecodedUser, decodeToken, isTokenExpired } from "../utils/jwt";

interface AuthContextType {
  user: DecodedUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<DecodedUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const logout = useCallback(async () => {
    try {
      await axiosInstance.post("/auth/logout");
    } catch {
      // Ignore network errors during logout cleanup
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem(LOCAL_STORAGE_KEYS.token);
    }
    setToken(null);
    setUser(null);
    setIsLoading(false);
    router.push("/admin/login");
  }, [router]);

  const login = useCallback((newToken: string) => {
    if (typeof window !== "undefined") {
      // Ensure legacy token key is removed from localStorage; session uses HttpOnly cookies
      localStorage.removeItem(LOCAL_STORAGE_KEYS.token);
    }
    setToken(newToken);
    const decoded = decodeToken(newToken);
    setUser(decoded);
    setIsLoading(false);
  }, []);

  // Initialize auth state from server HttpOnly session cookie
  useEffect(() => {
    let active = true;
    const initializeAuth = async () => {
      try {
        if (typeof window !== "undefined") {
          localStorage.removeItem(LOCAL_STORAGE_KEYS.token);
        }
        const profile = (await axiosInstance.get("/auth/me")) as unknown as {
          id: string;
          email: string;
          role: "ADMIN" | "EDITOR";
        };
        if (active && profile?.id) {
          setUser({
            id: profile.id,
            email: profile.email,
            role: profile.role,
          });
        }
      } catch {
        if (active) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    initializeAuth();
    return () => {
      active = false;
    };
  }, []);

  // Periodic token expiration check when in-memory token is present
  useEffect(() => {
    if (!token) return;

    const checkExpiration = () => {
      if (isTokenExpired(token)) {
        void logout();
      }
    };

    const interval = setInterval(checkExpiration, 60000);
    return () => clearInterval(interval);
  }, [token, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

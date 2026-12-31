import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { AdminUser } from "../types/admin";
import { adminFetch } from "../services/apiClient";

interface AdminAuthContextType {
  admin: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isLoading: boolean;
  login: (mobileNumber: string, password: string) => Promise<void>;
  sendOtp: (mobileNumber: string, inviteCode: string) => Promise<any>;
  register: (payload: any) => Promise<void>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

export const AdminAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("ishavya_admin_token"));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // The server decides who is a super admin and says so in the session; the
  // portal used to keep its own copy of two phone numbers in the code.
  const isSuperAdmin = !!admin && admin.role === "SUPER_ADMIN";

  useEffect(() => {
    async function verifySession() {
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const res = await adminFetch("/auth/me");
        if (res.success && res.admin) {
          setAdmin(res.admin);
        } else {
          logout();
        }
      } catch (err) {
        logout();
      } finally {
        setIsLoading(false);
      }
    }
    verifySession();
  }, [token]);

  const login = async (mobileNumber: string, password: string) => {
    const res = await adminFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ mobileNumber, password })
    });

    if (res.token && res.admin) {
      setToken(res.token);
      setAdmin(res.admin);
      localStorage.setItem("ishavya_admin_token", res.token);
    }
  };

  const sendOtp = async (mobileNumber: string, inviteCode: string) => {
    return await adminFetch("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ mobileNumber, signupCode: inviteCode })
    });
  };

  const register = async (payload: any) => {
    const res = await adminFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    if (res.token && res.admin) {
      setToken(res.token);
      setAdmin(res.admin);
      localStorage.setItem("ishavya_admin_token", res.token);
    }
  };

  const logout = () => {
    setToken(null);
    setAdmin(null);
    localStorage.removeItem("ishavya_admin_token");
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated: !!admin && !!token,
        isSuperAdmin,
        isLoading,
        login,
        sendOtp,
        register,
        logout
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
};

import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AdminAuthProvider, useAdminAuth } from "./context/AdminAuthContext";
import { Header } from "./components/common/Header";
import { Sidebar } from "./components/common/Sidebar";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ProductsPage } from "./pages/ProductsPage";
import { UsersPage } from "./pages/UsersPage";
import { AstrologersPage } from "./pages/AstrologersPage";
import { CouponsPage } from "./pages/CouponsPage";

const ProtectedLayout: React.FC<{ basePath: string; children: React.ReactNode }> = ({ basePath, children }) => {
  const { isAuthenticated, isLoading } = useAdminAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
        <div className="text-xs font-bold text-[#5B1F24] flex items-center gap-2">
          <div className="w-5 h-5 rounded-full border-2 border-[#5B1F24] border-t-transparent animate-spin" />
          <span>Verifying Admin Session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={basePath || "/"} replace />;
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col font-sans text-[#222222]">
      <Header />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6 overflow-y-auto max-w-7xl">
          {children}
        </main>
      </div>
    </div>
  );
};

const PublicLoginRoute: React.FC<{ basePath: string }> = ({ basePath }) => {
  const { isAuthenticated, isLoading } = useAdminAuth();

  if (!isLoading && isAuthenticated) {
    return <Navigate to={`${basePath}/dashboard`} replace />;
  }

  return <LoginPage />;
};

export function AdminPortalRoot({ basePath = "" }: { basePath?: string }) {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="/" element={<PublicLoginRoute basePath={basePath} />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedLayout basePath={basePath}>
              <DashboardPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/products"
          element={
            <ProtectedLayout basePath={basePath}>
              <ProductsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/coupons"
          element={
            <ProtectedLayout basePath={basePath}>
              <CouponsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedLayout basePath={basePath}>
              <UsersPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/astrologers"
          element={
            <ProtectedLayout basePath={basePath}>
              <AstrologersPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/onboarding"
          element={
            <ProtectedLayout basePath={basePath}>
              <AstrologersPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/performance"
          element={
            <ProtectedLayout basePath={basePath}>
              <AstrologersPage />
            </ProtectedLayout>
          }
        />
        <Route path="*" element={<Navigate to={basePath || "/"} replace />} />
      </Routes>
    </AdminAuthProvider>
  );
}

export default AdminPortalRoot;

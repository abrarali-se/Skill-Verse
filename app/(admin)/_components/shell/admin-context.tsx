"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { AdminProfile } from "@/lib/admin-auth";

const AdminContext = createContext<AdminProfile | null>(null);

export function useAdmin(): AdminProfile {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin must be used inside AdminProvider");
  return value;
}

interface AdminProviderProps {
  profile: AdminProfile;
  children: ReactNode;
}

/** Provides the authenticated administrator profile to the admin shell and its views. */
export function AdminProvider({ profile, children }: AdminProviderProps) {
  return <AdminContext.Provider value={profile}>{children}</AdminContext.Provider>;
}

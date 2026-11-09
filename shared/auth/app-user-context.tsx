"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { AppUser } from "@/shared/auth/user-auth";

const AppUserContext = createContext<AppUser | null>(null);

export function useAppUser() {
  const value = useContext(AppUserContext);
  if (!value) throw new Error("useAppUser must be used inside AppUserProvider");
  return value;
}

export function AppUserProvider({ user, children }: { user: AppUser; children: ReactNode }) {
  return <AppUserContext.Provider value={user}>{children}</AppUserContext.Provider>;
}

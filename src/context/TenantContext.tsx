"use client";

import { createContext, useContext } from "react";

export type TenantModule = {
  id: string;
  key: string;
  label: string;
  enabled: boolean;
};

export type TenantInfo = {
  id: string;
  name: string;
  slug: string;
  status: string;
  planName: string;
  userRole: string;
  branchId: string | null;
};

type TenantContextValue = {
  tenant: TenantInfo;
  modules: TenantModule[];
  enabledModuleKeys: string[];
  hasModule: (key: string) => boolean;
};

const TenantContext = createContext<TenantContextValue | null>(null);

export function TenantProvider({
  children,
  tenant,
  modules,
}: {
  children: React.ReactNode;
  tenant: TenantInfo;
  modules: TenantModule[];
}) {
  const enabledModuleKeys = modules.filter((m) => m.enabled).map((m) => m.key);

  function hasModule(key: string) {
    return enabledModuleKeys.includes(key);
  }

  return (
    <TenantContext.Provider value={{ tenant, modules, enabledModuleKeys, hasModule }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error("useTenant must be used inside TenantProvider");
  return ctx;
}

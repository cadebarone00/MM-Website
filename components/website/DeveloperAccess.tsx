"use client";

import { createContext, useContext, type ReactNode } from "react";

/** Whether the signed-in login is a developer (set once by app/dashboard/layout.tsx on the server). */
const DeveloperContext = createContext(false);
export function DeveloperProvider({ developer, children }: { developer: boolean; children: ReactNode }) {
  return <DeveloperContext.Provider value={developer}>{children}</DeveloperContext.Provider>;
}
export const useDeveloper = () => useContext(DeveloperContext);

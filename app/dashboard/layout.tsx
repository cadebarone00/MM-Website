import type { ReactNode } from "react";
import { DeveloperProvider } from "@/components/website/DeveloperAccess";
import { isWebsiteDeveloper } from "@/lib/website/websiteDeveloper";

/** Every dashboard page: works out once (on the server) whether this login sees the Developer menu section. */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  return <DeveloperProvider developer={await isWebsiteDeveloper()}>{children}</DeveloperProvider>;
}

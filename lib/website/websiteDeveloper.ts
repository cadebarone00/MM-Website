import "server-only";
import { cache } from "react";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { isAppDeveloper } from "@/lib/app/appDevelopers";

/**
 * Website dashboard → Developer (owner 2026-11-30): only for logins on the same developer list the app uses
 * (Vercel setting APP_DEVELOPER_EMAILS: Cade + Cam). Checked on the server; signed out = not a developer.
 */
export const isWebsiteDeveloper = cache(async (): Promise<boolean> => {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return false;
  return isAppDeveloper(current.account.email);
});

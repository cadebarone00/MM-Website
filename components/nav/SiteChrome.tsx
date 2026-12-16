"use client";

import type { ReactNode } from "react";
import { SeasonCatalogProvider, type SeasonCatalogData } from "@/components/SeasonCatalogProvider";
import { usePathname } from "next/navigation";
import { PlatformHeader } from "@/components/platform/PlatformHeader";
import { SiteBottomNav } from "@/components/nav/SiteBottomNav";
import { chromePathname, isSiteBottomNavHidden, SITE_BOTTOM_NAV_CONTENT_CLASS } from "@/lib/navigation/siteBottomNav";
import { AreaNavigation } from "./AreaNavigation";
import { RoundExitProvider } from "./RoundExit";
import { SimulatorBridge } from "@/components/dev/SimulatorBridge";
import { PageScrollBackground } from "./PageScrollBackground";

/** V2 owns app navigation. Marketing and Tap In own their web surfaces. */
export function SiteChrome({ children, catalog }: { children: ReactNode; catalog: SeasonCatalogData }) {
  const pathname = usePathname();
  // HQ owns its desktop shell; consumer routes keep their existing chrome.
  if (pathname === "/admin/hq" || pathname.startsWith("/admin/hq/")) return children;
  if (pathname.startsWith("/tap-in/") || pathname.startsWith("/balata-live/")) return children;
  // "/" is the marketing website now (owner 2026-11-28), so it gets no app bar either.
  if (["/", "/balata-press", "/website", "/dev-website", "/dashboard", "/tap-in", "/balata-live", "/broadcast"].includes(pathname) || pathname.startsWith("/website/") || pathname.startsWith("/dashboard/")) return children;
  const content = <div className="app-camera-buffer"><AreaNavigation><RoundExitProvider>
    <PageScrollBackground /><AppChrome>{children}</AppChrome>
  </RoundExitProvider></AreaNavigation></div>;
  return <SeasonCatalogProvider initial={catalog}>{process.env.NODE_ENV === "development" ? <SimulatorBridge>{content}</SimulatorBridge> : content}</SeasonCatalogProvider>;
}

function AppChrome({ children }: { children: ReactNode }) {
  const rawPathname = usePathname();
  const pathname = chromePathname(rawPathname);
  if (pathname === "/dev" || pathname.startsWith("/dev/auth/") || isOnboardingScreen(pathname) || ["/new-user", "/signup", "/login", "/dev/gps", "/dev/signup-sim", "/dev/tv"].includes(pathname) || pathname.startsWith("/dev/live/") || pathname.startsWith("/dev/notifications/") || pathname === "/dev/brand" || pathname.startsWith("/dev/brand/")) return children;
  const hideBottomNav = isSiteBottomNavHidden(rawPathname);
  const ownShell = pathname === "/t" || pathname.startsWith("/t/") || pathname === "/tournaments" || pathname.startsWith("/tournaments/") || pathname.startsWith("/admin/") || pathname.startsWith("/play/") || pathname === "/dev/play" || pathname.startsWith("/dev/play/") || pathname.startsWith("/dev/invites/") || pathname.startsWith("/golf-trips/") || pathname === "/dev/tournament" || pathname.startsWith("/dev/tournament/") || pathname.startsWith("/rounds/") || pathname === "/dev/tourney"
    || pathname.startsWith("/leagues/") || pathname === "/dev/leagues"
    // Edit profile has its own top bar (back | Edit profile | Save) right under the camera (owner request 2026-11-13).
    || pathname === "/profile" || pathname === "/profile/user" || /^\/profile\/[^/]+\/?$/.test(pathname) || pathname === "/settings"
    || pathname === "/profile/edit" || pathname === "/profile/search"
    // Someone's Friends list (2026-11-20): its own top bar too (Back | @username).
    || pathname === "/profile/user-friends" || /^\/profile\/[^/]+\/friends\/?$/.test(pathname);
  const title = pathname === "/" ? "The Maroon" : pathname === "/leagues" ? "Leagues" : pathname === "/settings" ? "Settings" : pathname === "/profile/search" ? "Find Golfers" : pathname === "/profile/friends" ? "Friends" : pathname === "/profile" || pathname.startsWith("/profile/") ? "Profile" : undefined;
  return <>
    <div className={`app-camera-content ${hideBottomNav ? "" : SITE_BOTTOM_NAV_CONTENT_CLASS}`}>
      {pathname === "/" || pathname === "/golf-trips" || pathname === "/leagues" ? <div className="hidden lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:block"><PlatformHeader wordmark={false} /></div> : !ownShell && <PlatformHeader home={pathname === "/"} title={title} />}
      {children}
    </div>
    {!hideBottomNav && <SiteBottomNav />}
  </>;
}

/** The real sign-up / onboarding screens (Pending accounts Phase 6) are full-screen, like their /dev/auth designs. */
const isOnboardingScreen = (pathname: string) =>
  pathname === "/start" || pathname.startsWith("/start/") || pathname === "/onboarding" || pathname.startsWith("/onboarding/");

import { LegalPage, legalMetadata } from "@/components/legal/LegalPage";
import { PRIVACY_TEXT } from "@/lib/legal/legalDocs";

// Public Privacy Policy (owner 2026-12-21, App Store blocker A1). Words: docs/legal/privacy-policy.md.
export const metadata = legalMetadata("Privacy Policy", "What Balata collects, why, who we share it with, and the choices you have.", "/privacy");

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" text={PRIVACY_TEXT} />;
}

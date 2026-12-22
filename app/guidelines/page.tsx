import { LegalPage, legalMetadata } from "@/components/legal/LegalPage";
import { GUIDELINES_TEXT } from "@/lib/legal/legalDocs";

// Public Community Guidelines (owner 2026-12-21, App Store blocker A1). Words: docs/legal/community-guidelines.md.
export const metadata = legalMetadata("Community Guidelines", "Trash talk is welcome. Slurs, threats, sexual content, harassment and cheating aren't.", "/guidelines");

export default function GuidelinesPage() {
  return <LegalPage title="Community Guidelines" text={GUIDELINES_TEXT} />;
}

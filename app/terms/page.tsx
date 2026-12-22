import { LegalPage, legalMetadata } from "@/components/legal/LegalPage";
import { TERMS_TEXT } from "@/lib/legal/legalDocs";

// Public Terms & Conditions (owner 2026-12-21, App Store blocker A1). Words: docs/legal/terms-and-conditions.md.
export const metadata = legalMetadata("Terms & Conditions", "The agreement between you and Balata for using the Balata Golf App and website.", "/terms");

export default function TermsPage() {
  return <LegalPage title="Terms & Conditions" text={TERMS_TEXT} />;
}

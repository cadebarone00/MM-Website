# App feedback review

**Side:** App + Server. **Status:** review_required. **Date:** 2026-11-26.

Signed-in users can send up to 4,000 characters of free text to a private Supabase table through the app API. Messages may include personal data or third-party information. The server derives identity from the verified session, limits submissions to five per account per hour, and only platform admins can read the latest 100 messages. Direct client table access is revoked. The inbox shows message text and time, not the account identifier. Author linkage becomes null if the auth account is deleted; message content is retained until a retention/deletion process is established. No attachments, analytics, external messaging, payments, subscriptions, ads or sponsorship are added.

Privacy notice, handling sensitive and third-party content, deletion and retention schedules, moderation, abuse response, administrative access auditing, user rights, minors, provider/store requirements and legal review remain unresolved and review_required. Verify branding rights and any user-submitted intellectual property handling. Ownership, audience and jurisdictions are not established. No release or deployment has been approved or verified. The SQL must be reviewed and run separately by the owner before the endpoint can work.

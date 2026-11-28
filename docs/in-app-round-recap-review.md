# In-app round recap feature review

**Side:** App

**Scope, 2026-11-27:** A signed-in player on Play may see one full-screen recap of their latest non-imported round played on the previous local calendar day. It reads the existing authenticated profile response, displays course, score and holes, and links to the player's rounds. Dismissal stores a single account-scoped round identifier on the device. This is separate from push notifications, does not send messages, and does not add a server or database record. The recap can be missed if the player does not open Play the following day; it is not a delivery guarantee. Imported/history rounds are excluded. Deployment and device verification are outstanding.

**Status: review_required.** Owner, jurisdictions, intended audience, counsel and release review remain unassigned. No compliance or release authorization is implied.

- Privacy, personal data and accounts: the existing authenticated profile endpoint supplies the user's own golf data. The identifier stored in AsyncStorage is device-local and account-scoped; storage is not encrypted, and a later dismissal replaces it. It is not currently cleared by account deletion or sign-out. Define deletion and device-retention behavior before release.
- Security: review shared-device exposure, account switching, storage integrity, and authenticated profile authorization. Failed reads or storage must not block the app.
- Retention: the last dismissed identifier persists until replaced or app data is removed; no server-side recap state. Establish retention and deletion requirements.
- Intellectual property and media: the design uses existing app fonts and a geometric score motif; no screenshot or third-party images were copied. Verify rights to existing fonts and branding. User-generated content and golf course names originate from the existing profile; review existing rights, moderation and correction paths.
- Payments, subscriptions, advertising and sponsorship: this implementation adds no commerce, marketing placement or sponsor content. Applicability and any future reuse need review; no blanket exclusion is asserted.
- Platform/provider rules and minors: review store policies, audience and accessibility. No new push permissions or notification provider is used.
- Professional legal review: privacy notices, local retention, deletion and applicable jurisdiction/provider obligations remain review_required; obtain qualified review before release.

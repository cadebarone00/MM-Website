# Drills menu review

**Side:** App

2026-12-14. Status: `review_required`. Scope: local category navigation, bundled drill search and empty Friends/Worldwide leaderboard controls. Existing live drill session behavior is unchanged. No people search, leaderboard data access, new storage, payments, subscriptions, ads, sponsorships, user-generated content or new external assets are implemented. Existing code and icons are reused; ownership and license evidence remain subject to the project-wide review.

Before implementing rankings or people search, review profile and score visibility, consent and blocking, authentication and authorization, retention and deletion, moderation and abuse, applicable platform rules and professional legal review. Establish ranking and data policies before release. All checklist categories, including privacy, personal data, IP, security, retention, UGC, payments, subscriptions, advertising and sponsorship, remain `review_required` pending an accountable reviewer and applicable evidence; no conclusion of legal compliance or deployment approval is made.

2026-12-14 scope extension: Around the World calculates a self-reported score and medal in screen memory only; leaving the screen loses it, and this flow no longer creates a friend-visible session. No new server data, third-party assets, UGC, monetization or sponsorship is introduced. Before persistence or publishing results, review privacy, score visibility, retention/deletion, abuse, security, platform rules and professional legal obligations. Existing unresolved categories remain review_required.

2026-12-14 artwork: the owner supplied the four Balata medal designs; a transparent-background derivative is bundled in the app. Asset ownership and licensing evidence and platform/legal review remain review_required.

2026-12-14 scope extension: signed-in users create, cancel and finish self-reported drill sessions. Stored data includes profile ID, drill, difficulty, start/finish/cancel times and calculated score; best scores are derived from completed sessions. Friends see permitted drill activity, difficulty and best medal through the existing friend/block audience. Data uses existing Supabase storage and profile-deletion cascade; retention, privacy notices, account-deletion verification, visibility preferences, abuse/security, consent, provider/platform rules and professional legal review remain review_required. No new payments, subscriptions, advertising, sponsorship or user-generated media; asset rights remain review_required. Migration and deployment are not verified.

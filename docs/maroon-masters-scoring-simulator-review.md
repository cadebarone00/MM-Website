# Maroon Masters scoring simulator review

**Side:** App  
**Date:** 2027-01-02  
**Status:** review_required; implemented locally, not verified for deployment or on a phone.

The development simulator uses a fictional trip, profiles and scores with the existing in-app mock trip server. It exercises the trip screen, an organizer's start steps, a player's score entry and submission, and the organizer's end step. The second phone's matching entries are simulated; this is not a test of the production server, database, real multi-device synchronization or notifications. Sample scoring operations use a memory-only scoring queue. The simulator uses the existing signed-in app environment and existing non-trip services may still be called by shared screens; verify network isolation and cleanup before distribution.

Privacy, personal data and retention: sample trip data and its queue are fictional and memory-only, but shared services require a device and network audit. Security: the mock is scoped to the sample trip ID; verify no sample operation can reach a real trip or be replayed outside the simulator. Intellectual property: the trip name and existing app assets follow the project's existing rights assumptions; verify before external distribution. UGC, media, payments, subscriptions, advertising and sponsorship: no new collection, uploads or monetization is intentionally added; confirm this against any shared screens shown in the simulator. Provider, platform and professional review: existing terms and distribution restrictions remain unresolved; obtain applicable owner and legal review before release. No production compliance or deployment is asserted.

# Profile photo upload reliability review

**Side:** App + Server

**Status: review_required; implementation local; TestFlight, server deployment and device verification outstanding.** Onboarding and profile editing pick an image, try to resize/convert it locally to an 800-pixel JPEG, then upload to the existing authenticated photo service. If conversion fails, only known JPEG, PNG or WebP files are sent with their true MIME type; picker and unsupported-format failures are reported. The existing public-read profile-photos bucket, profile avatar path, server authorization and storage remain unchanged. Verify real iPhone camera HEIC, JPEG, screenshots, iCloud assets, picker permissions, retry, size limits, server authentication, storage configuration, image visibility and deletion on the actual TestFlight build.

Edit Profile shows a circular confirmation preview after the native square crop; onboarding already previews a circle. A non-JSON HTTP reply now reports its status instead of a connection error, while a network exception retains the connection message. This distinction does not identify the reported tester failure; verify with a real signed-in upload. The live public bucket was observed to exist and the endpoint rejected an anonymous request, but authenticated storage writes remain unverified.

Privacy, personal data, security, public photo visibility, user-generated content, image rights, retention, deletion, minors, platform/provider rules and professional legal review remain review_required. No new payments, subscriptions, advertising or sponsorship flows are intended; applicability remains review_required. This record is not release approval.

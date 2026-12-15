/**
 * iOS Universal Links (QR Invites, spec 2026-12-08): scanning a QR link with the phone's Camera opens Balata straight to
 * the join / add-friend screen when it's installed. Apple fetches this file; it must be public JSON with no redirect.
 */
const APP_ID = "65KG99L3KN.site.themaroon.app";

export function GET() {
  return Response.json({
    applinks: {
      details: [{
        appIDs: [APP_ID],
        components: [
          { "/": "/golf-trips/join/*" },
          { "/": "/leagues/join", "?": { code: "?*" } },
          { "/": "/tourneys/join", "?": { code: "?*" } },
          { "/": "/rounds/join", "?": { code: "?*" } },
          { "/": "/f/*" },
          { "/": "/website/open" },
        ],
      }],
    },
  }, { headers: { "Cache-Control": "public, max-age=3600" } });
}

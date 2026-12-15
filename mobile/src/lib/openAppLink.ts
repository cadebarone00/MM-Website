/**
 * The "Open Balata" link (https://www.balatagolfapp.com/website/open, used by the testimonial ask email, owner
 * 2026-12-15). When the app is installed the phone hands the link to the app; the app should just land on Play, not
 * look for a screen called "website/open". Anything else is not ours and returns null.
 */
export function openAppPath(link: string): string | null {
  const match = /^(?:https?:\/\/(?:www\.)?balatagolfapp\.com)?(\/website\/open)\/?(?:[?#].*)?$/i.exec(link.trim());
  return match ? "/" : null;
}

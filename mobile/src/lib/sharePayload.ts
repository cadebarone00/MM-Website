export type ShareRequest = { url?: string | null; text: string };

/**
 * What we hand Apple's / Android's share sheet. On iPhone the link goes in on its own (`url`) so the sheet shows the
 * link preview card at the top; Android only takes text, so the link goes on the end of the message.
 */
export function sharePayload(os: string, { url, text }: ShareRequest): { message: string; url?: string } {
  if (!url) return { message: text };
  if (os === "ios") return { url, message: text };
  return { message: `${text}\n${url}` };
}

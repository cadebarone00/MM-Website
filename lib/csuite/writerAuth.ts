import { timingSafeEqual } from "node:crypto";

/** The Claude scheduled task's key check (CSUITE_WRITER_TOKEN). Constant-time; an unset or empty token lets nobody in. */
export function writerAllowed(header: string | null, token: string | undefined): boolean {
  if (!token || !header) return false;
  const supplied = Buffer.from(header);
  const wanted = Buffer.from(`Bearer ${token}`);
  return supplied.length === wanted.length && timingSafeEqual(supplied, wanted);
}

/** An optimistic edit is confirmed only after its latest request was acknowledged and refreshed data matches. */
export function scoreEditConfirmed(latest: number | undefined, acknowledged: number | undefined, pending: unknown, saved: unknown): boolean {
  return latest !== undefined && latest === acknowledged && JSON.stringify(pending) === JSON.stringify(saved);
}

/**
 * Keeps Like / Follow taps in order (round sheet top bar): a reply only lands if no newer tap came after it, and a
 * refresh is dropped while a tap is in flight or if a tap started after the refresh did. Fixes a quick Like → Unlike
 * showing the wrong heart when the replies come back out of order.
 */
export function socialOrder() {
  let seq = 0;
  let inFlight = 0;
  return {
    /** A tap starts: its number. */
    tap: () => { inFlight++; return ++seq; },
    /** A tap's reply (or failure) came back. */
    done: () => { inFlight = Math.max(0, inFlight - 1); },
    replyFresh: (tapSeq: number) => tapSeq === seq,
    /** A refresh starts: the tap number it saw. */
    loadStart: () => seq,
    loadFresh: (seenSeq: number) => inFlight === 0 && seenSeq === seq,
  };
}

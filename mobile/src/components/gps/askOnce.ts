/**
 * Wraps a yes/no request (like the location prompt) so it runs at most once: every caller, including ones that
 * arrive while the first request is still open, waits for and gets the same answer. A failed request answers no.
 */
export function askOnce(request: () => Promise<boolean>): () => Promise<boolean> {
  let answer: Promise<boolean> | null = null;
  return () => {
    answer ??= request().then((granted) => granted === true, () => false);
    return answer;
  };
}

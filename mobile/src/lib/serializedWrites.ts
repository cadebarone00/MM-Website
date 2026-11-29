/** Serializes device writes so an older score cannot overwrite a newer one. A failed write is reported to its caller. */
export function serializedWrites<T>(write: (value: T) => Promise<void>) {
  let tail: Promise<void> = Promise.resolve();
  return (value: T): Promise<void> => {
    const result = tail.then(() => write(value));
    tail = result.catch(() => {});
    return result;
  };
}

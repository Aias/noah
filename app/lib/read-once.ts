/** Remembers what was read from each address, except what failed to load. */
export function readOnce<Result>(
  read: (address: string) => Promise<Result>
): (address: string) => Promise<Result> {
  const known = new Map<string, Promise<Result>>();
  return (address) => {
    const reading = known.get(address) ?? read(address);
    reading.catch(() => known.delete(address));
    known.set(address, reading);
    return reading;
  };
}

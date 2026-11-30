// Bounded, per-domain TTL cache. Expired entries never mask an API error.
export function createDomainCache({ ttl = 60_000, limit = 1000, now = Date.now } = {}) {
  const entries = new Map();
  const pending = new Map();
  return async function read(domain, loader) {
    const entry = entries.get(domain);
    if (entry && entry.expires > now()) return entry.value;
    if (pending.has(domain)) return pending.get(domain);
    const promise = Promise.resolve().then(loader).then(value => {
      if (entries.size >= limit) entries.delete(entries.keys().next().value);
      entries.set(domain, { value, expires: now() + ttl });
      return value;
    }).finally(() => pending.delete(domain));
    pending.set(domain, promise);
    return promise;
  };
}

export function createDomainCache(options?: { ttl?: number; limit?: number; now?: () => number }): <T>(domain: string, loader: () => Promise<T>) => Promise<T>;

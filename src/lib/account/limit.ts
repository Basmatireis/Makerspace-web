import { config } from '../config';

/** Counts tries per client in memory. Core sees only this server, so it cannot tell visitors apart. */
export class Limit {
  private readonly tries = new Map<string, number[]>();

  constructor(
    private readonly count: number,
    private readonly windowMs: number,
  ) {}

  /** False once a client has used up its tries. */
  allow(client: string, now = Date.now()): boolean {
    if (this.tries.size > 10_000)
      for (const [key, times] of this.tries) if (times.at(-1)! <= now - this.windowMs) this.tries.delete(key);
    const recent = (this.tries.get(client) ?? []).filter((time) => time > now - this.windowMs);
    if (recent.length >= this.count) return false;
    this.tries.set(client, [...recent, now]);
    return true;
  }
}

/** The address of the visitor. IPv6 clients own a whole /64, so that counts as one. */
export function clientOf(request: Request, socketAddress: string, proxies = config.proxies): string {
  const forwarded = (request.headers.get('x-forwarded-for') ?? '').split(',').map((part) => part.trim());
  const address = (proxies > 0 && forwarded.at(-proxies)) || socketAddress;
  if (!address.includes(':') || address.includes('.')) return address;
  const [head = '', tail] = address.split('::');
  const groups = head.split(':').filter(Boolean);
  if (tail !== undefined) while (groups.length < 8 - tail.split(':').filter(Boolean).length) groups.push('0');
  return groups.slice(0, 4).join(':');
}

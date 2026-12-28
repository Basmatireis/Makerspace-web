import { describe, expect, it } from 'vitest';
import { isAccountPath, seal, unseal } from '../../src/lib/account/cookie';
import { deviceOf } from '../../src/lib/account/device';
import { clientOf, Limit } from '../../src/lib/account/limit';
import { amountOf, euro, history } from '../../src/lib/account/view';

describe('session cookie', () => {
  it('hides the token and opens only with the same key', () => {
    const value = seal('secret-token', 'key');
    expect(Buffer.from(value, 'base64url').toString()).not.toContain('secret-token');
    expect(unseal(value, 'key')).toBe('secret-token');
    expect(unseal(value, 'other')).toBeNull();
    expect(unseal(value.slice(0, -4) + 'AAAA', 'key')).toBeNull();
    expect(unseal('', 'key')).toBeNull();
  });
  it('returns to account pages only', () => {
    expect(isAccountPath('/konto/drucke/0193f5a0-0000')).toBe(true);
    for (const path of ['//evil.example', '/konto//evil', 'https://evil.example', '/konto/..', '/'])
      expect(isAccountPath(path)).toBe(false);
  });
});

describe('name of a device', () => {
  const of = (agent: string) => deviceOf(new Request('http://x', { headers: { 'user-agent': agent } }));
  it('says browser and system and nothing else of the header', () => {
    const chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
    expect(of(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome}`)).toBe('Chrome, Windows');
    expect(of(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Edg/140.0`)).toBe('Edge, Windows');
    expect(of('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0')).toBe('Firefox, Linux');
    expect(of('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile/15E148 Safari/604.1')).toBe(
      'Safari, iPhone',
    );
    expect(of('<b>visit evil.example</b>')).toBeUndefined();
  });
});

describe('limit per client', () => {
  it('blocks after the last try and opens again later', () => {
    const limit = new Limit(2, 1000);
    expect([limit.allow('a', 0), limit.allow('a', 1), limit.allow('a', 2), limit.allow('b', 2)]).toEqual([
      true,
      true,
      false,
      true,
    ]);
    expect(limit.allow('a', 1002)).toBe(true);
  });
  it('believes only the header of trusted proxies', () => {
    const request = new Request('http://x', { headers: { 'x-forwarded-for': '6.6.6.6, 203.0.113.9' } });
    expect(clientOf(request, '10.0.0.1', 0)).toBe('10.0.0.1');
    expect(clientOf(request, '10.0.0.1', 1)).toBe('203.0.113.9');
  });
  it('counts an IPv6 network as one client', () => {
    const of = (address: string) => clientOf(new Request('http://x'), address, 0);
    expect(of('2001:db8:1:2:3:4:5:6')).toBe(of('2001:db8:1:2:ffff::1'));
    expect(of('2001:db8::1')).toBe('2001:db8:0:0');
    expect(of('::ffff:10.0.0.1')).toBe('::ffff:10.0.0.1');
  });
});

describe('amounts', () => {
  it('writes money without rounding', () => {
    expect(euro('1234.5')).toEqual({ de: '1.234,50 €', en: '€1,234.50' });
    expect(euro('0')).toEqual({ de: '0,00 €', en: '€0.00' });
  });
  it('writes quantities without needless zeros', () => {
    expect(amountOf('148.000', 'g').de).toBe('148 g');
    expect(amountOf('0.5', 'h')).toEqual({ de: '0,5 h', en: '0.5 h' });
  });
  it('leaves jobs without a date out of the history', () => {
    const job = {
      id: '1',
      displayId: 'J',
      title: 'T',
      machineName: 'M',
      process: 'P',
      startedAt: null,
      endedAt: null,
      status: 'planned',
      price: null,
    } as const;
    expect(history([job], [])).toEqual([]);
  });
});

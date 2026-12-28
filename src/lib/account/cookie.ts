import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import type { AstroCookies, AstroCookieSetOptions } from 'astro';
import { config } from '../config';

const secure = config.websiteUrl.startsWith('https:');
const prefix = secure ? '__Host-' : '';
/** Holds the session of Core, encrypted, so the browser never sees the token itself. */
export const COOKIE = `${prefix}konto`;
const RETURN = `${prefix}weiter`;
/** What Core gave this browser when it asked for a link, encrypted too. Signs it in once the link was confirmed. */
const REQUEST = `${prefix}anfrage`;
const options: AstroCookieSetOptions = { httpOnly: true, sameSite: 'lax', secure, path: '/' };

const secretFor = (websiteKey: string) =>
  Buffer.from(hkdfSync('sha256', websiteKey, 'makerspace-web', 'session cookie v1', 32));

/** Encrypts with a key made from the website key: a new website key ends every session, as in Core. */
export function seal(token: string, websiteKey: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secretFor(websiteKey), iv);
  const data = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url');
}

/** Null if the value was changed or made with another website key. */
export function unseal(value: string, websiteKey: string): string | null {
  const bytes = Buffer.from(value, 'base64url');
  if (bytes.length < 29) return null;
  try {
    const decipher = createDecipheriv('aes-256-gcm', secretFor(websiteKey), bytes.subarray(0, 12), {
      authTagLength: 16,
    });
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

function read(cookies: AstroCookies, name: string): string | null {
  const value = cookies.get(name)?.value;
  return value && config.websiteKey ? unseal(value, config.websiteKey) : null;
}
export const readSession = (cookies: AstroCookies) => read(cookies, COOKIE);
export function writeSession(cookies: AstroCookies, token: string, expiresAt: string) {
  cookies.set(COOKIE, seal(token, config.websiteKey), { ...options, expires: new Date(expiresAt) });
  cookies.delete(REQUEST, options);
}
export const readRequest = (cookies: AstroCookies) => read(cookies, REQUEST);
export const writeRequest = (cookies: AstroCookies, token: string, expiresAt: string) =>
  cookies.set(REQUEST, seal(token, config.websiteKey), { ...options, expires: new Date(expiresAt) });
export const dropSession = (cookies: AstroCookies) => cookies.delete(COOKIE, options);

/** Remembers the account page someone wanted to see until they have signed in. */
export const rememberReturn = (cookies: AstroCookies, path: string) =>
  cookies.set(RETURN, path, { ...options, maxAge: 30 * 60 });
export function takeReturn(cookies: AstroCookies): string {
  const path = cookies.get(RETURN)?.value ?? '';
  if (path) cookies.delete(RETURN, options);
  return isAccountPath(path) ? path : '/konto';
}
export const isAccountPath = (path: string) => /^\/konto(\/[a-z0-9-]+)*$/.test(path);

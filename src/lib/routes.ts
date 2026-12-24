import type { Lang } from './text';

// Pages live under German paths. English pages have the same structure below /en with English words.
const WORDS: Record<string, string> = {
  kalender: 'calendar',
  geraete: 'equipment',
  material: 'materials',
  aktuelles: 'news',
  mitmachen: 'join',
  anmelden: 'sign-in',
  konto: 'account',
};
// Only below /konto, so that a post or device may have any of these names.
const ACCOUNT_WORDS: Record<string, string> = {
  kosten: 'costs',
  benachrichtigungen: 'notifications',
  drucke: 'prints',
};

const flip = (words: Record<string, string>) => Object.fromEntries(Object.entries(words).map(([de, en]) => [en, de]));
const WORDS_BACK = flip(WORDS);
const ACCOUNT_BACK = flip(ACCOUNT_WORDS);

function translate(path: string, words: Record<string, string>, account: Record<string, string>, accountWord: string) {
  const segments = path.split('/').slice(1);
  if (segments[0] === accountWord && segments[1]) segments[1] = account[segments[1]] ?? segments[1];
  if (segments[0]) segments[0] = words[segments[0]] ?? segments[0];
  return '/' + segments.join('/');
}

/** The address of a page in a language. Takes the German path, with query and hash. */
export function href(lang: Lang, path: string): string {
  if (lang === 'de' || !path.startsWith('/')) return path;
  const [, pathname, rest] = path.match(/^([^?#]*)(.*)$/)!;
  const translated = translate(pathname!, WORDS, ACCOUNT_WORDS, 'konto');
  return (translated === '/' ? '/en' : `/en${translated}`) + rest;
}

/** Splits a requested path into language and German path; null for a German word below /en. */
export function parsePath(pathname: string): { lang: Lang; path: string } | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean !== '/en' && !clean.startsWith('/en/')) return { lang: 'de', path: clean };
  const rest = clean.slice(3) || '/';
  if (WORDS[rest.split('/')[1]!] && !WORDS_BACK[rest.split('/')[1]!]) return null;
  return { lang: 'en', path: translate(rest, WORDS_BACK, ACCOUNT_BACK, 'account') };
}

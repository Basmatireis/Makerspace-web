// What stands on the picture that messengers show for a shared link, for every page of this website.
import { createHash } from 'node:crypto';
import { eventColors, textOn } from '../color';
import { now } from '../config';
import { loadEvent, loadPost, orNull } from '../core/public';
import { fullDate } from '../dates';
import { deviceOf } from '../devices';
import { modelOf, viewEvent } from '../events';
import { patternOf } from '../pattern';
import { modelFor } from '../site';
import { pick, type Lang, type Text } from '../text';

export interface Card {
  title: string;
  /** Lines above the title, such as the date */
  above: string[];
  ground: string;
  text: string;
  art:
    | { kind: 'drawing'; model: string }
    | { kind: 'pattern'; name: string; color: string }
    /** An image in Core, by its path in the API, and the drawing in case it cannot be read */
    | { kind: 'image'; path: string; model: string };
}
/** Raise it when the look of the pictures changes, so that messengers load them again. */
const LOOK = 1;

const INK = '#171131';
const WHITE = '#ffffff';
const PAGES: Record<string, { title: Text; ground: string; text: string; model: string; pattern?: string }> = {
  '/': {
    title: { de: 'Einfach mal machen.', en: 'Just start making.' },
    ground: '#ffbf00',
    text: INK,
    model: 'drucker',
  },
  '/kalender': { title: { de: 'Open Days', en: 'Open Days' }, ground: '#b9b6de', text: INK, model: 'schicht' },
  '/events': { title: { de: 'Events', en: 'Events' }, ground: '#e87724', text: INK, model: 'sitzung' },
  '/geraete': { title: { de: 'Alle Geräte', en: 'All equipment' }, ground: '#534ea6', text: WHITE, model: 'muse' },
  '/material': {
    title: { de: 'Material', en: 'Materials' },
    ground: '#ffd76a',
    text: INK,
    model: 'pr1055x',
    pattern: 'materials',
  },
  '/aktuelles': { title: { de: 'Aktuelles', en: 'News' }, ground: '#d3d1f2', text: INK, model: 'uv' },
  '/mitmachen': {
    title: { de: 'Werd Teil vom Team', en: 'Join the team' },
    ground: '#534ea6',
    text: WHITE,
    model: 'einschulung',
  },
};

/** The card of a page by its German path. Null if it has none of its own, like the pages of the account. */
export async function cardFor(path: string, lang: Lang): Promise<Card | null> {
  const [, area, name] = path.split('/');
  if (area === 'events' && name) {
    const event = await orNull(loadEvent(name));
    if (event) {
      const { title, when } = viewEvent(event, now());
      const { area: ground, text } = eventColors(event.color);
      const model = modelOf(event.title, name, event.drawing);
      const cancelled = event.status === 'cancelled' && pick({ de: 'Abgesagt', en: 'Cancelled' }, lang);
      return {
        title: pick(title, lang),
        above: [cancelled || '', ...(when ? [pick(when.date, lang), pick(when.time, lang)] : [])].filter(Boolean),
        ground,
        text,
        art: event.hasBanner
          ? { kind: 'image', path: `/public/events/${name}/banner`, model }
          : { kind: 'drawing', model },
      };
    }
  }
  if (area === 'aktuelles' && name) {
    const post = await orNull(loadPost(name));
    if (post) {
      const image = (post.coverImage ?? post.bannerImage)?.url.match(
        /\/public\/website\/images\/[0-9a-f-]+\/[0-9a-f]+$/,
      );
      const ground = /^#[0-9a-f]{6}$/i.test(post.color) ? post.color : '#b9b6de';
      const pattern = { kind: 'pattern', name: patternOf(post), color: ground } as const;
      return {
        title: pick(post.title, lang),
        above: [pick(fullDate(post.publishedAt), lang)],
        ground,
        text: textOn(ground) === WHITE ? WHITE : INK,
        art: image ? { kind: 'image', path: image[0], model: 'werkbank' } : pattern,
      };
    }
  }
  if (area === 'geraete' && name) {
    const device = deviceOf(name);
    if (device)
      return {
        title: device.name,
        above: [pick(device.kind, lang)],
        ground: PAGES['/geraete']!.ground,
        text: WHITE,
        art: { kind: 'drawing', model: modelFor(device.slug) },
      };
  }
  const page = Object.hasOwn(PAGES, path) && PAGES[path];
  if (!page) return null;
  const { title, ground, text, model, pattern } = page;
  return {
    title: pick(title, lang),
    above: [],
    ground,
    text,
    art: pattern ? { kind: 'pattern', name: pattern, color: ground } : { kind: 'drawing', model },
  };
}

export const cardVersion = (card: Card) =>
  createHash('sha256')
    .update(JSON.stringify([LOOK, card]))
    .digest('hex')
    .slice(0, 12);

/** Address of the picture. It changes with what is on it, because messengers keep pictures for a long time. */
export async function cardPath(path: string, lang: Lang): Promise<string> {
  const own = await cardFor(path, lang);
  const card = own ?? (await cardFor('/', lang))!;
  return `/vorschau/${lang}${own && path !== '/' ? path : '/start'}.jpg?v=${cardVersion(card)}`;
}

import { config, now } from '../config';
import { addDays, dayOf } from '../dates';
import { Cache } from './cache';
import { onlyShown } from '../opening';
import type { Calendar, Device, EventSummary, Machine, MaterialGroup, News, OpenDay, Post, PublicEvent } from './types';

const CONTENT_MS = 60_000;
const LIVE_MS = 30_000;
const cache = new Cache();

export class CoreError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`Core answered ${status} for ${path}`);
  }
}
const isGone = (error: unknown) => error instanceof CoreError && error.status === 404;

function get<T>(path: string, maxAgeMs = CONTENT_MS): Promise<T> {
  const load = async () => {
    const response = await fetch(`${config.coreUrl}/api/v1${path}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new CoreError(response.status, path);
    return (await response.json()) as T;
  };
  return cache.get(path, maxAgeMs, load, isGone);
}

/** Parts of a page may be missing while Core is away; the page then leaves them out. */
export async function orNull<T>(loading: Promise<T>): Promise<T | null> {
  try {
    return await loading;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return null;
  }
}

export const PAGE_SIZE = 12;
export const loadNews = (page = 1) =>
  get<News>(`/public/website/news?limit=${PAGE_SIZE}&offset=${(page - 1) * PAGE_SIZE}`);
export const loadMaterial = async () => (await get<{ groups: MaterialGroup[] }>('/public/website/material')).groups;
export const loadDevices = async () => (await get<{ items: Device[] }>('/public/website/devices')).items;
export const loadMachines = async () => (await get<{ items: Machine[] }>('/public/website/machines', LIVE_MS)).items;
export async function loadOpenDays(): Promise<OpenDay[]> {
  const [{ items }, calendar] = await Promise.all([
    get<{ items: OpenDay[] }>('/public/open-days'),
    orNull(loadCalendar()),
  ]);
  return onlyShown(items, calendar?.competencies)
    .filter((day) => day.status === 'scheduled')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
export const loadCalendar = () => {
  const today = dayOf(now());
  return get<Calendar>(`/public/website/calendar?from=${addDays(today, -60)}&to=${addDays(today, 330)}`);
};

/** Null if there is no such post. */
export async function loadPost(slug: string): Promise<Post | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 100) return null;
  try {
    return await get<Post>(`/public/website/posts/${slug}`);
  } catch (error) {
    if (isGone(error)) return null;
    throw error;
  }
}

export const EVENTS_PAGE = 50;
const eventsPath = (scope: 'upcoming' | 'past') => `/public/website/events?scope=${scope}&limit=${EVENTS_PAGE}`;
/** Coming events with the next one first, or past ones with the latest first. */
export const loadEvents = async (scope: 'upcoming' | 'past') =>
  (await get<{ items: EventSummary[] }>(eventsPath(scope), LIVE_MS)).items;

export const isEventId = (id: string | undefined): id is string => /^[A-Za-z0-9_-]{43}$/.test(id ?? '');
/** Null if there is no such event. */
export async function loadEvent(id: string): Promise<PublicEvent | null> {
  if (!isEventId(id)) return null;
  try {
    return await get<PublicEvent>(`/public/events/${id}`, LIVE_MS);
  } catch (error) {
    if (isGone(error)) return null;
    throw error;
  }
}
/** After a sign-up or a cancellation the free places are different. Cancelling does not tell for which event. */
export function forgetEvents() {
  cache.drop('/public/events/');
  cache.drop(eventsPath('upcoming'));
}

/** The address of an image on this website: visitors' browsers never talk to Core themselves. */
export function imagePath(url: string): string | null {
  const match = url.match(/\/public\/website\/images\/([0-9a-f-]{36})\/([0-9a-f]{64})$/);
  return match ? `/bilder/${match[1]}/${match[2]}` : null;
}

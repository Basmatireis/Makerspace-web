// The part of the public API of Makerspace Core that this website reads (docs/website.md and api/openapi.yaml there).
import type { Text } from '../text';

export interface CoreImage {
  url: string;
  width: number;
  height: number;
  alt: Text | null;
  credit: string | null;
  creditUrl: string | null;
  license: string | null;
  licenseUrl: string | null;
}
export interface Notice {
  title: Text;
  description: Text;
  linkLabel: Text | null;
  linkUrl: string | null;
  color: string;
  bannerImage: CoreImage | null;
  startsAt: string;
  endsAt: string;
}
export interface PostSummary {
  slug: string;
  title: Text;
  summary: Text;
  color: string;
  coverImage: CoreImage | null;
  publishedAt: string;
}
export interface News {
  notice: Notice | null;
  posts: PostSummary[];
  total: number;
}
export interface Post extends PostSummary {
  body: Text;
  linkLabel: Text | null;
  linkUrl: string | null;
  bannerImage: CoreImage | null;
  updatedAt: string;
}
export type MaterialShape = 'spool' | 'thread' | 'sheet' | 'roll' | 'part';
export interface MaterialItem {
  name: Text;
  type: string;
  variant: string | null;
  colorHex: string | null;
  available: boolean;
}
export interface MaterialGroup {
  slug: string;
  name: Text;
  description: Text | null;
  shape: MaterialShape;
  items: MaterialItem[];
}
export interface Device {
  slug: string;
  name: string;
  category: Text;
  kind: Text;
  summary: Text;
  specs: { label: Text; value: Text }[];
  ideas: Text[];
  steps: Text[];
  image: CoreImage | null;
  sceneImage: CoreImage | null;
  materialGroup: string | null;
}
export type MachineState = 'idle' | 'preparing' | 'printing' | 'paused' | 'finished' | 'failed' | 'unknown';
export type MachineStatus = 'available' | 'in_use' | 'maintenance' | 'out_of_order';
export interface Machine {
  name: string;
  device: string;
  /** Whether visitors can use it. Older versions of Core do not send it. */
  status?: MachineStatus;
  /** Day it should work again, with maintenance and out_of_order */
  availableFrom?: string | null;
  /** What a connected printer reports; unknown for every other machine */
  state: MachineState;
  progressPercent: number | null;
  remainingMinutes: number | null;
}
export interface OpenDay {
  id: string;
  startsAt: string;
  endsAt: string;
  timeslots: { startsAt: string; endsAt: string }[];
  status: 'scheduled' | 'cancelled';
  competencies: { id: string; label: string }[];
}
export interface Calendar {
  breaks: { name: string; startsOn: string; endsOn: string }[];
  holidays: { date: string; name: string }[];
  events: { title: string; startsAt: string; endsAt: string; location: string }[];
  /** Every competency this website may show, planned or not. Older versions of Core do not send it. */
  competencies?: OpenDay['competencies'];
}

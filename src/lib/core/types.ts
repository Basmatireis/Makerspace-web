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
  /** Null: until somebody stops it */
  endsAt: string | null;
}
export interface PostSummary {
  slug: string;
  title: Text;
  summary: Text;
  color: string;
  coverImage: CoreImage | null;
  /** The pattern chosen in Core for a post without a picture. Missing in an older Core; without one the title decides. */
  pattern?: string | null;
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
  /** The names in the inventory. Core with translations also sends the names for the website. */
  type: string;
  variant: string | null;
  typeName?: Text;
  variantName?: Text | null;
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
  /** Whether staff chose it for the start page. Older versions of Core do not send it; then all are shown. */
  onStartPage?: boolean;
  /** It can be used, but not everything works */
  limited?: boolean;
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
  events: CalendarEvent[];
  /** Every competency this website may show, planned or not. Older versions of Core do not send it. */
  competencies?: OpenDay['competencies'];
}
/** A public event, or one entry of its programme. The optional parts are missing in older versions of Core. */
export interface CalendarEvent {
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  publicId?: string;
  titleEn?: string | null;
  locationEn?: string | null;
  color?: string;
}

export type EventStatus = 'draft' | 'confirmed' | 'completed' | 'cancelled';
export interface EventSummary {
  publicId: string;
  title: Text;
  description: Text | null;
  location: Text | null;
  color: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  /** Has an image for the overview. Missing in an older Core, like the drawing. */
  hasBanner?: boolean;
  /** The drawing chosen in Core; without one the title decides */
  drawing?: string | null;
  registration: { state: 'open' | 'full' | 'members_only' | 'closed'; freePlaces: number | null } | null;
}
export type PublicSignup = 'none' | 'verified' | 'anonymous';
export interface EventSession {
  id: string;
  name: string;
  nameEn: string | null;
  location: string | null;
  locationEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  startsAt: string;
  endsAt: string;
}
export interface EventRequirement {
  id: string;
  name: string;
  description: string | null;
  requiredCount: number;
  filledCount: number;
  remainingCount: number;
  availability: 'available' | 'full' | 'not_open' | 'closed' | 'authenticated_only';
  publicSignup: PublicSignup;
}
export interface EventShift {
  id: string;
  sessionId: string | null;
  name: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  requirements: EventRequirement[];
}
/** Places for visitors: of the whole event, or of one entry of the programme or one shift. */
export interface EventAttendance {
  id: string;
  sessionId: string | null;
  shiftId: string | null;
  capacity: number | null;
  freePlaces: number | null;
  publicSignup: PublicSignup;
  open: boolean;
}
export interface PublicEvent {
  title: string;
  titleEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  location: string | null;
  locationEn: string | null;
  color: string;
  status: EventStatus;
  publicSignupEnabled: boolean;
  hasBanner: boolean;
  /** Colour of the text on the banner, which then fills the head of the page; without one it stands beside the text */
  bannerTextColor?: string | null;
  /** Colour of a box behind that text */
  bannerBackgroundColor?: string | null;
  /** The drawing chosen in Core; without one the title decides */
  drawing?: string | null;
  sessions: EventSession[];
  shifts: EventShift[];
  files: { id: string; description: string | null; originalFilename: string; contentType: string; sizeBytes: number }[];
  attendance: EventAttendance[];
}

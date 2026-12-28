// The part of the visitor API of Makerspace Core that this website reads (docs/website.md there, "Visitor accounts").
import type { Text } from '../text';

/** Decimal number with a dot, in euros */
export type Money = string;

export interface Profile {
  firstName: string;
  lastName: string;
  email: string | null;
  memberSince: string;
  jobs: number;
  machineSeconds: number;
  openAmount: Money;
}
export interface SignInRequest {
  requestToken: string;
  expiresAt: string;
}
export interface SignInLink {
  device: string | null;
  requestedAt: string;
  /** This browser asked for the link itself. */
  sameBrowser: boolean;
}
export interface WebsiteSession {
  token: string;
  expiresAt: string;
}
export type JobStatus = 'planned' | 'running' | 'ended' | 'successful' | 'partial_failure' | 'failed' | 'cancelled';
export interface Job {
  id: string;
  displayId: string;
  title: string;
  machineName: string;
  process: string;
  startedAt: string | null;
  endedAt: string | null;
  status: JobStatus;
  price: Money | null;
}
export interface JobList {
  items: Job[];
  total: number;
}
export interface OrderItem {
  description: string;
  quantity: string;
  unit: string;
  amount: Money;
  jobId: string | null;
}
export interface Order {
  reference: string;
  createdAt: string;
  state: 'open' | 'invoiced' | 'paid' | 'reversed';
  total: Money;
  openAmount: Money;
  items: OrderItem[];
}
export interface Print {
  runId: string;
  displayId: string;
  title: string;
  machineName: string;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
  outcome: 'successful' | 'partial_failure' | 'failed' | 'cancelled' | null;
  timelapse: { sizeBytes: number; mimeType: string; expiresAt: string | null } | null;
  timelapseStatus: { state: 'available' | 'pending' | 'not_found' | 'failed' | 'skipped' | 'expired' } | null;
  artifact: { originalFileName: string; sizeBytes: number } | null;
  previews: { id: string; role: 'plate' | 'model' | 'other'; plateNumber: number | null; primary: boolean }[];
}
export interface JobDetail {
  job: Job;
  expectedEndAt: string | null;
  durationSeconds: number;
  materials: { name: string; quantity: string; unit: string }[];
  prints: Print[];
  order: Order | null;
}
export interface Costs {
  openAmount: Money;
  openJobs: Job[];
  openOrders: Order[];
  finishedOrders: Order[];
}
/** What a visitor signed up for with their account, as a guest or as a helper. */
export interface EventSignup {
  id: string;
  event: { publicId: string | null; title: Text };
  eventAttendanceId: string | null;
  requirementId: string | null;
  /** Programme item or shift; null for the whole event */
  name: Text | null;
  position: string | null;
  /** Null while nothing of the event is public */
  startsAt: string | null;
  endsAt: string | null;
  /** The event, programme item or shift does not take place */
  cancelled: boolean;
  canCancel: boolean;
}
export interface NotificationSettings {
  consents: {
    categoryId: string;
    name: string;
    description: string;
    /** German texts, empty without a translation and missing in older versions of Core. */
    nameDe?: string;
    descriptionDe?: string;
    basis: string;
    granted: boolean | null;
  }[];
  rules: {
    ruleId: string;
    name: string;
    description: string;
    categoryId: string;
    categoryName: string;
    mandatory: boolean;
    effectiveChannels: string[];
    blockedByConsent: boolean;
  }[];
}

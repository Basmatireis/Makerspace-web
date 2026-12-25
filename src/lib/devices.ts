// The devices of the makerspace: texts and order are in src/data/devices.json, the 3D models in src/scripts/machines.
import list from '../data/devices.json';
import type { Text } from './text';

export interface Device {
  slug: string;
  name: string;
  category: Text;
  kind: Text;
  summary: Text;
  specs: { label: Text; value: Text }[];
  ideas: Text[];
  steps: Text[];
  /** Slug of a group in src/data/material-groups.json */
  materialGroup?: string;
  /** Its machines stand under "Was läuft gerade" on the start page */
  home?: boolean;
}
export const devices: Device[] = list;

export const deviceOf = (slug: string | undefined) => devices.find((device) => device.slug === slug);

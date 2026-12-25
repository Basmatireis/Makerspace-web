// Tells Core which devices and material groups this website has. Staff choose from them in the app.
import { config } from '../config';
import { devices } from '../devices';
import { materialGroups } from '../material';
import type { Text } from '../text';
import { PLACES } from '../../scripts/machines/places.js';
import { call } from './call';

const name = (text: Text) => ({ de: text.de, en: text.en ?? null });
export const places = () => ({
  // Devices have one name. Where it is a German word, the label in the room has an English one too.
  devices: devices.map((device) => {
    const [label, english] = PLACES[device.slug]?.name ?? [];
    return { slug: device.slug, name: { de: device.name, en: (label === device.name && english) || null } };
  }),
  materialGroups: materialGroups.map((group) => ({ slug: group.slug, name: name(group.name) })),
});

const FIRST_MS = 15_000;
const LAST_MS = 15 * 60_000;
let started = false;

/** Tries until it worked once: Core may start later than this website, or be too old at first. */
export function tellPlaces() {
  if (started || !config.websiteKey) return;
  started = true;
  let wait = FIRST_MS;
  const attempt = async () => {
    try {
      const response = await call('/website/places', { method: 'PUT', body: JSON.stringify(places()) });
      if (response.ok) return;
      console.error(`Core answered ${response.status} for /website/places`);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
    }
    setTimeout(attempt, wait).unref();
    wait = Math.min(wait * 2, LAST_MS);
  };
  void attempt();
}

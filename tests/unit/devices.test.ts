import { describe, expect, it } from 'vitest';
import { places } from '../../src/lib/core/places';
import { devices } from '../../src/lib/devices';
import { materialGroups } from '../../src/lib/material';
import { PLACES, ZONES } from '../../src/scripts/machines/places.js';
import { Raum } from '../../src/scripts/machines/room-model.js';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('the content of this website', () => {
  it('has unique slugs that Core accepts', () => {
    const told = places();
    for (const list of [told.devices, told.materialGroups]) {
      const slugs = list.map((place) => place.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const slug of slugs) expect(slug).toMatch(SLUG);
    }
  });
  it('links every device to a group that exists and to its place in the room', () => {
    const groups = materialGroups.map((group) => group.slug);
    for (const device of devices) {
      if (device.materialGroup) expect(groups).toContain(device.materialGroup);
      expect(PLACES[device.slug], device.slug).toBeDefined();
    }
    const slugs = devices.map((device) => device.slug);
    for (const slug of [...Object.keys(PLACES), ...ZONES.flatMap((zone) => zone.devices)])
      expect(slugs).toContain(slug);
  });
  it('has something to draw in the room for every device', () => {
    const models = Raum.GERAETE.map(([model]) => model);
    for (const [slug, { model, parts = [] }] of Object.entries(PLACES)) {
      expect(model || parts.length, slug).toBeTruthy();
      if (model) expect(models).toContain(model);
      for (const { draw } of parts) expect(Raum[draw as keyof typeof Raum], draw).toBeTypeOf('function');
    }
  });
});

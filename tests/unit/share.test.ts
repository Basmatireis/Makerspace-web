import jpeg from 'jpeg-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Card } from '../../src/lib/share/cards';
import { cardFor, cardPath } from '../../src/lib/share/cards';
import { lineDrawing } from '../../src/lib/share/line-drawing';
import { drawCard, fitTitle, HEIGHT, WIDTH } from '../../src/lib/share/picture';

const measure = (text: string) => text.length * 0.42;

describe('the title of a shared link', () => {
  it('is large when it is short', () => {
    expect(fitTitle('Events', 600, 400, measure)).toMatchObject({ size: 190, lines: ['EVENTS'] });
  });
  it('may break after a hyphen, but not inside a short part like 3D', () => {
    expect(fitTitle('Repair-Café', 600, 400, measure).lines).toEqual(['REPAIR-', 'CAFÉ']);
    expect(fitTitle('UV-Drucker', 600, 400, measure).lines).toEqual(['UV-DRUCKER']);
  });
  it('stays inside its place however long it is', () => {
    const { size, lines } = fitTitle('Donaudampfschifffahrtsgesellschaft '.repeat(9), 600, 300, measure);
    expect(lines.at(-1)).toMatch(/…$/);
    expect(size * lines.length).toBeLessThan(330);
    expect(size * measure(lines[0]!)).toBeLessThanOrEqual(600);
  });
});

describe('the picture of a shared link', () => {
  it('belongs to the page, or is the one of the start page', async () => {
    expect(await cardPath('/geraete/muse-a3', 'de')).toMatch(/^\/vorschau\/de\/geraete\/muse-a3\.jpg\?v=[0-9a-f]{12}$/);
    expect(await cardPath('/konto/kosten', 'en')).toMatch(/^\/vorschau\/en\/start\.jpg\?v=/);
    expect(await cardPath('/', 'de')).not.toBe(await cardPath('/', 'en'));
  });
  it('is small enough for WhatsApp', async () => {
    const picture = await drawCard((await cardFor('/', 'de'))!);
    expect(picture.subarray(0, 2).toString('hex')).toBe('ffd8');
    expect(picture.length).toBeLessThan(600_000);
    expect([WIDTH, HEIGHT]).toEqual([1200, 630]);
  });
  it('draws a machine in the given colours only', () => {
    const drawing = lineDrawing('x1c', 400, 400, '#ffffff', '#198038');
    expect(drawing.length).toBeGreaterThan(5000);
    expect(drawing).not.toMatch(/NaN|undefined/);
    expect(drawing).toContain('rgb(255,255,255)');
  });
});

describe('an event with its own image', () => {
  const RED =
    'UklGRk4AAABXRUJQVlA4IEIAAACQAwCdASooACgAPtForlGoJiQio4gBABoJZwDTFoAAHNR6pQQAAP7rNv/0Jse1Ff/9CT/4mz/ibPg5h/IaJVDgAAA=';
  const card: Card = {
    title: 'Fest',
    above: ['Do 7. Jänner'],
    ground: '#198038',
    text: '#ffffff',
    art: { kind: 'image', path: '/public/events/x/banner', model: 'x1c' },
  };
  /** Red, green and blue in the upper right corner */
  const corner = (picture: Buffer) => [...jpeg.decode(picture).data.subarray(1190 * 4, 1190 * 4 + 3)];
  afterEach(() => vi.unstubAllGlobals());

  it('shows it, also as WebP', async () => {
    const headers = { 'content-type': 'image/webp' };
    vi.stubGlobal('fetch', async () => new Response(Buffer.from(RED, 'base64'), { headers }));
    const [red, green] = corner(await drawCard(card));
    expect(red).toBeGreaterThan(230);
    expect(green).toBeLessThan(30);
  });
  it('shows the drawing when the image is gone, and nothing while Core is away', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }));
    expect(corner(await drawCard(card))[1]).toBeGreaterThan(110);
    vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }));
    await expect(drawCard(card)).rejects.toThrow('503');
  });
});

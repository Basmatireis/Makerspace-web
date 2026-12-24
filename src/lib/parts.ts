// Drawings for materials that are parts, found by words in their German name or type. Others get a plain box.
import { slugify } from './text';

const PARTS: [RegExp, string][] = [
  [/schrumpf/, 'M16 36h44a6 14 0 0 1 0 28H16a6 14 0 0 1 0-28ZM60 36a6 14 0 0 0 0 28M66 44h26M66 56h26'],
  [/shirt/, 'M36 16 14 28 6 48l15 6 4-7v40h50V47l4 7 15-6-8-20-22-12c-3 8-8 11-14 11s-11-3-14-11Z'],
  [/tasche|beutel/, 'M20 38h60l5 48H15ZM34 38V26c0-20 32-20 32 0v12'],
  [/tasse|becher/, 'M18 24h48v46c0 8-5 12-12 12H30c-7 0-12-4-12-12ZM66 34h8c14 0 14 26 0 26h-8M18 32h48'],
  [/kappe/, 'M14 60c0-46 60-46 60 0ZM14 60h60c10 0 18 4 18 10H50M44 25V60'],
  [/aufnaeher|patch/, 'M50 14c40 0 40 72 0 72S10 14 50 14ZM50 22c30 0 30 56 0 56S20 22 50 22ZM36 60l14-26 14 26Z'],
  [
    /^schlaeuche|^schlauch|fahrradschlauch/,
    'M50 10a40 40 0 1 0 .1 0ZM50 21a29 29 0 1 0 .1 0ZM47 21v14h6V21M48 35v6h4v-6',
  ],
  [/bremsbel/, 'M14 40h72v20c-20 8-52 8-72 0ZM26 40v14M40 40v17M54 40v17M68 40v15M44 40V24h12v16M46 24v-8h8v8'],
  [
    /bremsseil|bremszug/,
    'M50 20a30 30 0 1 0 .1 0ZM50 26a24 24 0 1 0 .1 0ZM50 32a18 18 0 1 0 .1 0ZM79 46l12-22M88 20h8v8h-8Z',
  ],
  [/schaltz|schaltseil/, 'M8 74c26 0 14-50 42-50s16 50 42 50M8 68v12M92 68v12M8 74h-4M92 74h4'],
  [/bowden|huelle/, 'M10 80C10 30 60 80 60 20M20 80c0-40 50 6 50-60M10 80h10M60 20h10M12 68l9 4M30 58l4 9M50 50l8 6'],
  [
    /^kette(?!noel)|^ketten$/,
    'M8 50a12 12 0 0 1 24-3h12a12 12 0 0 1 24 0h8a12 12 0 1 1 0 6h-8a12 12 0 0 1-24 0H32a12 12 0 0 1-24-3ZM20 46a4 4 0 1 0 .1 0ZM56 46a4 4 0 1 0 .1 0ZM85 46a4 4 0 1 0 .1 0Z',
  ],
  [/flick/, 'M14 32h72v44H14ZM14 44h72M42 32v-8h16v8M44 60h12M50 54v12'],
  [/kettenoel|schmier/, 'M34 42h32v44H34ZM40 42V30h20v12M46 30 49 10h2l3 20M34 56h32M34 72h32'],
  [
    /loetzinn/,
    'M24 22h52v8H24ZM24 70h52v8H24ZM30 30v40h40V30M30 38h40M30 46h40M30 54h40M30 62h40M70 62c14 0 20-6 20-18',
  ],
  [/widerst/, 'M4 50h20M76 50h20M24 38h52v24H24ZM34 38v24M44 38v24M54 38v24M66 38v24'],
  [/(^|-)leds?($|-)/, 'M34 56V34a16 16 0 0 1 32 0v22ZM28 56h44v8H28ZM42 64v28M58 64v20'],
  [/litze|kabel|draht/, 'M10 30c30 0 30 20 80 20M10 46c30 0 40 14 80 14M10 62c30 0 40 8 80 8M4 30h6M4 46h6M4 62h6'],
  [
    /lochraster|platine/,
    'M14 20h72v60H14ZM26 32h.1M38 32h.1M50 32h.1M62 32h.1M74 32h.1M26 44h.1M38 44h.1M50 44h.1M62 44h.1M74 44h.1M26 56h.1M38 56h.1M50 56h.1M62 56h.1M74 56h.1M26 68h.1M38 68h.1M50 68h.1M62 68h.1M74 68h.1',
  ],
];
const BOX = 'M50 14 86 32v36L50 86 14 68V32ZM14 32l36 18 36-18M50 50v36';

export function partDrawing(name: string, type = ''): string {
  const find = (text: string) => PARTS.find(([pattern]) => pattern.test(slugify(text)))?.[1];
  return find(name) ?? find(type) ?? BOX;
}

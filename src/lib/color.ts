/** Dark or white text for a background colour, whichever has more contrast. */
export function textOn(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return 'var(--tinte)';
  return contrast(hex, INK) >= contrast(hex, WHITE) ? 'var(--tinte)' : '#ffffff';
}

/** Style of an area in a colour from Core. The stylesheet dims it together with everything else. */
export const onColor = (hex: string) => (/^#[0-9a-f]{6}$/i.test(hex) ? `--farbe:${hex};color:${textOn(hex)}` : '');

type Rgb = number[];
const INK: Rgb = [0x17, 0x11, 0x31];
const WHITE: Rgb = [255, 255, 255];
const toRgb = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const toHex = (color: Rgb) => '#' + color.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('');
const mix = (color: Rgb, other: Rgb, share: number): Rgb =>
  color.map((value, i) => value + (other[i]! - value) * share);
function luminanceOf(color: Rgb): number {
  const [r, g, b] = color.map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: Rgb | string, b: Rgb | string): number {
  const [x, y] = [a, b].map((color) => luminanceOf(typeof color === 'string' ? toRgb(color) : color)) as [
    number,
    number,
  ];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The colour of an event in Core, changed a little where no text would be readable on it. */
export function eventColors(hex: string | undefined): { area: string; dimmed: string; text: string } {
  const color = toRgb(/^#[0-9a-f]{6}$/i.test(hex ?? '') ? hex! : '#e87724');
  const text = contrast(color, INK) >= contrast(color, WHITE) ? INK : WHITE;
  const away = text === INK ? WHITE : INK;
  const readable = (wanted: Rgb) => {
    let result = wanted;
    // Measured on the rounded colour, which is the one people see.
    while (contrast(toHex(result), text) < 4.6) result = mix(result, away, 0.04);
    return toHex(result);
  };
  return {
    area: readable(color),
    dimmed: readable(mix(color, text === INK ? [150, 142, 178] : INK, 0.12)),
    text: toHex(text),
  };
}
export function eventStyle(hex: string | undefined): string {
  const { area, dimmed, text } = eventColors(hex);
  return `--ef:${area};--eg:${dimmed};--et:${text}`;
}

/** Dark or white text for a background colour, whichever has more contrast (WCAG relative luminance). */
export function textOn(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return 'var(--tinte)';
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const ink = 0.0092; // luminance of #171131
  return (luminance + 0.05) / (ink + 0.05) >= 1.05 / (luminance + 0.05) ? 'var(--tinte)' : '#ffffff';
}

/** Style of an area in a colour from Core. The stylesheet dims it together with everything else. */
export const onColor = (hex: string) => (/^#[0-9a-f]{6}$/i.test(hex) ? `--farbe:${hex};color:${textOn(hex)}` : '');

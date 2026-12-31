// The drawn machines as SVG, for pictures that are made on the server. drawings.js draws on a canvas; this one writes
// down what it is told to draw. Where a drawing erases what lies behind a surface, the ground is painted instead.
import { Maschinen } from '../../scripts/machines/drawings.js';

type Matrix = [number, number, number, number, number, number];
const round = (value: number) => +value.toFixed(1);

class Recorder {
  parts: string[] = [];
  fillStyle = '#000';
  strokeStyle = '#000';
  lineWidth = 1;
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  lineJoin = '';
  lineCap = '';
  font = '';
  textAlign = '';
  private path = '';
  private matrix: Matrix = [1, 0, 0, 1, 0, 0];
  private clips = 0;
  private open = 0;
  private stack: { matrix: Matrix; open: number }[] = [];

  constructor(
    private ground: string,
    private name: string,
  ) {}

  private at(x: number, y: number) {
    const [a, b, c, d, e, f] = this.matrix;
    return `${round(a * x + c * y + e)} ${round(b * x + d * y + f)}`;
  }
  private color = (wanted: string) => (this.globalCompositeOperation === 'destination-out' ? this.ground : wanted);
  private alpha = () => (this.globalAlpha < 1 ? ` opacity="${+this.globalAlpha.toFixed(2)}"` : '');

  // The picture has its own size, so the scale for the screen is left out.
  setTransform() {}
  transform(a: number, b: number, c: number, d: number, e: number, f: number) {
    const [A, B, C, D, E, F] = this.matrix;
    this.matrix = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F];
  }
  save() {
    this.stack.push({ matrix: this.matrix, open: this.open });
  }
  restore() {
    const before = this.stack.pop();
    if (!before) return;
    for (; this.open > before.open; this.open--) this.parts.push('</g>');
    this.matrix = before.matrix;
  }
  clip(rule?: string) {
    const id = `${this.name}-${this.clips++}`;
    this.parts.push(
      `<clipPath id="${id}"><path d="${this.path}"${rule ? ` clip-rule="${rule}"` : ''}/></clipPath>` +
        `<g clip-path="url(#${id})">`,
    );
    this.open++;
  }
  beginPath() {
    this.path = '';
  }
  moveTo(x: number, y: number) {
    this.path += `M${this.at(x, y)}`;
  }
  lineTo(x: number, y: number) {
    this.path += `${this.path ? 'L' : 'M'}${this.at(x, y)}`;
  }
  closePath() {
    this.path += 'Z';
  }
  /** Only whole circles are drawn. */
  arc(x: number, y: number, r: number) {
    const half = `A${round(r)} ${round(r)} 0 1 1 `;
    this.path += `M${this.at(x - r, y)}${half}${this.at(x + r, y)}${half}${this.at(x - r, y)}Z`;
  }
  fill() {
    this.parts.push(`<path d="${this.path}" fill="${this.color(this.fillStyle)}"${this.alpha()}/>`);
  }
  stroke() {
    const width = +this.lineWidth.toFixed(2);
    this.parts.push(
      `<path d="${this.path}" fill="none" stroke="${this.color(this.strokeStyle)}" stroke-width="${width}"${this.alpha()}/>`,
    );
  }
  fillText(text: string) {
    const size = parseFloat(this.font.split(' ')[1] ?? '') || 10;
    this.parts.push(
      `<text transform="matrix(${this.matrix.map((value) => value.toFixed(3)).join(' ')})" text-anchor="middle" ` +
        `font-family="Sofia Sans Extra Condensed" font-weight="900" font-size="${size}" fill="${this.color(this.fillStyle)}">${text}</text>`,
    );
  }
}

/** The lines of a machine in one colour on a plain ground, inside a box of this size. Empty if there is no such model. */
export function lineDrawing(model: string, width: number, height: number, line: string, ground: string): string {
  const recorder = new Recorder(ground, model);
  // drawings.js looks the colours of the theme up in the page when it gets one of them as hex.
  const farbe = `rgb(${[1, 3, 5].map((at) => parseInt(line.slice(at, at + 2), 16)).join(',')})`;
  Maschinen.probe({
    clientWidth: width,
    clientHeight: height,
    dataset: { m: model, farbe },
    hasAttribute: () => true,
    getContext: () => recorder,
  });
  return `<g stroke-linejoin="round" stroke-linecap="round">${recorder.parts.join('')}</g>`;
}

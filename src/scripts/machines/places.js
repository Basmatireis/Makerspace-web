// Where each device stands in the 3D room, by its slug in src/data/devices.json. Devices that are not listed appear only in the list.
// name: label, model: its key in Raum.GERAETE
// parts: what else belongs to it, each drawn by a function of room-model.js, with its box [x0,y0,z0,x1,y1,z1]. The label
// points to the first. A part at a wall (centre or left as in room.js) fades with it while another device is chosen, and
// one that is built into a cupboard there fades whenever the cupboard does.
// point: what the label points to (default: top centre)
// view: centre x, y, z, turn, tilt, visible width in cm
/** @typedef {{ draw: string, box: number[], wall?: 'centre' | 'left', builtIn?: boolean }} Part */
/** @type {Record<string, { name: string[], model?: string, parts?: Part[], point?: number[], view: number[] }>} */
export const PLACES = {
  'bambu-lab-h2d': { name: ['Bambu Lab H2D'], model: 'h2d', view: [156, 812, 88, -0.04, 0.24, 170] },
  'bambu-lab-x1-carbon': { name: ['X1 Carbon'], model: 'x1c', view: [50, 812, 78, 0.3, 0.3, 170] },
  'prusa-core-one': { name: ['Prusa Core One'], model: 'core', view: [38, 812, 150, 0.32, 0.34, 180] },
  'einscan-sp-v2': {
    name: ['3D-Scanner', '3D scanner'],
    model: 'einscan',
    point: [77.5, 781, 161],
    view: [75, 812, 145, 0.01, 0.42, 115],
  },
  'muse-a3': { name: ['Lasercutter', 'Laser cutter'], model: 'muse', view: [50, 182, 92, 1.2, 0.5, 230] },
  vinylcutter: { name: ['Vinylcutter', 'Vinyl cutter'], model: 'folie', view: [226, 464, 84, 2.5, 0.5, 190] },
  minimill: { name: ['CNC-Fräse', 'CNC mill'], model: 'minimill', view: [57, 410, 115, 1.45, 0.36, 215] },
  drehbank: { name: ['Drehbank', 'Lathe'], model: 'drehbank', view: [398, 32, 95, 0.25, 0.4, 230] },
  'eufymake-e1': { name: ['UV-Drucker', 'UV printer'], model: 'uv', view: [226, 529, 92, 1.15, 0.45, 190] },
  'epson-sc-f100': {
    name: ['Sublimationsdrucker', 'Sublimation printer'],
    model: 'subli',
    view: [140, 790, 158, 2.7, 0.45, 170],
  },
  'brother-pr1055x': {
    name: ['Stickmaschine', 'Embroidery machine'],
    model: 'sticken',
    view: [118, 526, 108, 0.55, 0.42, 200],
  },
  siebdruck: {
    name: ['Siebdruck', 'Screen printing'],
    parts: [{ draw: 'siebdruck', box: [0, 555, 212, 50, 705, 274], wall: 'centre' }],
    view: [28, 628, 232, 2.05, 0.42, 210],
  },
  elektronik: {
    name: ['Elektronik', 'Electronics'],
    parts: [{ draw: 'elektronik', box: [396, 540, 60, 476, 712, 165] }],
    model: 'oszi',
    view: [430, 622, 118, -1.85, 0.4, 265],
  },
  fahrrad: {
    name: ['Fahrrad', 'Bikes'],
    parts: [
      { draw: 'fahrrad', box: [452, 24, 104, 476, 74, 216], wall: 'left' },
      { draw: 'fahrradwagen', box: [424, 457, 0, 466, 523, 114] },
    ],
    view: [355, 325, 100, -1.1, 0.5, 540],
  },
  werkbank: {
    name: ['Werkbank', 'Workbench'],
    parts: [{ draw: 'werkbank', box: [130, 20, 0, 294, 90, 128] }],
    model: 'bohrer',
    view: [214, 55, 95, 0.3, 0.45, 290],
  },
  handwerkzeug: {
    name: ['Handwerkzeug', 'Hand tools'],
    parts: [
      { draw: 'werkzeugwagen', box: [422, 125, 0, 466, 199, 118] },
      { draw: 'werkzeugfach', box: [429, 376, 6, 431, 452, 100], wall: 'left', builtIn: true },
    ],
    view: [440, 300, 62, -1.75, 0.6, 450],
  },
};

// A phone has no room for all names at once: it shows areas, and a tap moves closer.
export const ZONES = [
  {
    name: ['Druckerregal', 'Printer shelf'],
    point: [98, 805, 206],
    view: [98, 812, 110, 0.42, 0.4, 250],
    devices: ['bambu-lab-h2d', 'bambu-lab-x1-carbon', 'prusa-core-one', 'einscan-sp-v2', 'epson-sc-f100'],
  },
  {
    name: ['Laser und Fräse', 'Laser and mill'],
    point: [55, 290, 125],
    view: [55, 300, 105, 1.2, 0.5, 330],
    devices: ['muse-a3', 'minimill'],
  },
  {
    name: ['Textil', 'Textiles'],
    point: [60, 560, 225],
    view: [75, 565, 165, 0.75, 0.45, 290],
    devices: ['brother-pr1055x', 'siebdruck'],
  },
  {
    name: ['UV und Folie', 'UV and vinyl'],
    point: [226, 490, 105],
    view: [226, 490, 88, 1.6, 0.5, 230],
    devices: ['eufymake-e1', 'vinylcutter'],
  },
  {
    name: ['Werkstatt', 'Workshop'],
    point: [290, 45, 130],
    view: [315, 45, 120, 0.1, 0.42, 390],
    devices: ['werkbank', 'drehbank', 'fahrrad', 'handwerkzeug'],
  },
  { name: ['Elektronik', 'Electronics'], point: [440, 626, 185], devices: ['elektronik'] },
];

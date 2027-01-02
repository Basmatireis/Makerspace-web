// What belongs to this makerspace and not to Core: contact, partners, and how the website draws things Core only names.
import type { Competency, OpenDay } from './core/types';
import { DRAWINGS } from './drawings';
import { slugify } from './text';

export const site = {
  name: 'HTU Makerspace',
  mail: 'makerspace@htugraz.at',
  phone: '0316 873 5124',
  phoneLink: '+433168735124',
  partners: [
    {
      name: { de: 'Schumpeter Labor', en: 'Schumpeter Laboratory' },
      url: {
        de: 'https://www.tugraz.at/institute/iim/infrastruktur/schumpeter-labor',
        en: 'https://www.tugraz.at/en/institutes/iim/facilities/schumpeter-laboratory',
      },
    },
  ],
  /** The other student labs of HTU Graz */
  labs: [
    { name: 'ELAB', url: 'https://e-lab.at' },
    { name: 'Klangwerkstatt', url: 'https://klangwerkstatt-graz.at' },
    { name: 'PhiLab', url: 'https://philab.physikgraz.at' },
  ],
  imprint: 'https://htugraz.at/impressum',
  privacy: 'https://htugraz.at/datenschutz',
};

/** A public event with this word in its title is the monthly team meeting on the page "Mitmachen". */
export const isMeeting = (title: string) => /sitzung/i.test(title);

/** A device whose kind says this is not for Open Days; its page asks for an appointment by mail. */
export const needsAppointment = (kind: { de: string }) => kind.de.toLowerCase().includes('mit termin');

interface Area {
  icon: string;
  model: string;
  /** All drawn machines it can be done with, if there are several */
  models?: string[];
}
// Competencies of Core, by the slug of their name, which staff write in German or English: icon in
// public/images/icons.svg and drawn machine.
const AREAS: [RegExp, Area][] = [
  [/3d-?(druck|print)/, { icon: 'druck', model: 'x1c', models: ['x1c', 'h2d', 'core'] }],
  [/laser/, { icon: 'laser', model: 'muse' }],
  [/stick|embroider/, { icon: 'sticken', model: 'pr1055x' }],
  [/fraes|cnc|(^|-)mill(ing)?(-|$)/, { icon: 'fraesen', model: 'minimill' }],
  [/^drehen|drehbank|drehmaschine|^turning|(^|-)lathe/, { icon: 'drehen', model: 'drehbank' }],
  [/fahrrad|rad-|(^|-)bikes?(-|$)|bicycle/, { icon: 'fahrrad', model: 'montage' }],
  [/loet|elektronik|solder|electronic/, { icon: 'loeten', model: 'werkbank' }],
  [/uv/, { icon: 'uv', model: 'uv' }],
  [/sublimation/, { icon: 'subli', model: 'subli' }],
  [/siebdruck|screen-?print/, { icon: 'subli', model: 'sieb' }],
  [/folie|vinyl|plott/, { icon: 'folie', model: 'folie' }],
  [/scan/, { icon: 'scan', model: 'einscan' }],
  [
    /bohr|werkzeug|holz|drill|(^|-)(hand-?|power-?)?tools?(-|$)|wood/,
    { icon: 'bohren', model: 'bohrmaschine', models: ['bohrmaschine', 'bohrer'] },
  ],
];
const OTHER: Area = { icon: 'bohren', model: 'werkbank', models: [] };

/** Icon, drawn machine and place in the list for a competency. */
export function areaOf(label: string): Area & { slug: string; order: number } {
  const slug = slugify(label);
  const order = AREAS.findIndex(([pattern]) => pattern.test(slug));
  return { slug, order: order < 0 ? AREAS.length : order, ...(AREAS[order]?.[1] ?? OTHER) };
}

// The icons that can be chosen in Core (CompetencyIcon in its api/openapi.yaml) and what they are called here.
const ICONS: Record<string, string> = {
  printer: 'druck',
  laser: 'laser',
  needle: 'sticken',
  milling_cutter: 'fraesen',
  lathe: 'drehen',
  bicycle: 'fahrrad',
  soldering_iron: 'loeten',
  uv_printer: 'uv',
  mug: 'subli',
  vinyl: 'folie',
  scanner: 'scan',
  drill: 'bohren',
};
/** The drawing staff chose for a competency. */
export const drawingOf = ({ drawing }: Competency): string | undefined => DRAWINGS[drawing ?? ''];
/** What staff chose for a competency, else what fits its name. */
function lookOf(item: Competency) {
  const area = areaOf(item.label);
  return { icon: ICONS[item.icon ?? ''] ?? area.icon, model: drawingOf(item) ?? area.model };
}

/** The competencies of an Open Day in the order of the list. */
export const areasOf = (day: Pick<OpenDay, 'competencies'>) =>
  day.competencies
    .map((item) => ({ label: item.label, ...areaOf(item.label), ...lookOf(item) }))
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, 'de'));

// The drawn machine for a device, by its slug.
const MODELS: Record<string, string> = {
  'bambu-lab-h2d': 'h2d',
  'bambu-lab-x1-carbon': 'x1c',
  'prusa-core-one': 'core',
  'einscan-sp-v2': 'einscan',
  'muse-a3': 'muse',
  vinylcutter: 'folie',
  minimill: 'minimill',
  drehbank: 'drehbank',
  'eufymake-e1': 'uv',
  'epson-sc-f100': 'subli',
  'brother-pr1055x': 'pr1055x',
  siebdruck: 'sieb',
  elektronik: 'werkbank',
  fahrrad: 'montage',
  werkbank: 'bohrmaschine',
  handwerkzeug: 'bohrer',
};
export const ALL_MODELS = Object.values(MODELS);

/** The drawn machine of a device, if this website has one. */
const drawnDevice = (slug: string) => Object.entries(MODELS).find(([device]) => slug.includes(device))?.[1];

/**
 * Whether something can be done with a device, by the label of the competency and the slug of the device. If the label
 * says nothing, the drawing chosen for the competency does.
 */
export function usesDevice(label: string, device: string, chosen = ''): boolean {
  const named = areaOf(label);
  const { model, models = [model] } =
    named.order < AREAS.length
      ? named
      : (AREAS.find(([, area]) => area.model === chosen || area.models?.includes(chosen))?.[1] ?? named);
  return models.includes(drawnDevice(device) ?? '');
}

/** The drawn machine for a machine name or process, for example of a job. */
export function modelFor(name: string, process = ''): string {
  const slug = slugify(name);
  const exact = drawnDevice(slug);
  if (exact) return exact;
  if (/h2d/.test(slug)) return 'h2d';
  if (/x1-?c/.test(slug)) return 'x1c';
  if (/prusa|core-one/.test(slug)) return 'core';
  return AREAS.find(([pattern]) => pattern.test(slug) || pattern.test(slugify(process)))?.[1].model ?? 'werkbank';
}

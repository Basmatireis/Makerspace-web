// A stand-in for Makerspace Core with invented contents, for development and the browser tests.
// It answers only what this website asks. The clock stands at NOW.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export const NOW = '2026-12-23T12:29:00Z';
export const KEY = 'example-key';
export const TOKEN = 'example-token';
/** Links by their token. TOKEN works any number of times. */
const links = new Map([[TOKEN, { requestToken: '', device: 'Firefox, Windows', approved: false }]]);
const SESSION = 'example-session';

const read = (name) => readFileSync(new URL(name, import.meta.url));
const { material } = JSON.parse(read('content.json'));
const timelapse = read('timelapse.mp4');

// ---------- Contents
const id = (n) => `0193f5a0-0000-7000-8000-${String(n).padStart(12, '0')}`;
const vienna = (day, time) =>
  new Date(`${day}T${time}:00${day > '2027-03-27' && day < '2027-10-31' ? '+02:00' : '+01:00'}`).toISOString();

const image = (n, alt) => ({
  url: `/api/v1/public/website/images/${id(n)}/${String(n).repeat(64)}`,
  width: 900,
  height: 600,
  alt: { de: alt, en: null },
  credit: 'Beispielbild',
  creditUrl: null,
  license: null,
  licenseUrl: null,
});
const posts = [
  {
    slug: 'last-minute',
    title: { de: 'So war „Last Minute: Weihnachtsgeschenke“', en: 'How “Last Minute: Christmas presents” went' },
    summary: {
      de: 'Sechs Stunden Geschenke machen, eine Woche vor Weihnachten.',
      en: 'Six hours of making presents, a week before Christmas.',
    },
    color: '#b9b6de',
    coverImage: image(1, 'Schneidematte mit Werkzeug'),
    bannerImage: null,
    publishedAt: '2026-12-18T09:00:00Z',
    body: {
      de: 'Am 17. Dezember haben wir von 17:00 bis 23:00 gemeinsam Geschenke gemacht.\n\n## Was entstanden ist\n\n- Tassen mit Foto\n- **Gravierte** Schneidbretter\n- Anhänger aus Acryl\n\nMehr zum Laser steht [bei den Geräten](/geraete/muse-a3).',
      en: 'On 17 December we made presents together from 17:00 to 23:00.\n\n## What we made\n\n- Mugs with photos\n- **Engraved** cutting boards\n- Acrylic pendants\n\nThere is more about the laser [with the equipment](/geraete/muse-a3).',
    },
    linkUrl: '/kalender',
    linkLabel: { de: 'Nächste Termine', en: 'Next dates' },
  },
  {
    slug: 'uv-druck',
    title: { de: 'Was der UV-Drucker alles bedruckt', en: 'What the UV printer can print on' },
    summary: {
      de: 'Holz, Metall, Glas, Keramik: So bereitest du deine Datei vor.',
      en: 'Wood, metal, glass, ceramics: how to prepare your file.',
    },
    color: '#ffd76a',
    coverImage: image(2, 'Bedruckte Gegenstände'),
    bannerImage: image(3, 'Farbflächen'),
    publishedAt: '2026-12-10T09:00:00Z',
    body: {
      de: 'Bring dein Motiv als PNG, JPG, SVG oder EMF mit und dazu das Objekt, das du bedrucken willst.',
      en: null,
    },
    linkUrl: '/geraete/eufymake-e1',
    linkLabel: { de: 'Zum Gerät', en: 'See the printer' },
  },
  {
    slug: 'sitzung',
    title: { de: 'Komm zur Sitzung', en: null },
    summary: { de: 'Einmal im Monat besprechen wir, was ansteht, und sammeln Ideen.', en: null },
    color: '#534ea6',
    pattern: 'community',
    coverImage: null,
    bannerImage: null,
    publishedAt: '2026-12-01T09:00:00Z',
    body: { de: 'Du lernst dabei das Team und die Werkstatt kennen.', en: null },
    linkUrl: null,
    linkLabel: null,
  },
];
const notice = {
  title: { de: 'Wir machen Pause bis 6. Jänner', en: 'We are closed until 6 January' },
  description: {
    de: 'Der erste Open Day im neuen Jahr ist am Donnerstag, 7. Jänner.',
    en: 'The first Open Day of the new year is on Thursday, 7 January.',
  },
  linkLabel: { de: 'Zum Kalender', en: 'Go to calendar' },
  linkUrl: '/kalender?tag=2027-01-07#t-2027-01-07',
  color: '#ffbf00',
  bannerImage: null,
  startsAt: '2026-12-20T00:00:00Z',
  endsAt: '2027-01-07T00:00:00Z',
};

const AREAS = {
  druck: '3D-Druck',
  laser: 'Lasern',
  sticken: 'Sticken',
  fraesen: 'Fräsen',
  drehen: 'Drehen',
  fahrrad: 'Fahrradreparatur',
  loeten: 'Löten',
  uv: 'UV-Druck',
  subli: 'Sublimationsdruck',
  folie: 'Folienschnitt',
  scan: '3D-Scan',
  bohren: 'Bohren',
  // Nobody is planned for this one.
  sieb: 'Siebdruck',
  // Staff do not show this one on the website.
  hilfe: 'Erste Hilfe',
};
const competency = (word) => ({ id: id(2000 + Object.keys(AREAS).indexOf(word)), label: AREAS[word] });
// Chosen by staff; the others follow their name.
const LOOK = { fahrrad: { drawing: 'bicycle' }, bohren: { icon: 'milling_cutter', drawing: 'cordless_drill' } };
const PLAN = {
  '2026-12-15': '',
  '2026-12-16': 'am',
  '2026-12-17': '',
  '2026-12-22': '',
  '2026-12-23': 'am',
  '2027-01-07': 'druck laser',
  '2027-01-12': 'sticken hilfe',
  '2027-01-13': 'am druck laser sticken fraesen drehen fahrrad loeten uv subli folie scan bohren',
  '2027-01-14': 'druck sticken fraesen fahrrad uv subli',
  '2027-01-19': 'druck fahrrad loeten',
  '2027-01-20': 'am laser',
  '2027-01-21': 'druck laser sticken loeten uv folie',
  '2027-01-26': '',
  '2027-01-27': 'am folie sticken',
  '2027-01-28': 'druck',
  '2027-03-02': 'druck laser',
  '2027-03-03': 'am laser fahrrad loeten',
  '2027-03-04': 'druck sticken uv',
  '2027-04-06': 'fahrrad',
  '2027-04-07': 'am druck fraesen drehen bohren',
};
// One day has two Open Days, and one is on a Saturday.
const MORE = [
  ['2027-03-10', 'am laser sticken'],
  ['2027-03-10', 'druck fraesen loeten'],
  ['2027-03-13', 'am fahrrad drehen bohren'],
];
const openDays = [...Object.entries(PLAN), ...MORE].map(([day, plan], n) => {
  const words = plan.split(' ').filter(Boolean);
  const [from, to] = words[0] === 'am' ? ['09:00', '12:00'] : ['16:00', '19:00'];
  const slot = { startsAt: vienna(day, from), endsAt: vienna(day, to) };
  return {
    id: id(1000 + n),
    ...slot,
    timeslots: [slot],
    status: 'scheduled',
    competencies: words.filter((word) => AREAS[word]).map(competency),
  };
});
const calendar = {
  competencies: Object.keys(AREAS)
    .filter((word) => word !== 'hilfe')
    .map((word) => ({ ...competency(word), icon: null, drawing: null, ...LOOK[word] })),
  breaks: [
    { name: 'Weihnachtspause', startsOn: '2026-12-24', endsOn: '2027-01-06' },
    { name: 'Semesterferien', startsOn: '2027-02-01', endsOn: '2027-02-28' },
    { name: 'Osterferien', startsOn: '2027-03-22', endsOn: '2027-04-04' },
  ],
  holidays: [
    { date: '2026-12-25', name: 'Christtag' },
    { date: '2026-12-26', name: 'Stefanitag' },
    { date: '2027-01-01', name: 'Neujahr' },
    { date: '2027-01-06', name: 'Heilige Drei Könige' },
  ],
  events: [],
};
// ---------- Events. Their ids stand for the long random ones of Core.
const publicId = (n) => String(n).padStart(43, 'E');
const session = (n, name, nameEn, day, from, to, description = null) => ({
  id: id(n),
  name,
  nameEn,
  location: null,
  locationEn: null,
  description,
  descriptionEn: null,
  startsAt: vienna(day, from),
  endsAt: vienna(day, to),
});
const requirement = (n, name, requiredCount, filledCount, availability = 'available', publicSignup = 'verified') => ({
  id: id(n),
  name,
  description: null,
  requiredCount,
  filledCount,
  remainingCount: requiredCount - filledCount,
  availability,
  publicSignup,
});
const places = (n, sessionId, capacity, freePlaces, publicSignup) => ({
  id: id(n),
  sessionId,
  shiftId: null,
  capacity,
  freePlaces,
  publicSignup,
  open: true,
});
const event = (n, title, titleEn, color, values) => ({
  publicId: publicId(n),
  title,
  titleEn,
  description: null,
  descriptionEn: null,
  location: 'Makerspace',
  locationEn: null,
  color,
  status: 'confirmed',
  timeZone: 'Europe/Vienna',
  publicSignupEnabled: true,
  hasBanner: false,
  bannerTextColor: null,
  bannerBackgroundColor: null,
  drawing: null,
  // Only for the overview; Core has no such fields here.
  overviewBanner: false,
  overviewDrawing: null,
  sessions: [],
  shifts: [],
  files: [],
  attendance: [],
  ...values,
});
const shift = (n, name, day, from, to, description, requirements) => ({
  id: id(n),
  sessionId: null,
  name,
  description,
  startsAt: vienna(day, from),
  endsAt: vienna(day, to),
  requirements,
});
// With EXAMPLE_NO_EVENTS=1 only the meeting is still to come.
const events = [
  event(1, 'Last Minute: Weihnachtsgeschenke', 'Last minute: Christmas presents', '#6929c4', {
    status: 'completed',
    location: 'Inffeld 16b',
    description: 'Eine Woche vor Weihnachten haben wir bis in die Nacht Geschenke gemacht.',
    descriptionEn: 'One week before Christmas we made presents until late at night.',
    sessions: [session(3001, 'Geschenke machen', 'Making presents', '2026-12-17', '17:00', '23:00')],
  }),
  event(2, 'Repair-Café', 'Repair café', '#198038', {
    description:
      'Bring mit, was nicht mehr geht. Wir reparieren es gemeinsam.\n\nErsatzteile haben wir nur für die häufigsten Fälle. Wenn du schon weißt, was kaputt ist, bring das Teil am besten gleich mit.',
    descriptionEn:
      'Bring what no longer works. We’ll fix it together.\n\nWe only have spare parts for the most common cases. If you already know what is broken, it’s best to bring the part with you.',
    sessions: [
      session(3002, 'Ankommen und anschauen', 'Arrive and take a look', '2027-01-13', '17:00', '17:30'),
      session(3003, 'Gemeinsam reparieren', 'Repair together', '2027-01-13', '17:30', '20:00'),
    ],
    shifts: [
      shift(3101, 'Reparieren', '2027-01-13', '17:00', '20:00', 'Du hilfst Gästen an einem Platz.', [
        requirement(3201, 'Elektronik', 3, 2),
        requirement(3202, 'Fahrrad', 2, 2, 'full'),
        requirement(3203, 'Lötplatz betreuen', 1, 0, 'authenticated_only', 'none'),
      ]),
      shift(3102, 'Vor dem Start', '2027-01-13', '16:30', '18:00', null, [
        requirement(3204, 'Empfang', 2, 1, 'available', 'anonymous'),
      ]),
    ],
  }),
  event(3, 'Stick-Workshop', 'Embroidery workshop', '#9f1853', {
    overviewBanner: true,
    drawing: 'embroidery_machine_small',
    description:
      'Du bringst ein einfaches Bild mit und gehst mit einem bestickten T-Shirt nach Hause. Vorwissen brauchst du keines.\n\nNimm ein T-Shirt aus fester Baumwolle mit. Garn ist da.',
    descriptionEn:
      'You bring a simple picture and go home wearing an embroidered T-shirt. You don’t need any experience.\n\nBring a T-shirt made of sturdy cotton. We have the thread.',
    sessions: [
      session(3004, 'Bild wird Stickmuster', 'From picture to pattern', '2027-01-15', '16:30', '17:15'),
      session(3005, 'Sticken', 'Embroidery', '2027-01-15', '17:15', '19:00'),
    ],
    attendance: [places(3301, null, 8, 3, 'verified')],
    files: [
      {
        id: id(3401),
        description: null,
        originalFilename: 'so-bereitest-du-dein-motiv-vor.pdf',
        contentType: 'application/pdf',
        sizeBytes: 240_000,
      },
    ],
  }),
  event(4, 'Monatliche Sitzung', 'Monthly meeting', '#1192e8', {
    location: 'Makerspace, Inffeldgasse 11',
    sessions: [
      session(3006, 'Sitzung im Jänner', null, '2027-01-14', '19:00', '20:30'),
      session(3007, 'Sitzung im März', null, '2027-03-11', '19:00', '20:30'),
    ],
  }),
  event(5, 'Löt-Workshop', 'Soldering workshop', '#ee538b', {
    description: 'Zwei Kurse, ein Blinker: Du nimmst ihn fertig mit.',
    descriptionEn: 'Two courses, one blinking light: you take it home with you.',
    hasBanner: true,
    bannerTextColor: '#171131',
    bannerBackgroundColor: '#70d9d6',
    overviewDrawing: 'multimeter',
    sessions: [
      session(3008, 'Zum ersten Mal löten', 'Soldering for the first time', '2027-03-12', '16:00', '17:00'),
      session(3009, 'Kleine Bauteile löten', 'Soldering small parts', '2027-03-12', '17:00', '18:00'),
    ],
    attendance: [places(3302, id(3008), 8, 0, 'anonymous'), places(3303, id(3009), 8, 5, 'anonymous')],
  }),
  event(6, 'Siebdruck-Abend', 'Screen printing evening', '#002d9c', {
    status: 'cancelled',
    description: 'Wir suchen einen neuen Termin. Sobald er fix ist, steht er hier.',
    sessions: [session(3010, 'Drucken', 'Printing', '2027-05-26', '17:00', '20:00')],
  }),
].filter((item) => !process.env.EXAMPLE_NO_EVENTS || item.status === 'completed' || item.title.includes('Sitzung'));
const textOf = (de, en) => (de === null ? null : { de, en });
function eventSummary(item) {
  const free = item.attendance.map((place) => place.freePlaces);
  const freePlaces = free.reduce((sum, count) => sum + count, 0);
  return {
    publicId: item.publicId,
    title: textOf(item.title, item.titleEn),
    description: textOf(item.description, item.descriptionEn),
    location: textOf(item.location, item.locationEn),
    color: item.color,
    hasBanner: item.overviewBanner,
    drawing: item.overviewDrawing,
    status: item.status,
    startsAt: item.sessions[0].startsAt,
    endsAt: item.sessions.at(-1).endsAt,
    registration: free.length ? { state: freePlaces ? 'open' : 'full', freePlaces } : null,
  };
}
calendar.events = events
  .filter((item) => item.status !== 'cancelled')
  .flatMap((item) => {
    const { publicId, title, titleEn, color, location, locationEn } = item;
    const { startsAt, endsAt } = eventSummary(item);
    // Each date of the meeting is an entry of its own.
    const dates = item.title.includes('Sitzung') ? item.sessions : [{ startsAt, endsAt }];
    return dates.map((date) => ({
      publicId,
      title,
      titleEn,
      color,
      location,
      locationEn,
      startsAt: date.startsAt,
      endsAt: date.endsAt,
    }));
  });
export const EVENT_CODE = '123456';
const EVENT_TOKEN = 'T'.repeat(43);
/** Sign-ups made since the start, by the kind of link they got. */
const signups = { helper: null, guest: null };

const placesOf = (item, requirementId, placeId) => ({
  helps: item.shifts.flatMap((entry) => entry.requirements).find((entry) => entry.id === requirementId),
  place: item.attendance.find((entry) => entry.id === placeId),
});
const taker = (helps, place) => (count) => {
  if (helps) {
    helps.remainingCount -= count;
    helps.filledCount += count;
  } else place.freePlaces -= count;
};

/** What the visitor signed up for with the account. */
const own = [];
let ownId = 3900;
/** Signing up with the account. Null if the path is something else. */
async function ownEventRequest(path, request) {
  if (path === '/website-account/event-signups')
    return [200, { upcoming: own.map(({ giveBack, ...entry }) => entry), past: [] }];
  const cancelled = path.match(/^\/website-account\/event-signups\/([0-9a-f-]+)\/cancel$/)?.[1];
  if (cancelled) {
    const index = own.findIndex((entry) => entry.id === cancelled);
    if (index < 0) return [404, { code: 'not_found' }];
    own.splice(index, 1)[0].giveBack();
    return [204];
  }
  const [, eventId, placeId] =
    path.match(/^\/website-account\/events\/([\w-]{43})\/(?:signups|attendance\/([0-9a-f-]+)\/registrations)$/) ?? [];
  if (!eventId) return null;
  const { requirementId } = placeId ? {} : await bodyOf(request);
  const item = events.find((entry) => entry.publicId === eventId);
  if (!item) return [404, { code: 'not_found' }];
  const { helps, place } = placesOf(item, requirementId, placeId);
  if (!(helps ?? place)) return [404, { code: 'not_found' }];
  if ((helps ?? place).publicSignup === 'none') return [409, { code: 'signup_unavailable' }];
  if (own.some((entry) => (entry.requirementId ?? entry.eventAttendanceId) === (helps ?? place).id))
    return [409, { code: helps ? 'already_assigned' : 'already_registered' }];
  if ((helps ? helps.remainingCount : place.freePlaces) < 1)
    return [409, { code: helps ? 'requirement_full' : 'registration_full' }];
  const take = taker(helps, place);
  take(1);
  const shift = helps && item.shifts.find((entry) => entry.requirements.includes(helps));
  const session = place?.sessionId && item.sessions.find((entry) => entry.id === place.sessionId);
  const part = shift ?? session;
  const { startsAt, endsAt } = part || eventSummary(item);
  own.push({
    id: id(ownId++),
    kind: helps ? 'helper' : 'attendee',
    event: { publicId: eventId, title: textOf(item.title, item.titleEn), color: item.color, status: item.status },
    eventAttendanceId: place?.id ?? null,
    shiftId: shift?.id ?? null,
    requirementId: helps?.id ?? null,
    name: part ? textOf(part.name, part.nameEn ?? null) : null,
    position: helps?.name ?? null,
    location: textOf(item.location, item.locationEn),
    startsAt,
    endsAt,
    cancelled: false,
    canCancel: true,
    giveBack: () => take(-1),
  });
  return [201, { ...own.at(-1), giveBack: undefined }];
}

/** Everything visitors may send about events. Null if the path is something else. */
async function eventRequest(path, request, language) {
  const [, eventId, action, placeId] =
    path.match(/^\/public\/events\/([\w-]{43})\/(email-codes|signups|attendance)(?:\/([0-9a-f-]+)\/registrations)?$/) ??
    [];
  const current = path.match(/^\/public\/event-(signups|registrations)\/current(\/cancel)?$/);
  if (current) {
    if (request.headers['x-event-signup-token'] !== EVENT_TOKEN) return [401, { code: 'unauthorized' }];
    const kind = current[1] === 'signups' ? 'helper' : 'guest';
    const giveBack = signups[kind];
    if (!giveBack) return [404, { code: 'not_found' }];
    if (!current[2]) return [200, { status: 'active', version: 1 }];
    await bodyOf(request);
    giveBack();
    signups[kind] = null;
    return kind === 'helper' ? [200, { status: 'cancelled', version: 2 }] : [204];
  }
  if (request.method !== 'POST' || !action) return null;
  const body = await bodyOf(request);
  const item = events.find((entry) => entry.publicId === eventId);
  if (!item) return [404, { code: 'not_found' }];
  if (action === 'email-codes') {
    console.log(`Example mail to ${body.email} (${language}): ${EVENT_CODE}`);
    return [204];
  }
  const { helps, place } = placesOf(item, body.requirementId, placeId);
  const mode = (helps ?? place)?.publicSignup;
  if (!mode) return [404, { code: 'not_found' }];
  if (body.anonymous ? mode !== 'anonymous' : body.emailCode !== EVENT_CODE)
    return [422, { code: 'email_code_invalid' }];
  if ((helps ? helps.remainingCount : place.freePlaces) < 1) return [409, { code: 'signup_unavailable' }];
  const take = taker(helps, place);
  take(1);
  if (body.anonymous) return [201, { managementUrl: null }];
  signups[helps ? 'helper' : 'guest'] = () => take(-1);
  const page = helps ? 'signup' : 'registration';
  const managementUrl = `https://website.example/events/${page}/manage?lang=${language}#token=${EVENT_TOKEN}`;
  console.log(`Example mail to ${body.email} (${language}): ${managementUrl}`);
  return [201, { managementUrl, confirmationSent: true }];
}

const machine = (name, device, status, state = 'unknown', progressPercent = null, remainingMinutes = null) => ({
  name,
  device,
  status,
  availableFrom: null,
  state,
  progressPercent,
  remainingMinutes,
});
const machines = [
  machine('Bambu Lab H2D', 'bambu-lab-h2d', 'in_use', 'paused', 46, 185),
  { ...machine('Bambu Lab X1C 01', 'bambu-lab-x1-carbon', 'out_of_order', 'idle'), availableFrom: '2027-01-11' },
  machine('Bambu Lab X1C 02', 'bambu-lab-x1-carbon', 'available', 'idle'),
  machine('Prusa Core One', 'prusa-core-one', 'in_use', 'printing', 40, 90),
  machine('EinScan-SP V2', 'einscan-sp-v2', 'available'),
  machine('Muse A3', 'muse-a3', 'in_use', 'unknown', 29, 71),
  { ...machine('Vinylcutter', 'vinylcutter', 'maintenance'), availableFrom: '2027-01-12' },
  { ...machine('MINImill PRO', 'minimill', 'out_of_order'), availableFrom: '2027-01-20' },
  machine('Drehbank', 'drehbank', 'available'),
  { ...machine('eufyMake E1', 'eufymake-e1', 'available'), limited: true },
  machine('Epson SC-F100', 'epson-sc-f100', 'available'),
  machine('Brother PR1055X', 'brother-pr1055x', 'available'),
];

// ---------- One visitor
const job = (n, title, machineName, process, startedAt, endedAt, status, price) => ({
  id: id(n),
  displayId: `J-2026-0${n}`,
  title,
  machineName,
  process,
  startedAt,
  endedAt,
  status,
  price,
});
const jobs = [
  job(406, 'Handyhalter fürs Rad', 'Prusa Core One', '3D-Druck', '2026-12-23T11:29:00Z', null, 'running', null),
  job(
    405,
    'Lampenschirm',
    'Bambu Lab X1C 01',
    '3D-Druck',
    '2026-12-17T15:20:00Z',
    '2026-12-17T20:30:00Z',
    'successful',
    '4.40',
  ),
  job(
    404,
    'Patch mit Logo',
    'Brother PR1055X',
    'Sticken',
    '2026-12-15T16:05:00Z',
    '2026-12-15T16:27:00Z',
    'successful',
    '31.00',
  ),
  job(403, 'Geschenkbox', 'Muse A3', 'Lasern', '2026-12-10T15:45:00Z', '2026-12-10T15:59:00Z', 'successful', '3.20'),
  job(402, 'Zahnrad', 'Bambu Lab X1C 02', '3D-Druck', '2026-12-03T15:10:00Z', '2026-12-03T15:41:00Z', 'failed', '0.00'),
];
const order = {
  reference: 'B-2026-0412',
  createdAt: '2026-12-15T16:40:00Z',
  state: 'paid',
  total: '34.20',
  openAmount: '0.00',
  items: [
    { description: 'Patch mit Logo, Stiche', quantity: '6200', unit: 'Stiche', amount: '31.00', jobId: id(404) },
    { description: 'Pappelsperrholz', quantity: '1', unit: 'Platte', amount: '3.20', jobId: id(403) },
  ],
};
const print = {
  runId: id(805),
  displayId: 'R-2026-0805',
  title: 'Lampenschirm',
  machineName: 'Bambu Lab X1C 01',
  startedAt: '2026-12-17T15:20:00Z',
  endedAt: '2026-12-17T20:30:00Z',
  durationSeconds: 18600,
  outcome: 'successful',
  timelapse: { sizeBytes: timelapse.length, mimeType: 'video/mp4', expiresAt: '2027-03-17T00:00:00Z' },
  timelapseStatus: { state: 'available', reason: null, detail: null },
  artifact: { originalFileName: 'lampenschirm.3mf', sizeBytes: 20 },
  previews: [{ id: id(905), role: 'plate', plateNumber: 1, primary: true }],
  viewerIsStaff: false,
};
const profile = {
  firstName: 'Lena',
  lastName: 'Beispiel',
  email: 'lena@example.org',
  memberSince: '2026-10-05',
  jobs: jobs.length,
  machineSeconds: 25_380,
  openAmount: '4.40',
};
const detail = (item) => ({
  job: item,
  expectedEndAt: item.status === 'running' ? '2026-12-23T13:59:00Z' : null,
  durationSeconds: item.endedAt ? (new Date(item.endedAt) - new Date(item.startedAt)) / 1000 : 3600,
  materials: item.process === '3D-Druck' ? [{ name: 'PLA Weiß', quantity: '148.000', unit: 'g' }] : [],
  prints: item.id === id(405) ? [print] : [],
  order: order.items.some((line) => line.jobId === item.id) ? order : null,
});
const settings = {
  consentPending: false,
  consents: [
    {
      categoryId: id(701),
      key: null,
      name: 'Betrieb',
      description: '',
      basis: 'required',
      textVersion: 1,
      granted: true,
      answeredAt: null,
      current: true,
    },
    {
      categoryId: id(702),
      key: null,
      name: 'News & events',
      description: 'About once a month.',
      nameDe: 'Events und Neuigkeiten',
      descriptionDe: 'Etwa einmal im Monat.',
      basis: 'consent',
      textVersion: 1,
      granted: false,
      answeredAt: null,
      current: true,
    },
  ],
  rules: [
    ['Dein Druck ist fertig', false, ['in_app', 'email']],
    ['Der Zeitraffer ist da', false, ['in_app']],
    ['Neue Laborordnung', true, ['in_app', 'email']],
    ['Nur in der App', true, ['in_app']],
  ].map(([name, mandatory, effectiveChannels], n) => ({
    ruleId: id(710 + n),
    name,
    description: '',
    categoryId: id(701),
    categoryName: 'Betrieb',
    mandatory,
    why: [],
    triggerSummary: '',
    defaultChannels: effectiveChannels,
    effectiveChannels,
    blockedByConsent: false,
  })),
};

// ---------- A small picture without a file: stripes in two colours
function png(width, height, seed) {
  const colors = [
    [0x53, 0x4e, 0xa6],
    [0xff, 0xbf, 0x00],
    [0xe8, 0x77, 0x24],
    [0xb9, 0xb6, 0xde],
  ];
  const [a, b] = [colors[seed % 4], colors[(seed + 1) % 4]];
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      rows.set((x + y * (seed % 2 ? 1 : -1) + height) % 120 < 60 ? a : b, y * (width * 3 + 1) + 1 + x * 3);
  const crcOf = (data) => {
    let crc = ~0;
    for (const byte of data) {
      crc ^= byte;
      for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return ~crc >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length);
    body.copy(out, 4);
    out.writeUInt32BE(crcOf(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Answers
function publicAnswer(path, url) {
  if (path === '/public/website/news') {
    const offset = Number(url.searchParams.get('offset') ?? 0);
    const limit = Number(url.searchParams.get('limit') ?? 12);
    return { notice, posts: posts.slice(offset, offset + limit), total: posts.length };
  }
  if (path === '/public/website/events') {
    const past = url.searchParams.get('scope') === 'past';
    const items = events
      .map(eventSummary)
      .filter((item) => item.endsAt <= NOW === past)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt) * (past ? -1 : 1));
    return { items, hasMore: false };
  }
  const wanted = path.match(/^\/public\/events\/([\w-]{43})$/)?.[1];
  if (wanted) return events.find((item) => item.publicId === wanted);
  const slug = path.match(/^\/public\/website\/posts\/([a-z0-9-]+)$/)?.[1];
  if (slug) {
    const post = posts.find((item) => item.slug === slug);
    return post && { ...post, updatedAt: post.publishedAt };
  }
  return {
    '/public/website/material': { groups: material },
    '/public/website/machines': { items: machines },
    '/public/website/calendar': calendar,
    '/public/open-days': { items: openDays },
  }[path];
}
function accountAnswer(path, url) {
  if (path === '/website-account/jobs') {
    const offset = Number(url.searchParams.get('offset') ?? 0);
    return { items: jobs.slice(offset, offset + Number(url.searchParams.get('limit') ?? 20)), total: jobs.length };
  }
  const wanted = path.match(/^\/website-account\/jobs\/([0-9a-f-]+)$/)?.[1];
  if (wanted) {
    const found = jobs.find((item) => item.id === wanted);
    return found && detail(found);
  }
  return {
    '/website-account/profile': profile,
    '/website-account/costs': { openAmount: '4.40', openJobs: [jobs[1]], openOrders: [], finishedOrders: [order] },
    '/me/notifications/settings': settings,
    [`/print-pages/${print.runId}`]: print,
  }[path];
}

const bodyOf = async (request) => {
  let text = '';
  for await (const part of request) text += part;
  return text ? JSON.parse(text) : {};
};

export function startExampleCore(port = 4400) {
  // What the website said it has.
  let places = null;
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://core');
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const json = (status, value) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(value === undefined ? '' : JSON.stringify(value));
    };
    const picture = path.match(/\/(?:images|previews)\/[0-9a-f-]*(\d)\//)?.[1];
    if (path.startsWith('/public/')) {
      if (picture) {
        response.writeHead(200, { 'content-type': 'image/png' });
        return response.end(png(450, 300, Number(picture)));
      }
      if (/^\/public\/events\/[\w-]{43}\/banner$/.test(path)) {
        response.writeHead(200, { 'content-type': 'image/png' });
        return response.end(png(900, 600, 2));
      }
      if (/^\/public\/events\/[\w-]{43}\/files\//.test(path)) {
        response.writeHead(200, {
          'content-type': 'application/pdf',
          'content-disposition': 'attachment; filename="so-bereitest-du-dein-motiv-vor.pdf"',
        });
        return response.end('Example file content');
      }
      const sent = await eventRequest(path, request, url.searchParams.get('language'));
      if (sent) return json(...sent);
      const answer = publicAnswer(path, url);
      return json(answer ? 200 : 404, answer);
    }
    if (request.headers['x-website-key'] !== KEY) return json(401, { code: 'unauthorized' });
    if (path === '/website/places') {
      if (request.method === 'PUT') places = await bodyOf(request);
      return json(request.method === 'PUT' ? 204 : 200, request.method === 'PUT' ? undefined : places);
    }
    if (path === '/website-account/sign-in-links') {
      const { email, device = null } = await bodyOf(request);
      links.set(`link:${email}`, { requestToken: `request:${email}`, device, approved: false });
      console.log(`Example mail: /account/sign-in#token=link:${email}`);
      return json(202, { requestToken: `request:${email}`, expiresAt: new Date(Date.now() + 9e5).toISOString() });
    }
    if (path.startsWith('/website-account/sign-in-links/')) {
      const { token, requestToken } = await bodyOf(request);
      const link = links.get(token);
      if (!link) return json(401, { code: 'invalid_credentials' });
      if (path.endsWith('/lookup'))
        return json(200, { device: link.device, requestedAt: NOW, sameBrowser: requestToken === link.requestToken });
      link.approved = true;
      return json(204);
    }
    if (path === '/website-account/sessions') {
      const { token, requestToken } = await bodyOf(request);
      const found = [...links].find(
        ([key, link]) => key === token || (link.approved && link.requestToken === requestToken),
      );
      if (found && found[0] !== TOKEN) links.delete(found[0]);
      return found
        ? json(201, { token: SESSION, expiresAt: new Date(Date.now() + 864e5).toISOString() })
        : json(401, { code: 'invalid_credentials' });
    }
    if (/^\/website-account\/events\/[\w-]{43}\/sessions$/.test(path)) {
      const { email, emailCode } = await bodyOf(request);
      if (emailCode !== EVENT_CODE) return json(422, { code: 'email_code_invalid' });
      return email === profile.email
        ? json(201, { token: SESSION, expiresAt: new Date(Date.now() + 864e5).toISOString() })
        : json(204);
    }
    if (request.headers.authorization !== `Bearer ${SESSION}`) return json(401, { code: 'unauthorized' });
    if (request.method === 'PUT') {
      const body = await bodyOf(request);
      const rule = settings.rules.find((item) => path.includes(item.ruleId));
      if (rule) rule.effectiveChannels = [...(body.inApp ? ['in_app'] : []), ...(body.email ? ['email'] : [])];
      for (const answer of body.answers ?? [])
        settings.consents.find((item) => item.categoryId === answer.categoryId).granted = answer.granted;
      return rule ? json(204) : json(200, settings);
    }
    const signedUp = await ownEventRequest(path, request);
    if (signedUp) return json(...signedUp);
    if (path === '/auth/logout') return json(204);
    if (path === `/print-pages/${print.runId}/timelapse/content`) {
      const [, from, to] = request.headers.range?.match(/^bytes=(\d+)-(\d*)$/) ?? [];
      if (from === undefined) {
        response.writeHead(200, {
          'content-type': 'video/mp4',
          'content-length': timelapse.length,
          'accept-ranges': 'bytes',
        });
        return response.end(timelapse);
      }
      const end = Math.min(timelapse.length - 1, to ? Number(to) : Infinity);
      const part = timelapse.subarray(Number(from), end + 1);
      response.writeHead(206, {
        'content-type': 'video/mp4',
        'content-length': part.length,
        'content-range': `bytes ${from}-${end}/${timelapse.length}`,
        'accept-ranges': 'bytes',
      });
      return response.end(part);
    }
    if (path === `/print-pages/${print.runId}/file/content`) {
      response.writeHead(200, {
        'content-type': 'application/octet-stream',
        'content-disposition': 'attachment; filename="lampenschirm.3mf"',
      });
      return response.end('Example file content');
    }
    if (picture) {
      response.writeHead(200, { 'content-type': 'image/png' });
      return response.end(png(300, 300, Number(picture)));
    }
    const answer = accountAnswer(path, url);
    return json(answer ? 200 : 404, answer);
  });
  return new Promise((ready, failed) => {
    server.once('error', failed);
    server.listen(port, '127.0.0.1', () => ready(server));
  });
}

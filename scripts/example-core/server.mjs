// A stand-in for Makerspace Core with invented contents, for development and the browser tests.
// It answers only what this website asks. The clock stands at NOW.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export const NOW = '2026-12-23T12:29:00Z';
export const KEY = 'example-key';
export const TOKEN = 'example-token';
const SESSION = 'example-session';

const read = (name) => readFileSync(new URL(name, import.meta.url));
const { devices, material } = JSON.parse(read('content.json'));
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
    coverImage: null,
    bannerImage: null,
    publishedAt: '2026-12-01T09:00:00Z',
    body: { de: 'Du lernst dabei das Team und die Werkstatt kennen.', en: null },
    linkUrl: null,
    linkLabel: null,
  },
];
const notice = {
  title: { de: 'Weihnachtspause bis 6. Jänner', en: 'Christmas break until 6 January' },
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
const openDays = Object.entries(PLAN).map(([day, plan], n) => {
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
    .map(competency),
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
  events: [
    {
      title: 'Monatliche Sitzung',
      startsAt: vienna('2027-01-14', '19:00'),
      endsAt: vienna('2027-01-14', '20:30'),
      location: 'Makerspace, Inffeldgasse 11',
    },
  ],
};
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
      name: 'Events und Neuigkeiten',
      description: 'Etwa einmal im Monat.',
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
  const slug = path.match(/^\/public\/website\/posts\/([a-z0-9-]+)$/)?.[1];
  if (slug) {
    const post = posts.find((item) => item.slug === slug);
    return post && { ...post, updatedAt: post.publishedAt };
  }
  return {
    '/public/website/material': { groups: material },
    '/public/website/devices': {
      items: devices.map((device, n) => (n % 2 ? { ...device, sceneImage: image(1 + (n % 4), device.name) } : device)),
    },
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
      const answer = publicAnswer(path, url);
      return json(answer ? 200 : 404, answer);
    }
    if (request.headers['x-website-key'] !== KEY) return json(401, { code: 'unauthorized' });
    if (path === '/website-account/sign-in-links') {
      await bodyOf(request);
      console.log(`Example mail: /account/sign-in#token=${TOKEN}`);
      return json(202);
    }
    if (path === '/website-account/sessions') {
      const { token } = await bodyOf(request);
      return token === TOKEN
        ? json(201, { token: SESSION, expiresAt: new Date(Date.now() + 864e5).toISOString() })
        : json(401, { code: 'invalid_credentials' });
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

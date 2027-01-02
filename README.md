# Makerspace Web

The public website of the HTU Makerspace Graz, in German and English: calendar, devices, material, news and the account of visitors.

It has no database. Everything it shows comes from the public API of [Makerspace Core](https://github.com/Basmatireis/Makerspace-Core), and visitors sign in with their account from there. Any other website can take its place by using the same API.

## Run it

You need Node 22.23.4 or later.

```sh
npm ci
npm run dev:example   # http://localhost:4321 with invented content, no Core needed
```

In the example, open <http://localhost:4321/account/sign-in#token=example-token> to sign in as the invented visitor. The time stands still at 23 December 2026. With `EXAMPLE_NO_EVENTS=1` no event is planned.

To use a real Core, copy `.env.example`, set the values in your shell or container, and run `npm run dev`:

| Variable          | Meaning                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `CORE_URL`        | Where this server reaches Core, without `/api/v1`                                         |
| `CORE_APP_URL`    | Where people open Core                                                                    |
| `WEBSITE_URL`     | Public address of this website, the same as in Core under **Settings > Website**          |
| `WEBSITE_KEY`     | Key from Core, **Settings > Website**. Without it nobody can sign in                      |
| `TRUSTED_PROXIES` | How many proxies in front add to `X-Forwarded-For` (default 0). Needed for the mail limit |
| `HOST`, `PORT`    | Where the server listens                                                                  |

## Check it

```sh
npm run format:check && npm run check && npm test
npm run build && npm run test:e2e
```

The browser tests need Chromium once: `npx playwright install chromium`.

## Put it online

A tag `v1.2.3`, or `v1.2.3-rc.1` for staging, publishes `ghcr.io/basmatireis/makerspace-web`. The container listens on port 8080 (`PORT`), needs no volume and runs with a read-only file system. `/health` answers without asking Core.

Put it behind a proxy that ends HTTPS. The website keeps content in memory and goes on showing it while Core restarts.

## How it works

- **Languages:** German addresses such as `/geraete` are the real pages in `src/pages`. `src/middleware.ts` maps `/en/equipment` to them. Texts stand next to each other: `<T de="…" en="…" />`.
- **Without JavaScript** every page works. `src/scripts/site.ts` only makes it smoother: links and forms with `data-soft` exchange the content instead of loading the page.
- **Account:** the browser never talks to Core. The session of Core is kept encrypted in a cookie that scripts cannot read. The link in the mail signs in the browser that asked for it, which holds a secret of its request in another such cookie and asks every few seconds whether the link was confirmed. Opened in that browser it works at once; on any other device the visitor first confirms with a button, because mail scanners open links too and somebody else may have asked. The mail comes in the language of the page. This needs a Core that takes the `language` of `/website-account/sign-in-links`; an older one refuses the request, so update Core first.
- **Events:** visitors sign up on the page of an event. Core mails a code to prove the address and gives a private link to cancel, which ends on `/events/absagen`. It also mails this link with the time and place. Both mails come in the language of the page (`?language=`); an older Core mails only the code, in English, and the page then says that the link is shown only once. The website keeps none of these details. Signed-in visitors need no code and cancel on the page of the event or in their account. When the address of the form belongs to an account, the code signs the visitor in and the place is taken with the account, without a private link; an older Core takes it without the account. With a Core that cannot do this yet they get the form with the code. It needs a Core with `GET /public/website/events`; an older one leaves the page "Events" empty.
- **Shared links** show a picture in messengers, drawn on the server for every page, event, post and device (`src/lib/share`). Its address `/vorschau/…jpg` changes with its content. Raise `LOOK` in `cards.ts` after a change of the design.
- **Images** pass through this website, so browsers contact no other server.

### What Core content must look like

Some things on the website follow from names in Core:

- An event with "Sitzung" in its title is the team meeting. It stands on the page "Mitmachen" and in the calendar, not under "Events".
- The page "Events" lists events of the last six months under "Schon vorbei". Older ones keep their own page.
- An event shows the drawing or image chosen in Core, separately for the overview and for its own page. An image with a text colour (`bannerTextColor`) fills the head of the page behind the text, which can stand in a box of its own colour (`bannerBackgroundColor`). The drawings are the ones in `DRAWINGS` (`src/lib/drawings.ts`), which has to know the names of Core's `EventDrawing`. Without a choice, or with an older Core, the title chooses the drawing (`modelOf`).
- A post without cover and banner gets a pattern in its colour: the machines of the makerspace with one that stands out, or a general one (machines, materials, tools, parts, community). Core can choose it per post (`pattern`). Otherwise the title decides, and a title that names no machine gets a general one (`src/lib/pattern.ts`).
- The type of a material is its kind, such as `PLA` or `Holz`, and the variant is the detail, such as `Matte` or `3 mm`. The page groups by kind, spools of a kind overlap in one row, thread hangs on a pegboard and vinyl on a rod, each showing the name of the chosen one, sheets lie in a stack, and known kinds have an order and a hint in `src/lib/material.ts`. Both can have a German name for the website in Core (Inventory › Categories); an older Core has only the names of the inventory.
- The colour of a material decides under which colours the filter lists it (`src/lib/colors.ts`), so green finds every shade of green. A colour in its German name counts too, and so do colours typed into the search.
- The status of a machine shows on its device. Staff choose the device on the page of the machine in Core. The start page lists the machines of devices with `home` in `src/data/devices.json`. If every machine for a competency is down, the calendar does not count those days for it.
- A device whose kind contains "Mit Termin" gets a button to ask for an appointment instead of the next Open Day.
- The button with the next Open Day on a device opens the calendar with the competency that needs the device, and names the first date with someone there for it. The names of the competencies decide which one fits (`usesDevice` in `src/lib/site.ts`). A device without one opens the whole calendar.
- A competency shows the icon and drawing chosen in Core. Without a choice, or with an older Core, its name in German or English chooses both (`src/lib/site.ts`). The name also says which devices it needs, or the drawing if the website does not know the name. The calendar lists every competency that Core allows on the website, also without a date.

### What belongs to this website

- **Devices** are in `src/data/devices.json`: texts, order and the group of material that fits. The slug of a device links it to its place in the 3D room (`src/scripts/machines/places.js`) and its drawing (`src/lib/site.ts`).
- **Groups of the page "Material"** are in `src/data/material-groups.json`: texts, order and how the entries are drawn. Which material is in them comes from Core; what is out is not shown until it is back, nor is a group without any. What is at or below its low-stock threshold in Core's inventory is drawn nearly used up; an older Core does not tell it (`low`).
- With `WEBSITE_KEY` the website tells Core the names of both when it starts, and tries again until Core has answered. Staff then choose from them in the app. A slug that changes here has to be chosen anew there.
- Contact, partners and legal links are in `src/lib/site.ts`.

The banner at the top of every page always comes from Core, also for breaks and events. It leads where the notice does, else to "Aktuelles". An older Core sends only notices written by hand.

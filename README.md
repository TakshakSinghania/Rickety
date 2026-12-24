# RICKETY
## A Café Where Every Table Wobbles

```text
██████╗ ██╗ ██████╗██╗  ██╗███████╗████████╗██╗   ██╗
██╔══██╗██║██╔════╝██║ ██╔╝██╔════╝╚══██╔══╝╚██╗ ██╔╝
██████╔╝██║██║     █████╔╝ █████╗     ██║    ╚████╔╝
██╔══██╗██║██║     ██╔═██╗ ██╔══╝     ██║     ╚██╔╝
██║  ██║██║╚██████╗██║  ██╗███████╗   ██║      ██║
╚═╝  ╚═╝╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝   ╚═╝      ╚═╝
```

[![Live Demo](https://img.shields.io/badge/Demo-Live_on_Vercel-success?style=flat&logo=vercel)](https://rickety.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-24+-5FA04E.svg?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![WebGL](https://img.shields.io/badge/Stains-WebGL-990000.svg?logo=webgl&logoColor=white)](src/stain.ts)
[![Canvas 2D](https://img.shields.io/badge/Pen-Canvas_2D-2340C9.svg)](src/ink.ts)
[![UI framework](https://img.shields.io/badge/UI_framework-none-2340C9.svg)](#tech-stack)
[![Express](https://img.shields.io/badge/Express-5.3-000000.svg?logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-node:sqlite-003B57.svg?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![Tests](https://img.shields.io/badge/Tests-12_Passing-brightgreen.svg)](#automated-testing)

> [!IMPORTANT]
> **CREATIVE FRONT-END & UI/UX SHOWCASE**<br>
> **Rickety** is the website of a made-up café where every table wobbles, so coffee gets spilled, and then somebody
> finds a pen and draws a face on the stain. The whole interface comes from that one idea: **realistic coffee stains**
> painted by a WebGL shader, and **ballpoint doodles** drawn on top of them, live, line by line. There are no
> illustrations, photos or icon packs in the pages. The same characters then run the **table ordering**: guests put
> them on a tray, watch them get poured, and see them walk to the table.
>
> 🌐 **Live Demo**: [https://rickety.vercel.app](https://rickety.vercel.app)

<p align="center">
  <img src="docs/screenshots/opening.gif" alt="The word Rickety is drawn in blue ballpoint on a long table. The table tips, coffee jumps out of the cup, and the stain it leaves grows eyes, legs and a name." width="100%">
  <br>
  <sub><b>The opening.</b> Lean on the table, spill the coffee, and meet somebody nobody has seen before.</sub>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Visual Showcase](#visual-showcase)
  - [The Website](#the-website)
  - [The Menu](#the-menu)
  - [Ordering at the Table](#ordering-at-the-table)
  - [The Bar](#the-bar)
- [Design System](#design-system)
  - [1. Colour](#1-colour)
  - [2. Type](#2-type)
  - [3. Motion](#3-motion)
  - [4. Voice](#4-voice)
  - [5. Accessibility & Responsiveness](#5-accessibility--responsiveness)
- [How It Is Drawn](#how-it-is-drawn)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Local Development & Setup](#local-development--setup)
- [Deployment](#deployment)
- [Automated Testing](#automated-testing)
- [Limitations](#limitations)
- [License & Authorship](#license--authorship)

---

## Overview

Most café websites are a large photo, a menu and a map. **Rickety** starts from a flaw instead, a table that rocks,
and lets it decide everything else:

- **One idea, everywhere**: the name wobbles, the tables wobble, the buttons are cut crooked, and even the clock is a
  coffee ring with a gap for the hours the café is closed.
- **A cast, not a product grid**: ten drinks and four snacks are each a stain with a personality. Decaf is asleep,
  matcha meditates, the cappuccino is mostly hair. Poke them and they answer.
- **Every visitor gets their own**: a spill makes a new character with its own name, face, hat and shoes. It follows
  you down the page and can be saved as a picture at the end.
- **Colour that behaves like liquid**: butterfly pea tea really does turn from violet to pink with lemon, so the
  whale does too.
- **The same world after you sit down**: ordering, tracking and the staff screen use the same pen, paper and voice,
  so nothing feels bolted on.

---

## Visual Showcase

### The Website

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/story.png" alt="A flat white stain wearing a drawn bobble hat and round glasses, beside the words: We were looking for a cloth. Somebody found a pen." width="100%">
      <br><sub><b>The story.</b> Scrolling spreads the first stain and draws the first face, so the reader does the drawing.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/visit.png" alt="The heading Come and spill something beside a clock whose rim is a coffee ring with a gap at the bottom left" width="100%">
      <br><sub><b>Find us.</b> A clock showing the real time. The gap in the ring is when the café is closed.</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/tables.png" alt="Pick your wobble: white line drawings of six tables on solid ballpoint blue" width="100%">
  <br>
  <sub><b>Pick your wobble.</b> The palette turns inside out. Each table rocks in its own way when touched.</sub>
</p>

### The Menu

<p align="center">
  <img src="docs/screenshots/regulars.png" alt="Nine drinks as characters: a frantic espresso, a kind flat white, a cappuccino with foam hair, cold brew in sunglasses, a sleeping decaf, a meditating matcha, a pink hibiscus octopus, a violet pea fizz whale and a golden milk lion" width="85%">
  <br>
  <sub><b>The regulars.</b> Every colour is mixed the way the drink would stain paper. They blink, look at the pointer and talk back.</sub>
</p>

### Ordering at the Table

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/screenshots/order-menu.png" alt="Phone screen for table 3 with five characters standing on a small table above the See your order button" width="100%">
      <br><sub><b>The tray.</b> What you add drops onto a table that rocks under the weight.</sub>
    </td>
    <td width="33%" valign="top">
      <img src="docs/screenshots/order-item.png" alt="The butterfly pea fizz whale turned pink because lemon is squeezed in" width="100%">
      <br><sub><b>Choices you can see.</b> Squeeze the lemon in and the whale turns pink.</sub>
    </td>
    <td width="33%" valign="top">
      <img src="docs/screenshots/order-walk.gif" alt="Four drinks begin as pen outlines, fill with colour, walk past other tables and climb onto table 3" width="100%">
      <br><sub><b>The tracker.</b> Only a sketch, being poured, on its way, on your table.</sub>
    </td>
  </tr>
</table>

### The Bar

<p align="center">
  <img src="docs/screenshots/bar.png" alt="Staff screen with orders in four columns: New, Making, To carry and To pay" width="100%">
  <br>
  <sub><b>For staff.</b> The same pen, with the jokes turned down: big targets, clear columns, live orders and guest notes that stand out. The orders shown are made up.</sub>
</p>

---

## Design System

### 1. Colour

Two flat colours carry the interface. Everything else is a drink.

| Role | Value | Used for |
|---|---|---|
| **Ballpoint** | ![#2340C9](https://img.shields.io/badge/%232340C9-2340C9?style=flat-square) | Text, lines, buttons, and the full-bleed tables section |
| **Paper** | ![#F8F8F5](https://img.shields.io/badge/%23F8F8F5-F8F8F5?style=flat-square) | Background, and text on blue. Contrast with ballpoint is 7.45:1 |

Drinks have no fixed hex value. Each one is stored as how strongly the liquid absorbs red, green and blue light, so a
thin edge comes out golden and a deep pool nearly black, as on real paper. Typical middle tones:

| Coffee | Matcha | Hibiscus | Pea fizz | With lemon | Golden milk | Hot chocolate |
|---|---|---|---|---|---|---|
| ![#AB743E](https://img.shields.io/badge/%23AB743E-AB743E?style=flat-square) | ![#8CB94A](https://img.shields.io/badge/%238CB94A-8CB94A?style=flat-square) | ![#E25D99](https://img.shields.io/badge/%23E25D99-E25D99?style=flat-square) | ![#936EC5](https://img.shields.io/badge/%23936EC5-936EC5?style=flat-square) | ![#DD6BB4](https://img.shields.io/badge/%23DD6BB4-DD6BB4?style=flat-square) | ![#EFB43D](https://img.shields.io/badge/%23EFB43D-EFB43D?style=flat-square) | ![#945D36](https://img.shields.io/badge/%23945D36-945D36?style=flat-square) |

### 2. Type

One typeface, [Shantell Sans](https://shantellsans.com/), used as a variable font. Body text stays calm. Headings turn
up its *informality* and *bounce* axes and change them three times in half a second, so big words shimmer like
hand-drawn animation. The name at the top isn't type at all: its seven letters are shapes, coloured in with a pen.

### 3. Motion

- **Physics first**: the table is a damped spring, each letter on it is a looser one, and the coffee in the glass stays
  level while the table doesn't. Coffee only leaves the glass if it really sloshes.
- **Drawn, not faded in**: a drawing has a measured length of ink, and appears at the speed of a pen.
- **Alive when still**: lines are redrawn a few times a second with small differences, the way animators "boil" a line.
- **Off when asked**: with *reduce motion* turned on, everything appears finished and holds still.

### 4. Voice

Short, dry and kind. Buttons say what they do ("Lean on the table"), the status texts tell the story ("Walking to your
table, slowly, because of the tables"), and prices, allergens and errors are always said plainly.

### 5. Accessibility & Responsiveness

- Real headings, lists and buttons underneath the drawings, a skip link, visible focus and spoken status updates.
- Works with a keyboard, and focus stays in place while an order is edited.
- Checked at 320, 390, 768, 1024, 1280 and 1440 px without sideways scrolling.
- Without WebGL, stains fall back to a simpler painted version and everything still works.

---

## How It Is Drawn

| Piece | File | How it works |
|---|---|---|
| **Stains** | [`src/stain.ts`](src/stain.ts) | Overlapping circles are melted into one outline, and layered noise pulls the edge about the way paper does. Colour gathers at the rim while it "dries", with faint older shorelines inside. One hidden WebGL canvas paints every stain |
| **Pen** | [`src/ink.ts`](src/ink.ts) | Lines are smoothed, then wander and change weight along their length. It also does scribbled shading, and can measure a drawing before drawing it |
| **Characters** | [`src/cast.ts`](src/cast.ts) | Eyes, mouths, hats, arms and shoes are parts that find the edge of the stain they sit on, so limbs always start in the right place |
| **New spills** | [`src/cast.ts`](src/cast.ts) | `spill(seed)` picks the shape, one to three eyes, five mouths, eleven hats, five kinds of feet and one of 168 names. The same seed always gives the same character |
| **Opening scene** | [`src/hero.ts`](src/hero.ts) | Table, letters, glass and flying drops, simulated and drawn on one canvas |
| **Small figures** | [`src/figure.ts`](src/figure.ts) | The tray and the tracker: outlines that fill with colour as a drink is poured, then walk |

The home page loads about 23 kB of JavaScript (gzipped) plus the font. Scrolling stayed at 60 frames per second on the
Mac it was built on.

---

## System Architecture

```text
+-------------------------------------------------------------------------------+
|                  THE PEN AND THE STAIN (shared by every page)                 |
|                                                                               |
|  stain.ts   WebGL shader: spreads, pools and dries a coffee stain             |
|  ink.ts     Canvas 2D ballpoint: wandering, uneven, never quite still         |
|  cast.ts    14 characters, plus spill(seed), which invents new ones           |
|  menu.ts    the one list of drinks, prices, options, allergens and tables     |
+-------------------------------------------------------------------------------+
        |                          |                          |
        v                          v                          v
+-------------------------------------------------------------------------------+
|                   BROWSER (three small pages, no framework)                   |
|                                                                               |
|  /            website      wobbly hero, story, menu, tables, clock            |
|  /t/<code>    ordering     one table, one tray                                |
|  /o/<id>      tracker      sketched, poured, walking, on the table            |
|  /bar         staff        orders, stock, printable QR codes                  |
+-------------------------------------------------------------------------------+
        |  fetch: order, status, stock              ^  Server-Sent Events: live
        v                                           |
+-------------------------------------------------------------------------------+
|                      SERVER (Express 5, one Node process)                     |
|                                                                               |
|  - Prices come only from menu.ts     - Same order sent twice = one order      |
|  - Rate limits per IP                - 12 h staff session, HttpOnly cookie    |
+-------------------------------------------------------------------------------+
                                   |
                                   v
+-------------------------------------------------------------------------------+
|                         SQLITE (node:sqlite, one file)                        |
|                                                                               |
|  orders, table codes, sold-out items, staff sessions                          |
+-------------------------------------------------------------------------------+
```

---

## Tech Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Language** | TypeScript | 7.1 | Shared by the pages and the server, no UI framework |
| **Graphics** | WebGL / Canvas 2D | built in | Stains / pen, characters, furniture |
| **Type** | Shantell Sans Variable | 5.3 | Self-hosted through Fontsource |
| **Build** | Vite | 8.4 | Three-page site and development server |
| **Server** | Node.js / Express | 24+ / 5.3 | API, live updates and the built site in one process |
| **Database** | SQLite (`node:sqlite`) | built in | Orders, table codes, sold-out items |
| **QR codes** | qrcode | 1.5 | Printable table codes, made in the browser |
| **Testing** | `node:test` | built in | Ordering rules and character generation |

---

## Project Structure

```text
Rickety/
├── index.html              # The website
├── table.html              # Ordering and tracking
├── bar.html                # Staff screen
├── src/
│   ├── stain.ts            # Coffee stain shader, with a fallback
│   ├── ink.ts              # Ballpoint pen
│   ├── cast.ts             # Characters, and spill(seed)
│   ├── doodle.ts           # One character on a page
│   ├── hero.ts             # The wobbly table at the top
│   ├── table.ts            # Lettering and furniture
│   ├── figure.ts           # Small characters: tray and tracker
│   ├── menu.ts             # Drinks, prices, options, allergens, tables
│   ├── main.ts             # Website
│   ├── order.ts            # Guest side
│   ├── bar.ts              # Staff side
│   ├── page.ts             # Helpers shared by the pages
│   ├── demo.ts             # The café without a server, for the live demo
│   └── *.css               # Shared base, then one file per page
├── server/                 # Express API, SQLite and price rules
├── vercel.json             # Live demo build and addresses
└── docs/screenshots/       # Pictures in this README
```

---

## API Reference

JSON in and out. Errors are `{ "error": "message" }`, written so they can be shown to a guest.

| Method & path | For | Returns |
|---|---|---|
| `GET /api/menu` | Website | The menu, and the table visitors can try |
| `GET /api/tables/:code` | Guest | Table number and menu |
| `POST /api/tables/:code/orders` | Guest | `{ id }`. Repeating the same `key` returns the same order |
| `GET /api/orders/:id/live` | Guest | Live stream of one order |
| `POST /api/bar/login`, `/logout` | Staff | Starts or ends a 12 hour session |
| `GET /api/bar/live` | Staff | Live stream of open orders and stock |
| `PATCH /api/bar/orders/:id` | Staff | Changes `status` or `paid` |
| `PATCH /api/bar/menu/:id` | Staff | Marks an item as sold out, or back |
| `GET /api/bar/tables` | Staff | Table codes |
| `POST /api/bar/tables/:number/renew` | Staff | New code for a table. The old one stops working |

---

## Local Development & Setup

### Prerequisites

* **Node.js** 24 or newer (built with 26.14). No separate database is needed.

### 1. Clone the Repository

```bash
git clone https://github.com/TakshakSinghania/Rickety.git
cd Rickety
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure the Environment (Optional)

```bash
cp .env.example .env
```

| Variable | Default | Purpose |
|---|---|---|
| `BAR_PASSWORD` | new one printed at every start | Password for `/bar` |
| `PORT` | `5190` | Port for the site and the API |
| `DB_FILE` | `rickety.db` | Where orders and table codes are kept |
| `TRUST_PROXY` | off | Set to `1` only behind a reverse proxy |

### 4. Start the Café

```bash
npm run dev
```

| Address | What you see |
|---|---|
| http://localhost:5190 | The website. **Order** opens table 3 |
| http://localhost:5190/bar | The staff screen, with the table codes |

### 5. Production Build

```bash
npm run build && npm start
```

This is the full version, with orders shared between every phone and the bar. The website alone also works as plain
static files from `dist/`, with the ordering buttons hidden.

> [!NOTE]
> The website links to table 3 so that visitors can try ordering. A real café should remove `DEMO_TABLE` from
> `src/menu.ts`, print its QR codes from its public address, and keep `rickety.db`, which holds the table codes.

---

## Deployment

The [live demo](https://rickety.vercel.app) runs on Vercel as static files, and every push to `main` updates it. There is no server behind
it: [`vercel.json`](vercel.json) builds with `VITE_DEMO=1`, which swaps the API for [`src/demo.ts`](src/demo.ts).

| | Live demo | Full version |
|---|---|---|
| **Orders** | Stay in the visitor's own browser | Shared, saved in SQLite |
| **Progress** | Drinks are made and carried by themselves | Staff move each order along |
| **Staff screen** | [Open to anyone](https://rickety.vercel.app/bar), with sample orders | Behind a password |
| **Hosting** | Any static host | One Node.js server with a disk that keeps its files |

---

## Automated Testing

```bash
npm test
```

| Suite | Tests | What it covers |
|---|---:|---|
| **Ordering** | 7 | Prices taken from the menu, repeated orders, bad orders, staff password, live updates, unpaid orders, sold-out items and renewed table codes |
| **Characters** | 3 | Random spills can always hold a face and stand on the ground, seeds repeat exactly, and every menu item has a character |
| **Live demo** | 2 | The browser-only version uses the same prices, takes an order once, moves it along, and refuses sold-out items |

---

## Limitations

- The café, its address, menu and prices are invented.
- Nothing is paid online. Guests pay at the bar, and staff mark the order as paid.
- Staff can't cancel an order yet.
- Checked in Chrome at phone, tablet and desktop sizes, and in Safari's engine (WebKit) at phone and desktop sizes. Not
  yet tried on a real phone.
- In the live demo, an order placed on one device doesn't appear on another.
- Built for one café on one server: rate limits and live updates are kept in that process.

---

## License & Authorship

No open-source license has been added to this repository yet. Shantell Sans is used under the SIL Open Font License.

Designed and engineered by **Takshak Singhania**.

# Printer Card for PrusaLink

*Unofficial community project. Works with PrusaLink; optional MMU and nozzle data from Prusa Connect (on-premise).*

[![HACS Default](https://img.shields.io/badge/HACS-Default-41BDF5.svg)](https://github.com/hacs/default)
[![GitHub release](https://img.shields.io/github/v/release/artech-lab/prusalink-printer-card)](https://github.com/artech-lab/prusalink-printer-card/releases)
[![Validate](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml/badge.svg)](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](LICENSE)

**English** | [Italiano](README.it.md)

> Unofficial community project. Not affiliated with, endorsed, sponsored or supported by Prusa Research a.s.

A Home Assistant dashboard card for 3D printers connected through the core
[PrusaLink integration](https://www.home-assistant.io/integrations/prusalink/): live camera and job preview,
progress, material slots, temperature charts, nozzle, details and job controls in one card. Add it and it
finds your printer by itself: no helpers, no YAML, no restarts.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/full.png" alt="The card with demo data while printing: live camera, job preview, materials, temperatures, nozzle, details and job buttons, dark theme" width="430">

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/preview.png" alt="The card with demo data in three states: printing with a live camera, paused with the job preview in Italian and light theme, idle" width="760">

<sub>Screenshots made with demo data.</sub>

## Features

- **Zero configuration**: the printer and all of its PrusaLink entities are found automatically, in any
  language and even if you renamed the entity ids. With several printers, pick one in the editor.
- **Media**: an optional live camera on top and the PrusaLink job preview below while a job runs, shown with
  the proportions of the thumbnail.
- **Progress at a glance**: status pill, percentage, progress bar, file name, start time, **remaining time**
  and **estimated end**, updated every few seconds.
- **Sections**, in this order, each with its own heading:
  - **Materials** (optional): one block per slot of a multi-material unit / filament changer;
  - **Temperatures**: nozzle and bed charts with current and target values from the recorder history;
  - **Nozzle** (optional): diameter, hardened tip, high flow;
  - **Details**: remaining time, estimated end, material, print speed, fans (spinning with the fan speed),
    nozzle diameter and an optional energy sensor.
- **Job controls**: Pause, Resume, Continue (after an attention prompt) and Cancel, with a confirmation tap
  before cancelling.
- **English, Italian and German**, following the language, number and time format of your Home Assistant profile.
- **Native look**: theme colours, light and dark mode, sections layout, keyboard accessible, a visual editor
  for every option.

## Requirements

- Home Assistant 2024.8 or newer.
- **Required**: a printer added with the core Home Assistant **PrusaLink** integration. Any printer supported
  by that integration should work; the card has been tested on a single printer.
- **Optional**: the [Prusa Connect (on-premise)](#prusa-connect-on-premise) custom integration, for the
  Materials and Nozzle sections (PrusaLink does not provide these data). Without it the card works, without
  those two sections.

## Installation

### HACS (recommended)

[![Open your Home Assistant instance and open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=artech-lab&repository=prusalink-printer-card&category=plugin)

1. Click the button above, or open HACS and search for **Printer Card for PrusaLink** (no custom
   repository needed: the card is in the HACS default store).
2. Download it.
3. Reload the browser (or restart the companion app).

From Home Assistant 2026.11, HACS is built in as the **Marketplace**: the steps are the same.
HACS registers the dashboard resource automatically. If your dashboards are in YAML mode, add
`/hacsfiles/prusalink-printer-card/prusalink-printer-card.js` as a resource of type `module`.

### Manual

1. Download `prusalink-printer-card.js` from the [latest release](https://github.com/artech-lab/prusalink-printer-card/releases/latest).
2. Copy it to `/config/www/prusalink-printer-card.js`.
3. Settings > Dashboards > ⋮ > **Resources** > Add resource: URL `/local/prusalink-printer-card.js`, type **JavaScript module**.
4. Reload the browser.

The card type stays `custom:prusalink-printer-card` and the file name `prusalink-printer-card.js`: existing
dashboards keep working.

## Usage

Edit a dashboard, add a card and pick **Printer Card for PrusaLink**, or paste:

```yaml
type: custom:prusalink-printer-card
```

That is all. PrusaLink has no live camera of its own: if you have a camera pointed at the printer (ESPHome,
a generic camera...), choose it as **Live camera** in the editor. Without it the card shows the job preview
while printing.

Below the header the card shows its sections in this order: **Materials**, **Temperatures**, **Nozzle**,
**Details**, then the job buttons. A section without data is hidden, and a thin divider separates two
visible sections. The percentage is shown in the header and in the progress bar, never over the image.

Tap the image, the header, a chart or a tile to open the more-info dialog of that entity.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/paused-light-it.png" alt="Paused job with the job preview, light theme, Italian, demo data" width="380">

## Configuration

Every option is available in the visual editor. All of them are optional.

| Option | Default | Description |
| --- | --- | --- |
| `device` | first PrusaLink printer | The printer (device) to show |
| `name` | device name | Card title |
| `subtitle` | device model | Text before the status; `""` hides it |
| `camera_entity` | – | Live camera shown above the job preview |
| `energy_entity` | – | Energy sensor shown as a tile (for example a smart plug's "energy today") |
| `hours_to_show` | `3` | Hours of history in the temperature charts (1-24) |
| `show_media` | `true` | Show the camera / job preview area |
| `show_charts` | `true` | Show the Temperatures section |
| `show_details` | `true` | Show the Details section |
| `show_actions` | `true` | Show the job buttons |
| `show_materials` | `true` | Show the Materials section (only when at least one slot is configured) |
| `materials_open` | `true` | Materials section open when the card opens; `false` shows only its heading with the material in use |
| `feeder_entity` | – | Feeder (filament loading) operation sensor, see [Materials / MMU slots](#materials--mmu-slots) |
| `materials` | – | List of slots, see [Materials / MMU slots](#materials--mmu-slots) |
| `show_nozzle` | `true` | Show the Nozzle section (only when at least one of its entities is set) |
| `nozzle_open` | `true` | Nozzle section open when the card opens; `false` shows only its heading with the diameter |
| `nozzle_diameter_entity` | PrusaLink sensor | Nozzle diameter; when set it is also shown in the [Nozzle](#nozzle) section |
| `nozzle_hardened_entity` | – | Hardened nozzle binary sensor, see [Nozzle](#nozzle) |
| `nozzle_high_flow_entity` | – | High-flow nozzle binary sensor, see [Nozzle](#nozzle) |

Advanced: any PrusaLink entity can be overridden with `<name>_entity`, where `<name>` is one of `status`,
`progress`, `file`, `material`, `speed`, `start`, `finish`, `nozzle`, `nozzle_target`, `bed`,
`bed_target`, `fan_print`, `fan_hotend`, `nozzle_diameter`, `preview`, `pause`, `resume`, `continue`,
`cancel`. This is normally not needed. In the editor the nozzle diameter is in the **Nozzle** panel. A
complete example is in [`examples/full.yaml`](examples/full.yaml).

## Materials / MMU slots

With a multi-material unit / filament changer, the card can show a section with one block per slot: the slot
name, a spool icon coloured by state, the material and the state written below it.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/materials.png" alt="Materials section with five slots, slot 2 in use, dark theme, demo data" width="380">
<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/materials-light.png" alt="Materials section with slot 2 loading and slot 5 unavailable, light theme, Italian, demo data" width="380">

> **The slot entities are chosen by hand.** PrusaLink does not report the slots, so the card cannot find
> them by itself: pick them in the editor under **Materials (MMU slots)**. Today they usually come from the
> [Prusa Connect (on-premise)](#prusa-connect-on-premise) custom integration, where every slot has a
> `sensor.<printer>_slot_<n>_material` and a `binary_sensor.<printer>_slot_<n>_active` entity. When you pick
> a material sensor named like that, the editor proposes the matching "active" sensor if it exists.

| Slot option | Required | Description |
| --- | --- | --- |
| `material_entity` | yes | Sensor with the material of the slot (`PLA`, `PETG`...). Slots without it are ignored |
| `active_entity` | no | Binary sensor that is `on` while the slot is in use |
| `name` | no | Name shown as "Slot <name>"; default: the position in the list (1, 2, 3...) |

```yaml
type: custom:prusalink-printer-card
show_materials: true
feeder_entity: sensor.printer_feeder_operation   # optional
materials:
  - material_entity: sensor.printer_slot_1_material
    active_entity: binary_sensor.printer_slot_1_active
  - material_entity: sensor.printer_slot_2_material
    active_entity: binary_sensor.printer_slot_2_active
    name: "2"
```

The state of a slot, from the highest priority:

| State | When | Colour |
| --- | --- | --- |
| Error | the slot is in use and the printer is in `error` or `attention` | theme error colour |
| Loading | the slot is in use and `feeder_entity` has a value | theme warning colour |
| In use | `active_entity` is `on` | theme success colour |
| Ready | the slot has a material | theme info colour |
| Empty | the material is empty or `unknown` (dashed ring around the icon) | theme disabled colour |
| Unavailable | the material entity is unavailable or does not exist (faded) | theme disabled colour |

The heading counts the slots holding a material (Ready, In use, Loading, Error). Up to five slots fit in a
row, more wrap to the next one; below 360 px of width the row shows three. Tap a slot to open its material
entity. While the Materials section is shown, the PrusaLink **Material** tile is left out of the Details;
without the section the tile stays.

Tap the heading to close or open the section: while closed it shows only the material in use, or "None in
use". `materials_open: false` starts with the section closed; a tap lasts while the card stays loaded.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/collapsed.png" alt="Materials and Nozzle sections closed: the headings show PLA and 0.4 mm, dark theme, demo data" width="380">

## Nozzle

A single tile answers three questions: how large the hole is, what the tip is made of and which flow it
supports. It has one column for each entity you set, in this order: **Diameter** (value and a scale of
0.25 / 0.4 / 0.6 / 0.8 mm with the nearest size highlighted), **Tip** (Hardened, "CF / GF ok", or
Standard, "No abrasives") and **Flow** (High-flow or Standard). It is as compact as the detail tiles.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/nozzle.png" alt="Nozzle section: 0.4 mm, hardened, standard flow, dark theme, demo data" width="380">
<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/nozzle-light.png" alt="Nozzle section: 0,4 mm, hardened, standard flow, light theme, Italian, demo data" width="380">

> **The entities are chosen by hand**, in the editor under **Nozzle**: the section never looks for them.
> PrusaLink reports only the diameter; the hardened and high-flow sensors usually come from the
> [Prusa Connect (on-premise)](#prusa-connect-on-premise) custom integration, where a tool has
> `sensor.<printer>_tool_1_nozzle_diameter`, `binary_sensor.<printer>_tool_1_hardened_nozzle` and
> `binary_sensor.<printer>_tool_1_high_flow_nozzle`: when you pick one of them, the editor proposes the
> other two if they exist.

```yaml
type: custom:prusalink-printer-card
show_nozzle: true
nozzle_diameter_entity: sensor.printer_tool_1_nozzle_diameter
nozzle_hardened_entity: binary_sensor.printer_tool_1_hardened_nozzle
nozzle_high_flow_entity: binary_sensor.printer_tool_1_high_flow_nozzle
```

- The diameter follows the number format of your profile (`0,4 mm` in Italian) and the unit of the entity.
- `on` and `off` are shown as Hardened / Standard and High-flow / Standard. A sensor that is `unknown` or
  `unavailable` shows "—", faded: it is never shown as "no".
- When the section shows the diameter, the **Nozzle Ø** tile of the details is hidden to avoid a duplicate.
- Below 340 px of width the columns are stacked. Tap a column to open its entity.
- Tap the heading to close or open the section: while closed it shows only the diameter. `nozzle_open: false`
  starts with the section closed.

## Prusa Connect (on-premise)

The Materials and Nozzle sections need data that PrusaLink does not provide: the MMU slots and the
properties of the nozzle. Today these data are available in Home Assistant through
[Prusa Connect (on-premise)](https://github.com/prusa3d/prusa-connect-homeassistant), which is:

- a **separate custom integration**, installed on its own; it is not part of this project and not included
  with it;
- **not the Prusa Connect cloud service**: this card never connects to any cloud, it only reads entities
  that already exist in your Home Assistant.

The two projects are independent. The entity names shown in this README are examples and can change with
new versions of that integration: pick the entities in the editor rather than copying the names. Entities
from any other integration with the same data work as well.

## How the printer is found

The card reads Home Assistant's entity registry, keeps the entities created by the PrusaLink integration
for the selected device and recognises each of them by its translation key (for example
`nozzle_temperature`), which is the same in every language and does not change when you rename an entity.
Entities you disabled are ignored and the related tiles are hidden. The Materials and Nozzle entities are
never searched: they are only those you choose.

## Languages

The card follows the language of your Home Assistant user profile: English, Italian and German are
included, any other language falls back to English. To add one, copy the `en` block of `PPC_I18N` in
[`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js), translate the strings (write accented letters and
symbols as they are, no escapes needed: the file is UTF-8) and open a pull request: the unit tests check that
every key and placeholder is present.

## Troubleshooting

- **"Custom element doesn't exist: prusalink-printer-card"**: the resource is missing or cached. Check
  Settings > Dashboards > Resources, then reload the page clearing the cache.
- **"No PrusaLink printer found"**: add the printer with the PrusaLink integration, or pick it in the editor.
  The automatic discovery works only with the PrusaLink integration. Entities from other integrations (for
  example Prusa Connect on-premise) can be chosen by hand in the Materials and Nozzle sections.
- **The wrong printer is shown**: with several printers, choose the right one in the **Printer** field.
- **Pause or Cancel are greyed out**: the button entity is unavailable, usually because the printer is
  offline or the job state changed; they come back by themselves.
- **The nozzle section is missing**: it appears only when at least one of `nozzle_diameter_entity`,
  `nozzle_hardened_entity` and `nozzle_high_flow_entity` is set and `show_nozzle` is not `false`. The
  diameter found automatically on the PrusaLink printer is not enough: pick it in the **Nozzle** panel.
- **The materials section is missing**: it appears only when at least one slot has a `material_entity`
  and `show_materials` is not `false`.
- **No image**: PrusaLink only provides the job preview while a job is active; add a **Live camera** for a
  permanent image.
- If you previously installed the card by hand, remove that copy from Settings > Dashboards > Resources so
  that only the HACS resource remains. With two copies the browser console shows a warning starting with
  `PRUSALINK-PRINTER-CARD`.

## Support

Support: open an [issue](https://github.com/artech-lab/prusalink-printer-card/issues) in this repository.
Please do not contact Prusa support about this card.

## Development

The card is a single dependency-free file, [`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js),
with no build step.

```bash
npm test             # unit tests of discovery, sections, formatting, charts, translations and a personal-data check (Node 20+)
npm install && npx playwright install chromium   # once, for the command below
npm run test:e2e     # browser tests with a simulated Home Assistant
```

## Disclaimer

Prusa, Original Prusa, PrusaLink, Prusa Connect, CORE One and MMU3 are trademarks of Prusa Research a.s.
They are used here only to describe compatibility. This project is not affiliated with, endorsed, sponsored
or supported by Prusa Research. Cancelling a print cannot be undone: the card always asks for a
confirmation first.

## License

Copyright © 2026 The prusalink-printer-card contributors. Released under the
[GNU General Public License v3.0 or later](LICENSE).

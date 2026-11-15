# PrusaLink Printer Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
[![GitHub release](https://img.shields.io/github/v/release/artech-lab/prusalink-printer-card)](https://github.com/artech-lab/prusalink-printer-card/releases)
[![Validate](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml/badge.svg)](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](LICENSE)

**English** | [Italiano](README.it.md)

A Home Assistant dashboard card for 3D printers connected through the
[PrusaLink integration](https://www.home-assistant.io/integrations/prusalink/): live camera and job preview,
progress, remaining time, temperature charts, fans and job controls in one card. Add it and it finds your
printer by itself: no helpers, no YAML, no restarts.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/preview.png" alt="The card with demo data: printing with a live camera, paused with the job preview, idle" width="760">

<sub>Screenshots made with demo data.</sub>

## Features

- **Zero configuration**: the printer and all of its entities are found automatically, in any language and
  even if you renamed the entity ids. With several printers, pick one in the editor.
- **Media**: an optional live camera on top and the PrusaLink job preview below while a job runs.
- **Progress at a glance**: status pill, percentage, progress bar, file name, start time, **remaining time**
  and **estimated end**, updated every few seconds.
- **Temperature charts** for nozzle and bed, with current and target values from the recorder history.
- **Details**: material, print speed, print and hotend fans (spinning with the fan speed), nozzle diameter
  and an optional energy sensor.
- **Job controls**: Pause, Resume, Continue (after an attention prompt) and Cancel, with a confirmation tap
  before cancelling.
- **English and Italian**, following the language, number and time format of your Home Assistant profile.
- **Native look**: theme colours, light and dark mode, sections layout, keyboard accessible, a visual editor
  for every option.

## Requirements

- Home Assistant 2024.8 or newer.
- A printer added with the core **PrusaLink** integration (Prusa MK4/MK4S, MK3.9/MK3.5, MINI, XL,
  Core One and other printers running PrusaLink).

## Installation

### HACS (recommended)

[![Open your Home Assistant instance and open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=artech-lab&repository=prusalink-printer-card&category=plugin)

1. Click the button above, or in HACS open the menu (⋮) > **Custom repositories** and add
   `https://github.com/artech-lab/prusalink-printer-card` with type **Dashboard**.
2. Download **PrusaLink Printer Card**.
3. Reload the browser (or restart the companion app).

From Home Assistant 2026.11, HACS is built in as the **Marketplace**: the steps are the same.
HACS registers the dashboard resource automatically. If your dashboards are in YAML mode, add
`/hacsfiles/prusalink-printer-card/prusalink-printer-card.js` as a resource of type `module`.

### Manual

1. Download `prusalink-printer-card.js` from the [latest release](https://github.com/artech-lab/prusalink-printer-card/releases/latest).
2. Copy it to `/config/www/prusalink-printer-card.js`.
3. Settings > Dashboards > ⋮ > **Resources** > Add resource: URL `/local/prusalink-printer-card.js`, type **JavaScript module**.
4. Reload the browser.

## Usage

Edit a dashboard, add a card and pick **PrusaLink Printer Card**, or paste:

```yaml
type: custom:prusalink-printer-card
```

That is all. PrusaLink has no live camera of its own: if you have a camera pointed at the printer (ESPHome,
Prusa Connect, a generic camera...), choose it as **Live camera** in the editor. Without it the card shows
the job preview while printing.

Tap the image, the header, a chart or a tile to open the more-info dialog of that entity.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/paused-light-it.png" alt="Paused job, light theme, Italian" width="380">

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
| `show_charts` | `true` | Show the temperature charts |
| `show_details` | `true` | Show the detail tiles |
| `show_actions` | `true` | Show the job buttons |

Advanced: any PrusaLink entity can be overridden with `<name>_entity`, where `<name>` is one of `status`,
`progress`, `file`, `material`, `speed`, `start`, `finish`, `nozzle`, `nozzle_target`, `bed`,
`bed_target`, `fan_print`, `fan_hotend`, `nozzle_diameter`, `preview`, `pause`, `resume`, `continue`,
`cancel`. This is normally not needed. A complete example is in [`examples/full.yaml`](examples/full.yaml).

## How the printer is found

The card reads Home Assistant's entity registry, keeps the entities created by the PrusaLink integration
for the selected device and recognises each of them by its translation key (for example
`nozzle_temperature`), which is the same in every language and does not change when you rename an entity.
Entities you disabled are ignored and the related tiles are hidden.

## Languages

The card follows the language of your Home Assistant user profile: English and Italian are included, any
other language falls back to English. To add one, copy the `en` block of `PPC_I18N` in
[`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js), translate the strings and open a pull
request: the unit tests check that every key and placeholder is present.

## Troubleshooting

- **"Custom element doesn't exist: prusalink-printer-card"**: the resource is missing or cached. Check
  Settings > Dashboards > Resources, then reload the page clearing the cache.
- **"No PrusaLink printer found"**: add the printer with the PrusaLink integration, or pick it in the editor.
  The card does not support OctoPrint or Prusa Connect entities.
- **The wrong printer is shown**: with several printers, choose the right one in the **Printer** field.
- **Pause or Cancel are greyed out**: the button entity is unavailable, usually because the printer is
  offline or the job state changed; they come back by themselves.
- **No image**: PrusaLink only provides the job preview while a job is active; add a **Live camera** for a
  permanent image.
- If you previously installed the card by hand, remove that copy from Settings > Dashboards > Resources so
  that only the HACS resource remains. With two copies the browser console shows a warning starting with
  `PRUSALINK-PRINTER-CARD`.

## Development

The card is a single dependency-free file, [`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js),
with no build step.

```bash
npm test             # unit tests of discovery, formatting, charts and translations (Node 20+)
npm install && npx playwright install chromium   # once, for the two commands below
npm run test:e2e     # browser tests with a simulated Home Assistant
npm run screenshots  # regenerates the images in images/ with demo data
```

The project includes a [`CLAUDE.md`](CLAUDE.md) guide and slash commands for
[Claude Code](https://claude.com/claude-code) (`/publish`, `/release`).

## Disclaimer

This is a community project, not affiliated with or endorsed by Prusa Research. Prusa and PrusaLink are
trademarks of their respective owners. Cancelling a print cannot be undone: the card always asks for a
confirmation first.

## License

Copyright © 2026 The prusalink-printer-card contributors. Released under the
[GNU General Public License v3.0 or later](LICENSE).

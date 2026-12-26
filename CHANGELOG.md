# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.3.0] - 2026-12-26

### Added

- The Materials and Nozzle sections open and close with a tap on their heading (or Enter / Space). While
  closed, the heading shows a live summary: the material in use with its spool icon coloured by state, or
  the nozzle diameter. The choice lasts while the card stays loaded and is not saved.
- Options `materials_open` and `nozzle_open` (both `true` by default): whether the section is open when the
  card opens. Both are in the visual editor.

### Fixed

- After a language or configuration change on a loaded card, a click was handled more than once: a job
  button was pressed twice and **Cancel** skipped its confirmation.
- The card size used by the masonry layout failed with `nozzle_diameter_entity` set.

## [1.2.0] - 2026-12-12

### Added

- German translation of the card and of the visual editor, contributed by @xshrekx in #1.

### Changed

- The card source is now UTF-8: translations no longer need `\uXXXX` escapes. CI checks the encoding
  and rejects invisible or bidirectional control characters.
- Material slots and nozzle columns have no border any more and use the same background and rounded
  corners as the detail tiles; the nozzle columns are now separate tiles. An empty slot is shown by a
  dashed ring around its icon.

## [1.1.0] - 2026-12-12

### Added

- Materials section for filament changers (MMU): one block per slot with the slot name, a spool icon
  coloured by state, the material and the state (in use, ready, empty, loading, error, unavailable), plus
  a "N of T slots loaded" count. Up to five slots per row, three on narrow cards.
- Options `show_materials`, `feeder_entity` and `materials` (`material_entity`, `active_entity`, `name`),
  all editable in a new **Materials (MMU slots)** section of the visual editor with add, remove and
  reorder buttons. The slot entities are chosen by hand; the editor proposes the matching
  `binary_sensor.<base>_slot_<n>_active` when it exists.
- Nozzle section: one tile with up to three columns, Diameter (with a 0.25 / 0.4 / 0.6 / 0.8 mm scale),
  Tip (hardened or standard) and Flow (high-flow or standard). Unknown values are shown as "—", never as
  "no". Columns are stacked on narrow cards.
- Options `show_nozzle`, `nozzle_hardened_entity` and `nozzle_high_flow_entity`, chosen by hand in a new
  **Nozzle** panel of the editor together with `nozzle_diameter_entity`; picking one of the
  `..._tool_<n>_...` entities proposes the other two when they exist.

- A personal-data check in the unit tests: tracked files must not contain serial-like entity ids, local
  user paths, private addresses or e-mail addresses, and images must carry no metadata.

### Changed

- The card is grouped into sections with the same heading and spacing, in this order: Materials,
  Temperatures, Nozzle, Details, then the job buttons. A divider is drawn only between two visible sections;
  `show_charts` and `show_details` hide the whole section, heading included.
- The nozzle section is as compact as the detail tiles.
- The nozzle diameter tile of the details is hidden while the nozzle section shows the diameter.
- The PrusaLink material tile of the details is hidden while the materials section is shown.
- The job preview takes the proportions of its thumbnail (between 4 / 5 and 21 / 9), without black bands;
  the "Preview" label always sits at the top right.
- The percentage is no longer drawn over the image: it stays in the header and in the progress bar.
- In the visual editor the nozzle diameter override moved from the advanced entities to the **Nozzle** panel.
- Renamed the display name to **Printer Card for PrusaLink** (tag `custom:prusalink-printer-card` and file
  name unchanged), with a description that marks the card as an unofficial community project.
- Documented Prusa Connect (on-premise) as an optional, separate source for MMU and nozzle data; the card
  never connects to any cloud service.
- Neutral console banner colour and neutral demo printer ("FDM printer"); trademarks are used only to
  describe compatibility.
- Updated the screenshots (neutral demo printer, no metadata in the images), with a new full-card image.

## [1.0.0] - 2026-11-15

First public release.

### Added

- Card for 3D printers connected through the PrusaLink integration: status, progress bar, file name,
  remaining time and estimated end, material, print speed, fans, nozzle diameter.
- Automatic discovery of the printer and of every PrusaLink entity through the entity registry, independent
  of the language and of renamed entity ids; a device picker for setups with more than one printer and
  optional per-entity overrides.
- Media area: optional live camera above, PrusaLink job preview below while a job is active, a placeholder
  when no image is available.
- Nozzle and bed charts with current and target temperature from the recorder history
  (`hours_to_show`, default 3 hours).
- Pause, resume, continue and cancel buttons; cancel asks for a confirmation. A button that has never been
  pressed (state `unknown`) is enabled.
- Optional energy sensor tile.
- English and Italian localization of the card and of the visual editor; numbers, dates and times follow the
  Home Assistant profile.
- Native look: theme colours, light and dark mode, sections layout, keyboard accessible, reduced motion.
- Warning in the browser console when two copies of the card are loaded.
- Unit tests, browser end-to-end tests, HACS validation and release workflows.

[Unreleased]: https://github.com/artech-lab/prusalink-printer-card/compare/v1.3.0...HEAD
[1.3.0]: https://github.com/artech-lab/prusalink-printer-card/releases/tag/v1.3.0
[1.2.0]: https://github.com/artech-lab/prusalink-printer-card/releases/tag/v1.2.0
[1.1.0]: https://github.com/artech-lab/prusalink-printer-card/releases/tag/v1.1.0
[1.0.0]: https://github.com/artech-lab/prusalink-printer-card/releases/tag/v1.0.0

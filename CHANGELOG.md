# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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

[Unreleased]: https://github.com/artech-lab/prusalink-printer-card/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/artech-lab/prusalink-printer-card/releases/tag/v1.0.0

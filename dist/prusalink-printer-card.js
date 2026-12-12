/*
 * PrusaLink Printer Card for Home Assistant
 * https://github.com/artech-lab/prusalink-printer-card
 *
 * A dashboard card for 3D printers connected through the PrusaLink
 * integration: status, live camera and job preview, progress, remaining time
 * and estimated end, nozzle and bed temperature charts, fans, material and
 * pause / resume / continue / cancel buttons.
 *
 * Works out of the box: the card finds the PrusaLink printer and all of its
 * entities by itself, in any language. Every entity can still be overridden.
 *
 * Copyright (C) 2026 The prusalink-printer-card contributors
 *
 * This program is free software: you can redistribute it and/or modify it
 * under the terms of the GNU General Public License as published by the Free
 * Software Foundation, either version 3 of the License, or (at your option)
 * any later version. This program is distributed in the hope that it will be
 * useful, but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General
 * Public License for more details: <https://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * The source is plain ASCII: non-ASCII characters are written as \u escapes.
 */

const PPC_VERSION = "1.0.0";
const PPC_TAG = "prusalink-printer-card";
const PPC_EDITOR_TAG = PPC_TAG + "-editor";
const PPC_REPO_URL = "https://github.com/artech-lab/prusalink-printer-card";
const PPC_PLATFORM = "prusalink";
const PPC_DEG = "\u00b0";
const PPC_ARROW = "\u2192";
const PPC_DOT = "\u00b7";
const PPC_DASH = "\u2014";
const PPC_MEDIA_REFRESH = 5000;
const PPC_HISTORY_REFRESH = 60000;

const PPC_DEFAULTS = {
  hours_to_show: 3,
  show_media: true,
  show_charts: true,
  show_details: true,
  show_actions: true
};

/* Entities created by the PrusaLink integration, found through their
   translation key, which does not depend on the language or on renames. */
const PPC_ENTITIES = {
  status: ["sensor", "printer_state"],
  progress: ["sensor", "progress"],
  file: ["sensor", "filename"],
  material: ["sensor", "material"],
  speed: ["sensor", "print_speed"],
  start: ["sensor", "print_start"],
  finish: ["sensor", "print_finish"],
  nozzle: ["sensor", "nozzle_temperature"],
  nozzle_target: ["sensor", "nozzle_target_temperature"],
  bed: ["sensor", "heatbed_temperature"],
  bed_target: ["sensor", "heatbed_target_temperature"],
  fan_print: ["sensor", "fan_print"],
  fan_hotend: ["sensor", "fan_hotend"],
  nozzle_diameter: ["sensor", "nozzle_diameter"],
  preview: ["camera", "job_preview"],
  pause: ["button", "pause_job"],
  resume: ["button", "resume_job"],
  continue: ["button", "continue_job"],
  cancel: ["button", "cancel_job"]
};
/* Entities that do not belong to PrusaLink: optional, never discovered. */
const PPC_EXTRA_ENTITIES = ["camera", "energy"];

const PPC_STATES = {
  printing: ["var(--blue-color, #2196f3)", "mdi:printer-3d-nozzle"],
  paused: ["var(--orange-color, #ff9800)", "mdi:pause-circle-outline"],
  finished: ["var(--green-color, #4caf50)", "mdi:check-circle-outline"],
  idle: ["var(--grey-color, #9e9e9e)", "mdi:power-sleep"],
  ready: ["var(--cyan-color, #00bcd4)", "mdi:check"],
  busy: ["var(--amber-color, #ffc107)", "mdi:cog-outline"],
  stopped: ["var(--orange-color, #ff9800)", "mdi:stop-circle-outline"],
  error: ["var(--red-color, #f44336)", "mdi:alert-circle-outline"],
  attention: ["var(--red-color, #f44336)", "mdi:alert-outline"],
  unavailable: ["var(--disabled-text-color, #9e9e9e)", "mdi:lan-disconnect"],
  unknown: ["var(--disabled-text-color, #9e9e9e)", "mdi:help-circle-outline"]
};
const PPC_JOB_STATES = ["printing", "paused", "attention"];

/* ------------------------------------------------------------------ */
/* Localization                                                        */
/* ------------------------------------------------------------------ */

const PPC_I18N = {
  en: {
    state_printing: "Printing",
    state_paused: "Paused",
    state_finished: "Finished",
    state_idle: "Idle",
    state_ready: "Ready",
    state_busy: "Busy",
    state_stopped: "Stopped",
    state_error: "Error",
    state_attention: "Attention",
    state_unavailable: "Unavailable",
    state_unknown: "Unknown",
    started_at: "started at {time}",
    preview: "Preview",
    no_image: "No image available",
    nozzle: "Nozzle",
    bed: "Bed",
    current: "Current",
    target: "Target",
    remaining: "Remaining",
    finish: "Ends at",
    any_moment: "any moment",
    material: "Material",
    speed: "Speed",
    fan_print: "Print fan",
    fan_hotend: "Hotend fan",
    fan_off: "Off",
    nozzle_diameter: "Nozzle \u00d8",
    energy: "Energy",
    pause: "Pause",
    resume: "Resume",
    continue: "Continue",
    cancel: "Cancel",
    confirm: "Confirm?",
    dur_min: "{m} min",
    dur_hours: "{h}h {m}m",
    dur_days: "{d}d {h}h",
    not_found: "No PrusaLink printer found",
    not_found_hint: "Add the PrusaLink integration, or pick the printer in the card editor.",
    ed_device: "Printer",
    ed_name: "Name",
    ed_subtitle: "Subtitle",
    ed_camera_entity: "Live camera",
    ed_energy_entity: "Energy sensor",
    ed_hours_to_show: "Hours shown in the charts",
    ed_display: "Display",
    ed_show_media: "Camera and job preview",
    ed_show_charts: "Temperature charts",
    ed_show_details: "Details",
    ed_show_actions: "Action buttons",
    ed_entities: "Entities (advanced)",
    ed_entities_hint: "Leave empty to use the entities of the selected printer.",
    ed_status_entity: "Printer status",
    ed_progress_entity: "Progress",
    ed_file_entity: "File name",
    ed_material_entity: "Material",
    ed_speed_entity: "Print speed",
    ed_start_entity: "Print start",
    ed_finish_entity: "Print finish",
    ed_nozzle_entity: "Nozzle temperature",
    ed_nozzle_target_entity: "Nozzle target",
    ed_bed_entity: "Bed temperature",
    ed_bed_target_entity: "Bed target",
    ed_fan_print_entity: "Print fan",
    ed_fan_hotend_entity: "Hotend fan",
    ed_nozzle_diameter_entity: "Nozzle diameter",
    ed_preview_entity: "Job preview",
    ed_pause_entity: "Pause button",
    ed_resume_entity: "Resume button",
    ed_continue_entity: "Continue button",
    ed_cancel_entity: "Cancel button"
  },
  it: {
    state_printing: "In stampa",
    state_paused: "In pausa",
    state_finished: "Completata",
    state_idle: "Inattiva",
    state_ready: "Pronta",
    state_busy: "Occupata",
    state_stopped: "Interrotta",
    state_error: "Errore",
    state_attention: "Attenzione",
    state_unavailable: "Non disponibile",
    state_unknown: "Sconosciuto",
    started_at: "avviata alle {time}",
    preview: "Anteprima",
    no_image: "Nessuna immagine disponibile",
    nozzle: "Ugello",
    bed: "Piano",
    current: "Attuale",
    target: "Target",
    remaining: "Rimanente",
    finish: "Fine stimata",
    any_moment: "a momenti",
    material: "Materiale",
    speed: "Velocit\u00e0",
    fan_print: "Vent. stampa",
    fan_hotend: "Vent. hotend",
    fan_off: "Ferma",
    nozzle_diameter: "Ugello \u00d8",
    energy: "Energia",
    pause: "Pausa",
    resume: "Riprendi",
    continue: "Continua",
    cancel: "Annulla",
    confirm: "Confermi?",
    dur_min: "{m} min",
    dur_hours: "{h}h {m}m",
    dur_days: "{d}g {h}h",
    not_found: "Nessuna stampante PrusaLink trovata",
    not_found_hint: "Aggiungi l'integrazione PrusaLink o scegli la stampante nell'editor della card.",
    ed_device: "Stampante",
    ed_name: "Nome",
    ed_subtitle: "Sottotitolo",
    ed_camera_entity: "Camera live",
    ed_energy_entity: "Sensore energia",
    ed_hours_to_show: "Ore mostrate nei grafici",
    ed_display: "Visualizzazione",
    ed_show_media: "Camera e anteprima del lavoro",
    ed_show_charts: "Grafici delle temperature",
    ed_show_details: "Dettagli",
    ed_show_actions: "Pulsanti di azione",
    ed_entities: "Entit\u00e0 (avanzate)",
    ed_entities_hint: "Lascia vuoto per usare le entit\u00e0 della stampante selezionata.",
    ed_status_entity: "Stato della stampante",
    ed_progress_entity: "Progresso",
    ed_file_entity: "Nome del file",
    ed_material_entity: "Materiale",
    ed_speed_entity: "Velocit\u00e0 di stampa",
    ed_start_entity: "Inizio stampa",
    ed_finish_entity: "Fine stampa",
    ed_nozzle_entity: "Temperatura ugello",
    ed_nozzle_target_entity: "Target ugello",
    ed_bed_entity: "Temperatura piano",
    ed_bed_target_entity: "Target piano",
    ed_fan_print_entity: "Ventola di stampa",
    ed_fan_hotend_entity: "Ventola hotend",
    ed_nozzle_diameter_entity: "Diametro ugello",
    ed_preview_entity: "Anteprima del lavoro",
    ed_pause_entity: "Pulsante pausa",
    ed_resume_entity: "Pulsante riprendi",
    ed_continue_entity: "Pulsante continua",
    ed_cancel_entity: "Pulsante annulla"
  }
  de: {
    state_printing: "Druck",
    state_paused: "Pause",
    state_finished: "Abgeschlossen",
    state_idle: "Leerlauf",
    state_ready: "Bereit",
    state_busy: "beschäftigt",
    state_stopped: "angehalten",
    state_error: "Fehler",
    state_attention: "Achtung",
    state_unavailable: "nicht verfügbar",
    state_unknown: "unbekannt",
    started_at: "Druck begonnen {time}",
    preview: "Vorschau",
    no_image: "kein Bild",
    nozzle: "Düse",
    bed: "Bett",
    current: "aktuell",
    target: "Ziel",
    remaining: "verbleibend",
    finish: "Erwartetes Ende",
    any_moment: "jeden Moment",
    material: "Material",
    speed: "Geschwindigkeit",
    fan_print: "Drucklüfter",
    fan_hotend: "Extruderlüfter",
    fan_off: "Lüfter aus",
    nozzle_diameter: "Düsendurchmesser \u00d8",
    energy: "Energie",
    pause: "Pause",
    resume: "wiederaufnehmen",
    continue: "fortsetzen",
    cancel: "abbrechen",
    confirm: "bestätigen",
    dur_min: "{m} min",
    dur_hours: "{h}Std {m}m",
    dur_days: "{d}T {h}Std",
    not_found: "Es wurde kein PrusaLink Drucker gefunden",
    not_found_hint: "Füge die PrusaLink Integration hinzu oder wähle den Drucker im Karteneditor aus.",
    ed_device: "Stampante",
    ed_name: "Name",
    ed_subtitle: "Untertitel",
    ed_camera_entity: "Live Kamera",
    ed_energy_entity: "Energiesensor",
    ed_hours_to_show: "In den Diagrammen angezeigte Stunden",
    ed_display: "Anzeige",
    ed_show_media: "Kamera und Auftragsvorschau",
    ed_show_charts: "Temperaturdiagramme",
    ed_show_details: "Details",
    ed_show_actions: "Aktionsschaltflächen",
    ed_entities: "Einheiten (avanzate)",
    ed_entities_hint: "Lassen Sie das Feld leer, um die Entitäten des ausgewählten Druckers zu verwenden.",
    ed_status_entity: "Druckerstatus",
    ed_progress_entity: "Fortschritt",
    ed_file_entity: "Dateiname",
    ed_material_entity: "Material",
    ed_speed_entity: "Druckgeschwindigkeit",
    ed_start_entity: "Druckstart",
    ed_finish_entity: "Ende des Drucks",
    ed_nozzle_entity: "Düsentemperatur",
    ed_nozzle_target_entity: "Düsenziel",
    ed_bed_entity: "Betttemperatur",
    ed_bed_target_entity: "Bettziel",
    ed_fan_print_entity: "Drucklüfter",
    ed_fan_hotend_entity: "Extruderlüfter",
    ed_nozzle_diameter_entity: "Düsendurchmesser",
    ed_preview_entity: "Vorschau",
    ed_pause_entity: "Pause Taste",
    ed_resume_entity: "Autrag wiederaufnehmen Taste",
    ed_continue_entity: "Auftrag fortsetzen Taste",
    ed_cancel_entity: "Auftrag abbrechen Taste"
  }
};

function ppcLang(hass) {
  let raw = "";
  if (hass && hass.locale && hass.locale.language) raw = hass.locale.language;
  else if (hass && hass.language) raw = hass.language;
  else if (typeof navigator !== "undefined" && navigator.language) raw = navigator.language;
  const base = String(raw).toLowerCase().split(/[-_]/)[0];
  return PPC_I18N[base] ? base : "en";
}

/* BCP 47 locale used for numbers, dates and times. */
function ppcLocale(hass) {
  const raw = (hass && hass.locale && hass.locale.language) || (hass && hass.language) ||
    (typeof navigator !== "undefined" && navigator.language) || "en";
  return String(raw).replace("_", "-");
}

function ppcT(lang, key, vars) {
  const dict = PPC_I18N[lang] || PPC_I18N.en;
  let s = dict[key];
  if (s === undefined) s = PPC_I18N.en[key];
  if (s === undefined) return key;
  if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
  return s;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function ppcEsc(v) {
  return String(v).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
  });
}

function ppcNum(hass, id) {
  const s = id && hass.states[id];
  if (!s) return null;
  const n = parseFloat(s.state);
  return isNaN(n) ? null : n;
}

function ppcStr(hass, id) {
  const s = id && hass.states[id];
  if (!s || s.state === "unavailable" || s.state === "unknown" || s.state === "") return null;
  return s.state;
}

function ppcUnit(hass, id, fallback) {
  const s = id && hass.states[id];
  return (s && s.attributes && s.attributes.unit_of_measurement) || fallback;
}

/* A button entity is "unknown" until it is pressed for the first time, but it
   can be pressed: only "unavailable" (or a missing entity) disables it. */
function ppcButtonOk(hass, id) {
  const s = id && hass.states[id];
  return !!s && s.state !== "unavailable";
}

function ppcFormatNumber(locale, value, digits) {
  try {
    return new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  } catch (e) {
    return Number(value).toFixed(digits);
  }
}

function ppcDecimals(value) {
  const s = String(value);
  const i = s.indexOf(".");
  return i < 0 ? 0 : Math.min(3, s.length - i - 1);
}

function ppcDuration(lang, ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return ppcT(lang, "dur_min", { m: min });
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h < 24) return ppcT(lang, "dur_hours", { h: h, m: (m < 10 ? "0" : "") + m });
  return ppcT(lang, "dur_days", { d: Math.floor(h / 24), h: h % 24 });
}

function ppcTimeOptions(hass) {
  const o = { hour: "2-digit", minute: "2-digit" };
  const tf = hass && hass.locale && hass.locale.time_format;
  if (tf === "12") o.hour12 = true;
  else if (tf === "24") o.hour12 = false;
  return o;
}

function ppcClock(hass, date) {
  return date.toLocaleTimeString(ppcLocale(hass), ppcTimeOptions(hass));
}

/* Remaining time and estimated end, from the "print finish" timestamp. */
function ppcEta(hass, finishId, lang, now) {
  const v = ppcStr(hass, finishId);
  if (!v) return null;
  const end = new Date(v);
  if (isNaN(end.getTime())) return null;
  const t = now === undefined ? Date.now() : now;
  const left = end.getTime() - t;
  const sameDay = end.toDateString() === new Date(t).toDateString();
  const day = sameDay ? "" : end.toLocaleDateString(ppcLocale(hass), { weekday: "short" }) + " ";
  return {
    ms: left,
    left: left > 30000 ? ppcDuration(lang, left) : ppcT(lang, "any_moment"),
    end: day + ppcClock(hass, end)
  };
}

/* Fan icon spin period in seconds: faster fans spin faster, within limits. */
function ppcSpin(rpm) {
  return Math.max(0.4, Math.min(3, 3000 / rpm)).toFixed(2);
}

/* ------------------------------------------------------------------ */
/* Discovery                                                           */
/* ------------------------------------------------------------------ */

/* The printer (device id): the configured one, the device of a configured
   status entity, or the first PrusaLink printer found. */
function ppcFindDevice(hass, config) {
  const ents = (hass && hass.entities) || {};
  if (config.device) return config.device;
  const st = config.status_entity && ents[config.status_entity];
  if (st && st.device_id) return st.device_id;
  const ids = Object.keys(ents).filter(function (id) {
    const e = ents[id];
    return e.platform === PPC_PLATFORM && e.translation_key === "printer_state" && id.indexOf("sensor.") === 0;
  }).sort();
  return ids.length ? ents[ids[0]].device_id || null : null;
}

/* Returns { device, entities } where entities maps every key of
   PPC_ENTITIES and PPC_EXTRA_ENTITIES to an entity id or null. */
function ppcResolve(hass, config) {
  const ents = (hass && hass.entities) || {};
  const device = ppcFindDevice(hass, config);
  const found = {};
  if (device) {
    Object.keys(ents).sort().forEach(function (id) {
      const e = ents[id];
      if (e.device_id !== device || e.platform !== PPC_PLATFORM || !e.translation_key) return;
      const k = id.split(".")[0] + ":" + e.translation_key;
      if (!found[k]) found[k] = id;
    });
  }
  const out = {};
  Object.keys(PPC_ENTITIES).forEach(function (key) {
    const d = PPC_ENTITIES[key];
    out[key] = config[key + "_entity"] || found[d[0] + ":" + d[1]] || null;
  });
  PPC_EXTRA_ENTITIES.forEach(function (key) { out[key] = config[key + "_entity"] || null; });
  return { device: device, entities: out };
}

function ppcDeviceInfo(hass, device) {
  const d = device && hass && hass.devices && hass.devices[device];
  if (!d) return { name: "", model: "" };
  return { name: d.name_by_user || d.name || "", model: d.model || d.manufacturer || "" };
}

/* ------------------------------------------------------------------ */
/* Temperature chart                                                   */
/* ------------------------------------------------------------------ */

/* SVG path for a series of [time, value] points in a 100 x 40 box.
   Target series are drawn as steps. */
function ppcPath(points, t0, t1, lo, hi, step) {
  if (!points || !points.length) return "";
  const span = hi - lo || 1;
  const x = function (t) { return Math.max(0, Math.min(100, (t - t0) / (t1 - t0) * 100)).toFixed(1); };
  const y = function (v) { return (38 - (v - lo) / span * 36).toFixed(1); };
  let d = "";
  let last = null;
  points.forEach(function (p) {
    const px = x(p[0]);
    const py = y(p[1]);
    if (d === "") d = "M" + px + " " + py;
    else d += (step ? " L" + px + " " + last : "") + " L" + px + " " + py;
    last = py;
  });
  return d + " L100 " + last;
}

function ppcChartSvg(actual, target, t0, t1, color) {
  const all = (actual || []).concat(target || []);
  if (!all.length) return "";
  let lo = Infinity;
  let hi = -Infinity;
  all.forEach(function (p) { if (p[1] < lo) lo = p[1]; if (p[1] > hi) hi = p[1]; });
  if (hi - lo < 5) { hi += 3; lo = Math.max(0, lo - 2); }
  return '<path d="' + ppcPath(target, t0, t1, lo, hi, true) + '" fill="none" stroke="var(--secondary-text-color)"' +
    ' stroke-width="1.3" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>' +
    '<path d="' + ppcPath(actual, t0, t1, lo, hi, false) + '" fill="none" stroke="' + color + '"' +
    ' stroke-width="2" vector-effect="non-scaling-stroke"/>';
}

/* Converts the REST history response (minimal_response) to
   { entity_id: [[time_ms, value], ...] }. */
function ppcParseHistory(res) {
  const out = {};
  (res || []).forEach(function (list) {
    if (!list || !list.length || !list[0].entity_id) return;
    out[list[0].entity_id] = list.map(function (s) {
      const t = s.last_updated || s.last_changed || (s.lu ? s.lu * 1000 : null);
      return [typeof t === "number" ? t : Date.parse(t), parseFloat(s.state !== undefined ? s.state : s.s)];
    }).filter(function (p) { return p[0] && !isNaN(p[1]); });
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const PPC_CSS = `
:host { display: block; }
ha-card { overflow: hidden; padding: 0; height: 100%; }
[data-more] { cursor: pointer; }
[data-more]:focus-visible, button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
.hero { position: relative; width: 100%; background: #000; }
.media { display: flex; flex-direction: column; width: 100%; }
.mbox { position: relative; width: 100%; min-width: 0; overflow: hidden; }
.mcam { aspect-ratio: 16 / 10; }
.mcam img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mpv { aspect-ratio: 2 / 1; background: #101010; border-top: 1px solid rgba(255, 255, 255, .16); }
.mpv.full { aspect-ratio: 16 / 10; border-top: none; }
.mpv.full .pvtag { top: 46px; right: 12px; }
.mpv img { width: 100%; height: 100%; object-fit: contain; display: block; box-sizing: border-box; padding: 6px 6px 22px; }
.pvtag { position: absolute; top: 8px; right: 8px; padding: 2px 9px; border-radius: 10px; font-size: 10px;
  font-weight: 600; letter-spacing: .3px; color: #fff; background: rgba(20, 20, 20, .62); pointer-events: none; }
.nocam { display: flex; width: 100%; height: 110px; flex-direction: column; align-items: center; justify-content: center;
  gap: 6px; color: var(--secondary-text-color); font-size: 12px; background: var(--secondary-background-color); }
.nocam ha-icon { --mdc-icon-size: 34px; opacity: .6; }
.pill { position: absolute; top: 12px; left: 12px; display: flex; align-items: center; gap: 6px;
  padding: 4px 12px 4px 8px; border-radius: 16px; font-size: 12px; font-weight: 600; letter-spacing: .3px; color: #fff;
  background: rgba(20, 20, 20, .62); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); pointer-events: none; }
.pill .dot { width: 8px; height: 8px; border-radius: 50%; }
.pct { position: absolute; top: 12px; right: 12px; padding: 4px 10px; border-radius: 16px; font-size: 13px;
  font-weight: 700; color: #fff; background: rgba(20, 20, 20, .62); backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px); pointer-events: none; }
.scrim { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: flex-end; gap: 12px;
  padding: 26px 14px 10px; background: linear-gradient(transparent, rgba(0, 0, 0, .72)); color: #fff; pointer-events: none; }
.scrim .file { font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.bar { height: 4px; background: var(--divider-color); }
.bar > div { height: 100%; width: 0%; background: var(--ppc-accent, var(--primary-color)); transition: width .6s ease;
  border-radius: 0 2px 2px 0; }
.head { display: flex; align-items: center; gap: 12px; padding: 12px 16px 4px; }
.head .badge { width: 40px; height: 40px; border-radius: 50%; flex: none; display: flex; align-items: center;
  justify-content: center; color: #fff; }
.head .badge ha-icon { --mdc-icon-size: 22px; }
.head .tt { flex: 1; min-width: 0; }
.head .t { font-size: 16px; font-weight: 600; color: var(--primary-text-color); line-height: 1.3; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; }
.head .s { font-size: 13px; color: var(--secondary-text-color); line-height: 1.3; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; }
.head .big { font-size: 24px; font-weight: 700; color: var(--ppc-accent, var(--primary-text-color)); }
.charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; padding: 10px 12px 0; }
.ch, .cell { border-radius: 12px; min-width: 0;
  background: var(--ha-card-background-secondary, rgba(var(--rgb-primary-text-color, 0, 0, 0), .045)); }
.ch { padding: 8px 10px 6px; }
.ch .hd { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; margin-bottom: 4px; }
.ch .lbl { font-size: 11px; color: var(--secondary-text-color); }
.ch .val { font-size: 14px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; }
.ch .val small, .cell .v small { font-weight: 500; color: var(--secondary-text-color); }
.ch svg { width: 100%; height: 46px; display: block; }
.ch .leg { display: flex; gap: 10px; font-size: 10px; color: var(--secondary-text-color); margin-top: 3px; }
.leg i { display: inline-block; width: 10px; height: 0; border-top: 2px solid; margin-right: 3px; vertical-align: middle; }
.leg i.d { border-top-style: dashed; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 8px; padding: 10px 12px 12px; }
.cell { display: flex; align-items: center; gap: 7px; padding: 8px; }
.cell .ic { width: 30px; height: 30px; border-radius: 50%; flex: none; display: flex; align-items: center; justify-content: center; }
/* ha-icon is inline: without display:block and line-height:0 the baseline gap
   moves the rotation origin below the glyph and the fan wobbles. */
.cell .ic ha-icon { --mdc-icon-size: 18px; display: block; width: 18px; height: 18px; line-height: 0; }
.cell .tx { min-width: 0; }
.cell .v { font-size: 14px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; }
.cell .k { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@keyframes ppcspin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.cell .ic.spin ha-icon { animation: ppcspin 1s linear infinite; transform-origin: 50% 50%; will-change: transform; }
@media (prefers-reduced-motion: reduce) { .cell .ic.spin ha-icon { animation: none; } }
.acts { display: flex; gap: 8px; padding: 0 12px 14px; }
.acts button { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 9px 8px;
  border: none; border-radius: 12px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; transition: filter .15s;
  background: color-mix(in srgb, var(--primary-color) 14%, transparent); color: var(--primary-color); }
.acts button:hover { filter: brightness(1.08); }
.acts button ha-icon { --mdc-icon-size: 17px; }
.acts button.cancel { background: color-mix(in srgb, var(--red-color, #f44336) 14%, transparent); color: var(--red-color, #f44336); }
.acts button.cancel.confirm { background: var(--red-color, #f44336); color: #fff; }
.acts button[disabled] { opacity: .4; cursor: not-allowed; }
.empty { display: flex; align-items: center; gap: 14px; padding: 16px; }
.empty ha-icon { --mdc-icon-size: 32px; color: var(--secondary-text-color); flex: none; }
.empty .t { font-size: 15px; font-weight: 600; color: var(--primary-text-color); }
.empty .s { font-size: 13px; color: var(--secondary-text-color); margin-top: 2px; }
.hide { display: none !important; }
`;

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

class PrusaLinkPrinterCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tick = 0;
    this._confirm = false;
    this._hist = {};
  }

  static getConfigElement() { return document.createElement(PPC_EDITOR_TAG); }

  static getStubConfig() { return {}; }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    this._config = Object.assign({}, PPC_DEFAULTS, config);
    this._built = false;
    this._histKey = "";
    if (this._hass) this.hass = this._hass;
  }

  getCardSize() { return 7; }

  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    const r = ppcResolve(hass, this._config);
    this._dev = r.device;
    this._e = r.entities;
    this._lang = ppcLang(hass);
    if (!this._e.status) { this._renderEmpty(); return; }
    if (!this._built || this._builtLang !== this._lang) this._build();
    this._update();
    const key = [this._e.nozzle, this._e.nozzle_target, this._e.bed, this._e.bed_target, this._config.hours_to_show].join();
    if (this._config.show_charts && key !== this._histKey) { this._histKey = key; this._fetchHistory(); }
  }

  connectedCallback() { this._startTimers(); }

  disconnectedCallback() { this._stopTimers(); }

  _startTimers() {
    this._stopTimers();
    this._timer = setInterval(() => { this._syncMedia(true); this._updateEta(); }, PPC_MEDIA_REFRESH);
    this._hTimer = setInterval(() => this._fetchHistory(), PPC_HISTORY_REFRESH);
  }

  _stopTimers() {
    if (this._timer) clearInterval(this._timer);
    if (this._hTimer) clearInterval(this._hTimer);
    this._timer = null;
    this._hTimer = null;
  }

  _t(key, vars) { return ppcT(this._lang, key, vars); }

  _renderEmpty() {
    this._built = false;
    this.shadowRoot.innerHTML = "<style>" + PPC_CSS + "</style><ha-card><div class=\"empty\">" +
      "<ha-icon icon=\"mdi:printer-3d-off\"></ha-icon><div><div class=\"t\">" + ppcEsc(this._t("not_found")) +
      "</div><div class=\"s\">" + ppcEsc(this._t("not_found_hint")) + "</div></div></div></ha-card>";
  }

  async _fetchHistory() {
    const hass = this._hass;
    const e = this._e;
    if (!hass || !e || !this._config.show_charts || typeof hass.callApi !== "function") return;
    const ids = [e.nozzle, e.nozzle_target, e.bed, e.bed_target].filter(Boolean);
    if (!ids.length) return;
    const span = Math.max(1, Number(this._config.hours_to_show) || 3) * 3600000;
    const start = new Date(Date.now() - span).toISOString();
    try {
      const res = await hass.callApi("GET", "history/period/" + start + "?filter_entity_id=" + ids.join(",") +
        "&minimal_response&no_attributes");
      this._hist = ppcParseHistory(res);
      this._drawCharts();
    } catch (err) {
      /* history is optional: keep the card usable without it */
    }
  }

  _drawCharts() {
    if (!this._built) return;
    const now = Date.now();
    const t0 = now - Math.max(1, Number(this._config.hours_to_show) || 3) * 3600000;
    const h = this._hist || {};
    const e = this._e;
    const root = this.shadowRoot;
    root.querySelector("#chn svg").innerHTML = ppcChartSvg(h[e.nozzle], h[e.nozzle_target], t0, now, "var(--red-color, #f44336)");
    root.querySelector("#chb svg").innerHTML = ppcChartSvg(h[e.bed], h[e.bed_target], t0, now, "var(--orange-color, #ff9800)");
  }

  _build() {
    const t = (k) => ppcEsc(this._t(k));
    const c = this._config;
    const chart = (id, label, color) =>
      `<div class="ch" id="${id}" data-more="" tabindex="0" role="button">
        <div class="hd"><span class="lbl">${t(label)}</span><span class="val" id="${id}v"></span></div>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"></svg>
        <div class="leg"><span><i style="border-color:${color}"></i>${t("current")}</span>` +
      `<span><i class="d" style="border-color:var(--secondary-text-color)"></i>${t("target")}</span></div>
      </div>`;
    this.shadowRoot.innerHTML = `<style>${PPC_CSS}</style>
<ha-card>
  <div class="hero${c.show_media ? "" : " hide"}" id="hero" data-more="" tabindex="0" role="button">
    <div class="media" id="media">
      <div class="mbox mcam hide" id="mcam"><img id="cam" alt=""></div>
      <div class="mbox mpv hide" id="mpv" data-more="" tabindex="0" role="button"><img id="pv" alt="">
        <span class="pvtag">${t("preview")}</span></div>
    </div>
    <div class="nocam hide" id="nocam"><ha-icon icon="mdi:camera-off-outline"></ha-icon><span>${t("no_image")}</span></div>
    <div class="pill" id="pill"><span class="dot" id="dot"></span><span id="pilltx"></span></div>
    <div class="pct hide" id="pct"></div>
    <div class="scrim hide" id="scrim"><span class="file" id="file"></span></div>
  </div>
  <div class="bar"><div id="barfill"></div></div>
  <div class="head" id="head" data-more="" tabindex="0" role="button">
    <div class="badge" id="badge"><ha-icon id="badgei"></ha-icon></div>
    <div class="tt"><div class="t" id="name"></div><div class="s" id="sub"></div></div>
    <div class="big hide" id="big"></div>
  </div>
  <div class="charts${c.show_charts ? "" : " hide"}">
    ${chart("chn", "nozzle", "var(--red-color, #f44336)")}
    ${chart("chb", "bed", "var(--orange-color, #ff9800)")}
  </div>
  <div class="grid${c.show_details ? "" : " hide"}" id="grid"></div>
  <div class="acts hide" id="acts"></div>
</ha-card>`;
    const root = this.shadowRoot;
    root.addEventListener("click", (ev) => this._onActivate(ev));
    root.addEventListener("keydown", (ev) => {
      if ((ev.key === "Enter" || ev.key === " ") && ev.target && ev.target.hasAttribute && ev.target.hasAttribute("data-more")) {
        ev.preventDefault();
        this._onActivate(ev);
      }
    });
    const cam = root.getElementById("cam");
    const pv = root.getElementById("pv");
    cam.onerror = () => { this._camErr = true; this._showMedia(); };
    cam.onload = () => { this._camErr = false; this._showMedia(); };
    pv.onerror = () => { this._pvErr = true; this._showMedia(); };
    pv.onload = () => { this._pvErr = false; this._showMedia(); };
    this._built = true;
    this._builtLang = this._lang;
    this._gridSig = "";
    this._actSig = "";
    this._pvSrc = "";
    this._drawCharts();
  }

  /* Clicks are delegated from the shadow root, so the elements can be
     replaced on update without losing a click between mousedown and mouseup. */
  _onActivate(ev) {
    const path = ev.composedPath ? ev.composedPath() : [ev.target];
    for (const el of path) {
      if (!el || !el.getAttribute) continue;
      if (el.tagName === "BUTTON" && el.dataset.action) { ev.stopPropagation(); this._onAction(el); return; }
      if (el.hasAttribute("data-more")) {
        const id = el.getAttribute("data-more") || this._moreFor(el.id);
        if (id) this._more(id);
        return;
      }
    }
  }

  _moreFor(id) {
    const e = this._e;
    return {
      hero: e.camera || e.preview,
      mpv: e.preview,
      head: e.status,
      chn: e.nozzle,
      chb: e.bed
    }[id] || null;
  }

  _more(entityId) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: entityId } }));
  }

  _onAction(btn) {
    const action = btn.dataset.action;
    const id = btn.dataset.entity;
    if (action !== "cancel") { this._press(id); return; }
    if (this._confirm) {
      this._confirm = false;
      clearTimeout(this._confirmTimer);
      this._press(id);
    } else {
      this._confirm = true;
      clearTimeout(this._confirmTimer);
      this._confirmTimer = setTimeout(() => { this._confirm = false; this._update(); }, 4000);
    }
    this._update();
  }

  _press(id) {
    if (id && this._hass) this._hass.callService("button", "press", { entity_id: id });
  }

  _picture(id) {
    const s = id && this._hass.states[id];
    if (!s || s.state === "unavailable" || s.state === "unknown" || !s.attributes.entity_picture) return null;
    return s.attributes.entity_picture;
  }

  _syncMedia(refresh) {
    if (!this._hass || !this._built || !this._config.show_media) return;
    const root = this.shadowRoot;
    const st = ppcStr(this._hass, this._e.status);
    const camPic = this._picture(this._e.camera);
    const pvPic = PPC_JOB_STATES.indexOf(st) >= 0 ? this._picture(this._e.preview) : null;
    this._camOk = !!camPic;
    this._pvOk = !!pvPic;
    if (camPic && (refresh || !this._tick)) {
      this._tick += 1;
      root.getElementById("cam").src = camPic + (camPic.indexOf("?") >= 0 ? "&" : "?") + "ppc=" + this._tick;
    }
    if (pvPic && pvPic !== this._pvSrc) {
      this._pvSrc = pvPic;
      root.getElementById("pv").src = pvPic;
    }
    this._showMedia();
  }

  _showMedia() {
    if (!this._built) return;
    const root = this.shadowRoot;
    const cam = this._camOk && !this._camErr;
    const pv = this._pvOk && !this._pvErr;
    root.getElementById("mcam").classList.toggle("hide", !cam);
    const mpv = root.getElementById("mpv");
    mpv.classList.toggle("hide", !pv);
    mpv.classList.toggle("full", !cam);
    root.getElementById("media").classList.toggle("hide", !cam && !pv);
    root.getElementById("nocam").classList.toggle("hide", cam || pv);
  }

  _updateEta() {
    if (!this._built) return;
    const eta = ppcEta(this._hass, this._e.finish, this._lang);
    if (!eta) return;
    const rem = this.shadowRoot.querySelector('[data-key="remaining"] .v');
    if (rem) rem.textContent = eta.left;
    const end = this.shadowRoot.querySelector('[data-key="finish"] .v');
    if (end) end.textContent = eta.end;
  }

  _temp(value, target) {
    if (value === null) return PPC_DASH;
    let s = Math.round(value) + PPC_DEG;
    if (target !== null && target > 0) s += " <small>" + PPC_ARROW + " " + Math.round(target) + PPC_DEG + "</small>";
    return s;
  }

  _cells() {
    const hass = this._hass;
    const e = this._e;
    const loc = ppcLocale(hass);
    const grey = "var(--grey-color, #9e9e9e)";
    const cells = [];
    const add = (key, icon, color, value, label, entity, spin) =>
      cells.push({ key: key, icon: icon, color: color, value: value, label: label, entity: entity, spin: spin || "" });
    const eta = PPC_JOB_STATES.indexOf(ppcStr(hass, e.status)) >= 0 ? ppcEta(hass, e.finish, this._lang) : null;
    if (eta) {
      add("remaining", "mdi:timer-sand", "var(--blue-color, #2196f3)", ppcEsc(eta.left), this._t("remaining"), e.finish);
      add("finish", "mdi:flag-checkered", "var(--green-color, #4caf50)", ppcEsc(eta.end), this._t("finish"), e.finish);
    }
    const material = ppcStr(hass, e.material);
    if (material && material !== "---") {
      add("material", "mdi:cube-outline", "var(--purple-color, #9c27b0)", ppcEsc(material), this._t("material"), e.material);
    }
    const speed = ppcNum(hass, e.speed);
    if (speed !== null) {
      add("speed", "mdi:speedometer", "var(--indigo-color, #3f51b5)", Math.round(speed) + "%", this._t("speed"), e.speed);
    }
    [["fan_print", "var(--cyan-color, #00bcd4)"], ["fan_hotend", "var(--teal-color, #009688)"]].forEach((f) => {
      const rpm = ppcNum(hass, e[f[0]]);
      if (rpm === null) return;
      const on = rpm > 0;
      add(f[0], "mdi:fan", on ? f[1] : grey,
        on ? ppcFormatNumber(loc, Math.round(rpm), 0) + " <small>" + ppcEsc(ppcUnit(hass, e[f[0]], "rpm")) + "</small>" : ppcEsc(this._t("fan_off")),
        this._t(f[0]), e[f[0]], on ? ppcSpin(rpm) : "");
    });
    const dia = ppcNum(hass, e.nozzle_diameter);
    if (dia !== null) {
      add("nozzle_diameter", "mdi:diameter-variant", "var(--blue-grey-color, #607d8b)",
        ppcFormatNumber(loc, dia, Math.max(1, ppcDecimals(dia))) + " <small>" + ppcEsc(ppcUnit(hass, e.nozzle_diameter, "mm")) + "</small>",
        this._t("nozzle_diameter"), e.nozzle_diameter);
    }
    const energy = ppcNum(hass, e.energy);
    if (energy !== null) {
      add("energy", "mdi:lightning-bolt-outline", "var(--amber-color, #ffc107)",
        ppcFormatNumber(loc, energy, 2) + " <small>" + ppcEsc(ppcUnit(hass, e.energy, "kWh")) + "</small>",
        this._t("energy"), e.energy);
    }
    return cells;
  }

  _update() {
    if (!this._hass || !this._built) return;
    const hass = this._hass;
    const e = this._e;
    const c = this._config;
    const root = this.shadowRoot;
    const raw = hass.states[e.status] ? hass.states[e.status].state : "unavailable";
    const look = PPC_STATES[raw] || ["var(--grey-color, #9e9e9e)", "mdi:printer-3d"];
    const label = PPC_STATES[raw] ? this._t("state_" + raw) : raw;
    const printing = raw === "printing";
    const paused = raw === "paused";
    const attention = raw === "attention";

    this.style.setProperty("--ppc-accent", look[0]);
    root.getElementById("dot").style.background = look[0];
    root.getElementById("pilltx").textContent = label;
    this._syncMedia(false);

    const progress = ppcNum(hass, e.progress);
    const file = ppcStr(hass, e.file);
    const pct = root.getElementById("pct");
    const big = root.getElementById("big");
    root.getElementById("barfill").style.width = (progress !== null ? Math.max(0, Math.min(100, progress)) : 0) + "%";
    const showPct = progress !== null && (printing || paused || attention);
    pct.textContent = showPct ? Math.round(progress) + "%" : "";
    big.textContent = pct.textContent;
    pct.classList.toggle("hide", !showPct);
    big.classList.toggle("hide", !showPct);
    root.getElementById("file").textContent = file || "";
    root.getElementById("scrim").classList.toggle("hide", !file);

    const info = ppcDeviceInfo(hass, this._dev);
    root.getElementById("badge").style.background = look[0];
    root.getElementById("badgei").setAttribute("icon", look[1]);
    root.getElementById("name").textContent = c.name || info.name || "PrusaLink";
    const subtitle = c.subtitle !== undefined && c.subtitle !== null ? String(c.subtitle) : info.model;
    const start = ppcStr(hass, e.start);
    let status = label;
    if (printing && start) {
      const d = new Date(start);
      if (!isNaN(d.getTime())) status = this._t("started_at", { time: ppcClock(hass, d) });
    }
    root.getElementById("sub").textContent = subtitle ? subtitle + " " + PPC_DOT + " " + status : status;

    root.getElementById("chnv").innerHTML = this._temp(ppcNum(hass, e.nozzle), ppcNum(hass, e.nozzle_target));
    root.getElementById("chbv").innerHTML = this._temp(ppcNum(hass, e.bed), ppcNum(hass, e.bed_target));
    root.getElementById("chn").setAttribute("data-more", e.nozzle || "");
    root.getElementById("chb").setAttribute("data-more", e.bed || "");
    root.getElementById("head").setAttribute("data-more", e.status || "");
    root.getElementById("hero").setAttribute("data-more", e.camera || e.preview || "");
    root.getElementById("mpv").setAttribute("data-more", e.preview || "");

    /* rebuilt only when the content changes */
    const cells = c.show_details ? this._cells() : [];
    const grid = root.getElementById("grid");
    const gsig = cells.map((x) => [x.key, x.color, x.value, x.spin].join("~")).join("|");
    if (gsig !== this._gridSig) {
      this._gridSig = gsig;
      grid.innerHTML = cells.map((x) =>
        `<div class="cell" data-key="${x.key}" data-more="${ppcEsc(x.entity || "")}" tabindex="0" role="button">
          <div class="ic${x.spin ? " spin" : ""}" style="background:color-mix(in srgb, ${x.color} 18%, transparent);color:${x.color}">` +
        `<ha-icon icon="${x.icon}"${x.spin ? ` style="animation-duration:${x.spin}s"` : ""}></ha-icon></div>
          <div class="tx"><div class="v">${x.value}</div><div class="k">${ppcEsc(x.label)}</div></div>
        </div>`).join("");
    }
    grid.classList.toggle("hide", !c.show_details || !cells.length);

    const acts = root.getElementById("acts");
    const list = [];
    if (c.show_actions) {
      if (printing) list.push(["pause", e.pause, "mdi:pause"]);
      if (paused) list.push(["resume", e.resume, "mdi:play"]);
      if (attention) list.push(["continue", e.continue, "mdi:play"]);
      if (printing || paused || attention) list.push(["cancel", e.cancel, "mdi:stop"]);
    }
    if (!list.length) {
      acts.classList.add("hide");
      this._confirm = false;
      this._actSig = "";
      return;
    }
    acts.classList.remove("hide");
    const asig = list.map((a) => a[0] + (ppcButtonOk(hass, a[1]) ? "1" : "0")).join("|") + (this._confirm ? "#c" : "");
    if (asig === this._actSig) return;
    this._actSig = asig;
    acts.innerHTML = list.map((a) => {
      const cancel = a[0] === "cancel";
      const text = cancel && this._confirm ? this._t("confirm") : this._t(a[0]);
      const cls = cancel ? "cancel" + (this._confirm ? " confirm" : "") : "";
      return `<button type="button" class="${cls}" data-action="${a[0]}" data-entity="${ppcEsc(a[1] || "")}"` +
        `${ppcButtonOk(hass, a[1]) ? "" : " disabled"}><ha-icon icon="${a[2]}"></ha-icon>${ppcEsc(text)}</button>`;
    }).join("");
  }
}

/* ------------------------------------------------------------------ */
/* Visual editor                                                       */
/* ------------------------------------------------------------------ */

/* ha-form is lazy-loaded by Home Assistant: loading the editor of a core card
   makes sure it is defined before the first render. */
async function ppcEnsureHaForm() {
  if (customElements.get("ha-form")) return;
  try {
    const helpers = await window.loadCardHelpers();
    const card = await helpers.createCardElement({ type: "entities", entities: [] });
    if (card && card.constructor && card.constructor.getConfigElement) await card.constructor.getConfigElement();
    await customElements.whenDefined("ha-form");
  } catch (e) {
    /* the editor stays empty; YAML mode keeps working */
  }
}

function ppcEditorSchema() {
  const entity = (key) => {
    const domain = PPC_ENTITIES[key][0];
    return { name: key + "_entity", selector: { entity: { filter: { domain: domain } } } };
  };
  return [
    { name: "device", selector: { device: { filter: { integration: PPC_PLATFORM } } } },
    {
      type: "grid", name: "", schema: [
        { name: "name", selector: { text: {} } },
        { name: "subtitle", selector: { text: {} } }
      ]
    },
    { name: "camera_entity", selector: { entity: { filter: { domain: "camera" } } } },
    { name: "energy_entity", selector: { entity: { filter: { domain: "sensor", device_class: "energy" } } } },
    {
      type: "expandable", name: "", title: "display", icon: "mdi:eye-outline", schema: [
        { name: "show_media", selector: { boolean: {} } },
        { name: "show_charts", selector: { boolean: {} } },
        { name: "hours_to_show", selector: { number: { min: 1, max: 24, step: 1, mode: "box" } } },
        { name: "show_details", selector: { boolean: {} } },
        { name: "show_actions", selector: { boolean: {} } }
      ]
    },
    {
      type: "expandable", name: "", title: "entities", icon: "mdi:format-list-bulleted",
      schema: Object.keys(PPC_ENTITIES).map(entity)
    }
  ];
}

class PrusaLinkPrinterCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = Object.assign({}, config || {});
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    const lang = ppcLang(hass);
    if (this._form && lang !== this._lang) { this._lang = lang; this._form.schema = ppcEditorSchema(); }
  }

  async _render() {
    await ppcEnsureHaForm();
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => {
        const lang = ppcLang(this._hass);
        if (s.title === "display") return ppcT(lang, "ed_display");
        if (s.title === "entities") return ppcT(lang, "ed_entities");
        return ppcT(lang, "ed_" + s.name);
      };
      this._form.computeHelper = (s) => (s.title === "entities" ? ppcT(ppcLang(this._hass), "ed_entities_hint") : undefined);
      this._form.addEventListener("value-changed", (ev) => {
        const cfg = Object.assign({}, ev.detail.value);
        Object.keys(cfg).forEach((k) => { if (cfg[k] === "" || cfg[k] === undefined) delete cfg[k]; });
        this._config = cfg;
        this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config: cfg } }));
      });
      this.appendChild(this._form);
    }
    this._lang = ppcLang(this._hass);
    this._form.schema = ppcEditorSchema();
    this._form.data = Object.assign({}, PPC_DEFAULTS, this._config);
    if (this._hass) this._form.hass = this._hass;
  }
}

/* ------------------------------------------------------------------ */
/* Registration                                                        */
/* ------------------------------------------------------------------ */

if (customElements.get(PPC_TAG)) {
  console.warn("PRUSALINK-PRINTER-CARD: another copy of the card is already loaded; remove the duplicate resource.");
} else {
  customElements.define(PPC_TAG, PrusaLinkPrinterCard);
  customElements.define(PPC_EDITOR_TAG, PrusaLinkPrinterCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: PPC_TAG,
    name: "PrusaLink Printer Card",
    description: "3D printer status, camera, progress, temperatures and job controls for PrusaLink printers.",
    preview: true,
    documentationURL: PPC_REPO_URL
  });
  console.info("%c PRUSALINK-PRINTER-CARD %c v" + PPC_VERSION + " ",
    "background:#fa6831;color:#fff;border-radius:4px 0 0 4px;padding:2px 6px",
    "background:#444;color:#fff;border-radius:0 4px 4px 0;padding:2px 6px");
}

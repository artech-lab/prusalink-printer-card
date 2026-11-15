// Unit tests for the pure logic of the card. Run with: npm test
// The card file is loaded in a sandbox with minimal DOM stubs, then its
// top-level functions are exercised directly.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

process.env.TZ = "UTC";

const src = readFileSync(new URL("../dist/prusalink-printer-card.js", import.meta.url), "utf8");
const ctx = {
  console: { info() {}, warn() {}, log() {} },
  HTMLElement: class {},
  customElements: { get: () => undefined, define() {} },
  window: {},
  navigator: { language: "en-US" },
  document: {},
  Intl,
  setTimeout
};
vm.createContext(ctx);
vm.runInContext(
  src + "\n;globalThis.__api = { PPC_I18N, PPC_DEFAULTS, PPC_ENTITIES, PPC_EXTRA_ENTITIES, PPC_STATES," +
  " ppcLang, ppcLocale, ppcT, ppcEsc, ppcNum, ppcStr, ppcUnit, ppcButtonOk, ppcFormatNumber, ppcDecimals," +
  " ppcDuration, ppcEta, ppcSpin, ppcFindDevice, ppcResolve, ppcDeviceInfo, ppcPath, ppcChartSvg," +
  " ppcParseHistory, ppcEditorSchema };",
  ctx
);
const api = ctx.__api;

/* A simulated registry with two PrusaLink printers and an unrelated device. */
function registry() {
  const ents = {};
  const add = (id, device, key, platform) =>
    (ents[id] = { entity_id: id, device_id: device, platform: platform || "prusalink", translation_key: key });
  for (const [dev, p] of [["dev_b", "printer_b"], ["dev_a", "printer_a"]]) {
    add("sensor." + p, dev, "printer_state");
    add("sensor." + p + "_progress", dev, "progress");
    add("sensor." + p + "_filename", dev, "filename");
    add("sensor." + p + "_nozzle_temperature", dev, "nozzle_temperature");
    add("sensor." + p + "_heatbed_temperature", dev, "heatbed_temperature");
    add("sensor." + p + "_print_finish", dev, "print_finish");
    add("camera." + p + "_preview", dev, "job_preview");
    add("button." + p + "_pause_job", dev, "pause_job");
    add("button." + p + "_cancel_job", dev, "cancel_job");
  }
  add("sensor.other_progress", "dev_x", "progress", "octoprint");
  return ents;
}

test("the card registers itself in the card picker", () => {
  assert.equal(ctx.window.customCards.length, 1);
  assert.equal(ctx.window.customCards[0].type, "prusalink-printer-card");
  assert.equal(ctx.window.customCards[0].preview, true);
});

test("source file is plain ASCII", () => {
  assert.ok(/^[\x00-\x7F]*$/.test(src));
});

test("every language has exactly the keys of the English dictionary", () => {
  const en = Object.keys(api.PPC_I18N.en).sort();
  assert.ok(Object.keys(api.PPC_I18N).includes("it"));
  for (const lang of Object.keys(api.PPC_I18N)) {
    assert.deepEqual(Object.keys(api.PPC_I18N[lang]).sort(), en, "keys of '" + lang + "' differ from 'en'");
    for (const k of en) {
      const ph = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
      assert.equal(ph(api.PPC_I18N[lang][k]), ph(api.PPC_I18N.en[k]), "placeholders of '" + lang + "." + k + "'");
    }
  }
});

test("every printer state has a label", () => {
  for (const st of Object.keys(api.PPC_STATES)) {
    assert.ok(api.PPC_I18N.en["state_" + st], "missing state_" + st);
  }
});

test("every editor field has a label in every language", () => {
  const names = [];
  const walk = (list) => list.forEach((s) => (s.schema ? walk(s.schema) : names.push(s.name)));
  walk(api.ppcEditorSchema());
  for (const key of Object.keys(api.PPC_ENTITIES)) assert.ok(names.includes(key + "_entity"), key);
  for (const lang of Object.keys(api.PPC_I18N)) {
    for (const n of names) assert.ok(api.PPC_I18N[lang]["ed_" + n], lang + ": ed_" + n);
  }
});

test("language follows Home Assistant, then the browser, then English", () => {
  assert.equal(api.ppcLang({ locale: { language: "it" } }), "it");
  assert.equal(api.ppcLang({ locale: { language: "it-IT" } }), "it");
  assert.equal(api.ppcLang({ language: "it_CH" }), "it");
  assert.equal(api.ppcLang({ locale: { language: "de" } }), "en");
  assert.equal(api.ppcLang(null), "en");
  assert.equal(api.ppcLocale({ language: "it_CH" }), "it-CH");
});

test("translation with placeholders and fallback", () => {
  assert.equal(api.ppcT("it", "started_at", { time: "10:05" }), "avviata alle 10:05");
  assert.equal(api.ppcT("xx", "pause"), "Pause");
  assert.equal(api.ppcT("it", "no_such_key"), "no_such_key");
});

test("the printer is found without configuration", () => {
  const hass = { entities: registry(), states: {} };
  const r = api.ppcResolve(hass, {});
  assert.equal(r.device, "dev_a", "first printer in entity id order");
  assert.equal(r.entities.status, "sensor.printer_a");
  assert.equal(r.entities.progress, "sensor.printer_a_progress");
  assert.equal(r.entities.preview, "camera.printer_a_preview");
  assert.equal(r.entities.pause, "button.printer_a_pause_job");
  assert.equal(r.entities.resume, null, "missing entities stay null");
  assert.equal(r.entities.camera, null, "the live camera is never guessed");
  for (const k of Object.keys(api.PPC_ENTITIES).concat(api.PPC_EXTRA_ENTITIES)) assert.ok(k in r.entities, k);
});

test("a configured device, a status entity or an override win", () => {
  const hass = { entities: registry(), states: {} };
  assert.equal(api.ppcResolve(hass, { device: "dev_b" }).entities.progress, "sensor.printer_b_progress");
  assert.equal(api.ppcResolve(hass, { status_entity: "sensor.printer_b" }).device, "dev_b");
  const r = api.ppcResolve(hass, { device: "dev_b", progress_entity: "sensor.custom", camera_entity: "camera.live" });
  assert.equal(r.entities.progress, "sensor.custom");
  assert.equal(r.entities.camera, "camera.live");
  assert.equal(r.entities.file, "sensor.printer_b_filename");
});

test("no printer: nothing is resolved", () => {
  const r = api.ppcResolve({ entities: { "sensor.x": { platform: "octoprint", translation_key: "printer_state" } }, states: {} }, {});
  assert.equal(r.device, null);
  assert.equal(r.entities.status, null);
  assert.equal(api.ppcResolve({ states: {} }, {}).entities.status, null);
});

test("device name and model", () => {
  const hass = { devices: { d: { name: "printer", name_by_user: "Workshop", model: null, manufacturer: "Prusa" } } };
  assert.equal(JSON.stringify(api.ppcDeviceInfo(hass, "d")), JSON.stringify({ name: "Workshop", model: "Prusa" }));
  assert.equal(JSON.stringify(api.ppcDeviceInfo(hass, "missing")), JSON.stringify({ name: "", model: "" }));
});

test("state helpers", () => {
  const hass = { states: {
    "sensor.n": { state: "214.6", attributes: { unit_of_measurement: "°C" } },
    "sensor.u": { state: "unknown", attributes: {} },
    "button.never": { state: "unknown", attributes: {} },
    "button.off": { state: "unavailable", attributes: {} }
  } };
  assert.equal(api.ppcNum(hass, "sensor.n"), 214.6);
  assert.equal(api.ppcNum(hass, "sensor.u"), null);
  assert.equal(api.ppcNum(hass, null), null);
  assert.equal(api.ppcStr(hass, "sensor.u"), null);
  assert.equal(api.ppcUnit(hass, "sensor.n", "x"), "°C");
  assert.equal(api.ppcUnit(hass, "sensor.u", "rpm"), "rpm");
  assert.equal(api.ppcButtonOk(hass, "button.never"), true, "a never-pressed button can be pressed");
  assert.equal(api.ppcButtonOk(hass, "button.off"), false);
  assert.equal(api.ppcButtonOk(hass, "button.missing"), false);
});

test("durations, numbers and escaping", () => {
  assert.equal(api.ppcDuration("en", 45 * 60000), "45 min");
  assert.equal(api.ppcDuration("en", 125 * 60000), "2h 05m");
  assert.equal(api.ppcDuration("it", 27 * 3600000), "1g 3h");
  assert.equal(api.ppcDuration("en", -5), "0 min");
  assert.equal(api.ppcFormatNumber("it", 0.4, 1), "0,4");
  assert.equal(api.ppcFormatNumber("en", 6250, 0), "6,250");
  assert.equal(api.ppcDecimals(0.25), 2);
  assert.equal(api.ppcEsc("<b a=\"1\">&'"), "&lt;b a=&quot;1&quot;&gt;&amp;&#39;");
  assert.equal(api.ppcSpin(6000), "0.50");
  assert.equal(api.ppcSpin(100), "3.00");
});

test("remaining time and estimated end", () => {
  const now = Date.parse("2026-03-02T10:00:00Z");
  const hass = { locale: { language: "en", time_format: "24" }, states: {
    "sensor.finish": { state: "2026-03-02T12:05:00+00:00", attributes: {} },
    "sensor.soon": { state: "2026-03-02T10:00:20+00:00", attributes: {} },
    "sensor.next": { state: "2026-03-03T08:30:00+00:00", attributes: {} }
  } };
  const a = api.ppcEta(hass, "sensor.finish", "en", now);
  assert.equal(a.left, "2h 05m");
  assert.equal(a.end, "12:05");
  assert.equal(api.ppcEta(hass, "sensor.soon", "it", now).left, "a momenti");
  assert.match(api.ppcEta(hass, "sensor.next", "en", now).end, /^Tue 08:30$/);
  assert.equal(api.ppcEta(hass, "sensor.missing", "en", now), null);
});

test("history parsing and chart paths", () => {
  const h = api.ppcParseHistory([
    [{ entity_id: "sensor.n", state: "20", last_changed: "2026-03-02T09:00:00Z" },
      { state: "215", last_changed: "2026-03-02T09:30:00Z" }, { state: "unavailable", last_changed: "2026-03-02T09:40:00Z" }],
    []
  ]);
  assert.equal(Object.keys(h).join(), "sensor.n");
  assert.equal(h["sensor.n"].length, 2);
  const t0 = Date.parse("2026-03-02T09:00:00Z");
  const t1 = Date.parse("2026-03-02T10:00:00Z");
  assert.equal(api.ppcPath(h["sensor.n"], t0, t1, 20, 215, false), "M0.0 38.0 L50.0 2.0 L100 2.0");
  assert.equal(api.ppcPath([[t0, 0], [t1, 10]], t0, t1, 0, 10, true), "M0.0 38.0 L100.0 38.0 L100.0 2.0 L100 2.0");
  assert.equal(api.ppcChartSvg([], [], t0, t1, "red"), "");
  assert.match(api.ppcChartSvg(h["sensor.n"], [], t0, t1, "red"), /stroke="red"/);
});

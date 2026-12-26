// Unit tests for the pure logic of the card. Run with: npm test
// The card file is loaded in a sandbox with minimal DOM stubs, then its
// top-level functions are exercised directly.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { checkEncoding } from "./check-encoding.mjs";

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
  " ppcParseHistory, ppcEditorSchema, PPC_SLOT_STATES, PPC_MAT_KEYS, ppcRaw, ppcMatList, ppcSlotState, ppcSlots," +
  " ppcLoadedCount, ppcMatSig, ppcSlotAdd, ppcSlotRemove, ppcSlotMove, ppcSuggestActive, ppcSlotEdit," +
  " ppcMaterialsSchema, ppcSlotSchema, PPC_NOZ_KEYS, PPC_NOZ_SIZES, ppcFlag, ppcNozzleNumber, ppcDiameterText," +
  " ppcNozzleDot, ppcNozzleShowsDiameter, ppcNozzle, ppcNozSig, ppcNozzleTwins, ppcNozzleEdit, ppcNozzleSchema," +
  " ppcMaterialsVisible, ppcPreviewRatio, ppcSecHead, ppcActiveSlot, ppcSecToggle, PPC_NOZ_ENTITIES, ppcOpenOption, PPC_CARD_NAME, PPC_CARD_DESCRIPTION, PPC_BANNER_COLOR };",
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

test("the card registers itself in the card picker as an unofficial card", () => {
  assert.equal(ctx.window.customCards.length, 1);
  const c = ctx.window.customCards[0];
  assert.equal(c.type, "prusalink-printer-card", "the tag never changes");
  assert.equal(c.preview, true);
  assert.equal(c.name, "Printer Card for PrusaLink");
  assert.equal(c.description, "Unofficial community card for 3D printers connected through the PrusaLink integration, " +
    "with optional MMU and nozzle data from the Prusa Connect (on-premise) integration: camera, progress, " +
    "temperatures and job controls.");
  assert.doesNotMatch(c.name + " " + c.description, /\b(official|certified|endorsed|approved)\b/i);
});

test("the console banner does not use the Prusa brand orange", () => {
  assert.notEqual(api.PPC_BANNER_COLOR.toLowerCase(), "#fa6831");
  assert.ok(!/fa6831/i.test(src));
  assert.match(src, /"PRUSALINK-PRINTER-CARD/, "the console prefix stays");
});

test("no wording that suggests an official product", () => {
  const texts = Object.values(api.PPC_I18N).flatMap((d) => Object.values(d)).join("\n");
  assert.doesNotMatch(texts, /\b(official|ufficiale|certified|certificat|endorsed|approvat|supported by|made for prusa)/i);
});

test("source file is clean UTF-8 (no BOM, LF, no invisible characters)", () => {
  const file = new URL("../dist/prusalink-printer-card.js", import.meta.url);
  assert.deepEqual(checkEncoding(readFileSync(file)), []);
});

test("the encoding check rejects invisible, bidirectional and malformed text", () => {
  assert.deepEqual(checkEncoding('const s = "Düse 0.4 mm · 215 °C — ok";\n'), []);
  const cases = [
    ["bidi override", 'const s = "a\u202Eb";\n', "1:13 U+202E"],
    ["zero-width space", 'x\n"a\u200Bb"\n', "2:3 U+200B"],
    ["byte order mark", '\uFEFFconst s = 1;\n', "1:1 U+FEFF"],
    ["no-break space", 'const\u00A0s = 1;\n', "1:6 U+00A0"],
    ["CRLF", "const s = 1;\r\nconst t = 2;\n", "1:13 U+000D"],
    ["control character", 'const s = "\u0007";\n', "1:12 U+0007"]
  ];
  for (const [name, text, where] of cases) {
    const problems = checkEncoding(text);
    assert.ok(problems.some((p) => p.startsWith(where)), name + ": " + JSON.stringify(problems));
  }
  assert.match(checkEncoding(Buffer.from([0x61, 0xc3, 0x28, 0x0a]))[0], /invalid UTF-8/);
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

test("labels of the open options", () => {
  const want = { en: "Section open when the card opens", it: "Sezione aperta all'apertura della card",
    de: "Abschnitt beim Öffnen der Karte aufgeklappt" };
  for (const [lang, text] of Object.entries(want)) {
    assert.equal(api.PPC_I18N[lang].ed_materials_open, text);
    assert.equal(api.PPC_I18N[lang].ed_nozzle_open, text);
  }
  const names = (schema) => plain(schema.map((s) => s.name)).slice(0, 2);
  assert.deepEqual(names(api.ppcMaterialsSchema()), ["show_materials", "materials_open"]);
  assert.deepEqual(names(api.ppcNozzleSchema()), ["show_nozzle", "nozzle_open"]);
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
  walk(api.ppcMaterialsSchema());
  walk(api.ppcSlotSchema());
  walk(api.ppcNozzleSchema());
  for (const k of api.PPC_NOZ_KEYS) assert.ok(names.includes(k), k);
  for (const k of api.PPC_MAT_KEYS.filter((k) => k !== "materials")) assert.ok(names.includes(k), k);
  for (const key of Object.keys(api.PPC_ENTITIES)) assert.ok(names.includes(key + "_entity"), key);
  for (const lang of Object.keys(api.PPC_I18N)) {
    for (const n of names) assert.ok(api.PPC_I18N[lang]["ed_" + n], lang + ": ed_" + n);
  }
});

test("language follows Home Assistant, then the browser, then English", () => {
  assert.equal(api.ppcLang({ locale: { language: "it" } }), "it");
  assert.equal(api.ppcLang({ locale: { language: "it-IT" } }), "it");
  assert.equal(api.ppcLang({ language: "it_CH" }), "it");
  assert.equal(api.ppcLang({ locale: { language: "de-AT" } }), "de");
  assert.equal(api.ppcLang({ locale: { language: "fr" } }), "en");
  assert.equal(api.ppcLang(null), "en");
  assert.equal(api.ppcLocale({ language: "it_CH" }), "it-CH");
});

test("translation with placeholders and fallback", () => {
  assert.equal(api.ppcT("it", "started_at", { time: "10:05" }), "avviata alle 10:05");
  assert.equal(api.ppcT("de", "started_at", { time: "10:05" }), "gestartet um 10:05");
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

/* ------------------------------------------------------------------ */
/* Material slots                                                      */
/* ------------------------------------------------------------------ */

/* Five slots PETG / PLA / empty / PLA / PLA, slot 2 active. */
function slotHass(over) {
  const st = (v) => ({ state: v, attributes: {} });
  const states = {
    "sensor.printer": st("printing"),
    "sensor.feeder": st("unknown"),
    "sensor.mmu_slot_1_material": st("PETG"),
    "sensor.mmu_slot_2_material": st("PLA"),
    "sensor.mmu_slot_3_material": st("unknown"),
    "sensor.mmu_slot_4_material": st("PLA"),
    "sensor.mmu_slot_5_material": st("PLA"),
    "binary_sensor.mmu_slot_1_active": st("off"),
    "binary_sensor.mmu_slot_2_active": st("on"),
    "binary_sensor.mmu_slot_3_active": st("off"),
    "binary_sensor.mmu_slot_4_active": st("off"),
    "binary_sensor.mmu_slot_5_active": st("off")
  };
  for (const [k, v] of Object.entries(over || {})) {
    if (v === null) delete states[k];
    else states[k] = st(v);
  }
  return { states };
}
const slotConfig = () => ({
  feeder_entity: "sensor.feeder",
  materials: [1, 2, 3, 4, 5].map((n) => ({
    material_entity: "sensor.mmu_slot_" + n + "_material",
    active_entity: "binary_sensor.mmu_slot_" + n + "_active"
  }))
});
/* values from the sandbox come from another realm: compare plain copies */
const plain = (x) => JSON.parse(JSON.stringify(x));
const states = (hass, cfg) => plain(api.ppcSlots(hass, cfg || slotConfig(), "sensor.printer").map((s) => s.state));

test("slot states: loaded, active, empty", () => {
  assert.deepEqual(states(slotHass()), ["loaded", "active", "empty", "loaded", "loaded"]);
  const s = api.ppcSlots(slotHass(), slotConfig(), "sensor.printer");
  assert.equal(s[0].material, "PETG");
  assert.equal(s[2].material, null, "an empty slot has no material text");
  for (const v of ["", "none", "None", "null", "---"]) {
    assert.equal(states(slotHass({ "sensor.mmu_slot_3_material": v }))[2], "empty", JSON.stringify(v));
  }
});

test("slot state priority: error > feeding > active > loaded > empty > unavailable", () => {
  const slot = { material_entity: "sensor.mmu_slot_2_material", active_entity: "binary_sensor.mmu_slot_2_active" };
  const at = (over, feeder) => api.ppcSlotState(slotHass(over), slot, "sensor.printer", feeder === undefined ? "sensor.feeder" : feeder);
  assert.equal(at({ "sensor.printer": "error", "sensor.feeder": "loading" }), "error");
  assert.equal(at({ "sensor.printer": "attention" }), "error");
  assert.equal(at({ "sensor.feeder": "loading" }), "feeding");
  assert.equal(at({ "sensor.feeder": "loading" }, null), "active", "no feeder entity configured");
  for (const v of ["unknown", "unavailable", ""]) assert.equal(at({ "sensor.feeder": v }), "active", JSON.stringify(v));
  assert.equal(at({ "sensor.feeder": "loading", "sensor.mmu_slot_2_material": "unavailable" }), "feeding",
    "an active slot wins over an unavailable material");
  assert.equal(at({ "binary_sensor.mmu_slot_2_active": "off" }), "loaded");
  assert.equal(at({ "binary_sensor.mmu_slot_2_active": "off", "sensor.printer": "error" }), "loaded",
    "a printer error colours only the active slot");
  assert.equal(at({ "binary_sensor.mmu_slot_2_active": "unavailable", "sensor.mmu_slot_2_material": "unknown" }), "empty");
  assert.equal(at({ "binary_sensor.mmu_slot_2_active": "off", "sensor.mmu_slot_2_material": "unavailable" }), "unavailable");
});

test("a slot without active_entity is never active", () => {
  const cfg = { feeder_entity: "sensor.feeder", materials: [{ material_entity: "sensor.mmu_slot_2_material" }] };
  assert.deepEqual(states(slotHass({ "sensor.feeder": "loading", "sensor.printer": "error" }), cfg), ["loaded"]);
  const s = api.ppcSlots(slotHass(), cfg, "sensor.printer")[0];
  assert.equal(s.active_entity, null);
});

test("missing entities become unavailable slots, without errors", () => {
  const cfg = { materials: [
    { material_entity: "sensor.does_not_exist", active_entity: "binary_sensor.does_not_exist" },
    { material_entity: "sensor.mmu_slot_1_material", active_entity: "binary_sensor.does_not_exist" }
  ] };
  assert.deepEqual(states(slotHass(), cfg), ["unavailable", "loaded"]);
  assert.deepEqual(plain(api.ppcSlots({}, cfg, null).map((s) => s.state)), ["unavailable", "unavailable"]);
  assert.deepEqual(states(slotHass({ "sensor.mmu_slot_1_material": null }), slotConfig())[0], "unavailable");
});

test("no slots: empty list, items without material_entity are ignored", () => {
  assert.equal(api.ppcSlots(slotHass(), {}, "sensor.printer").length, 0);
  assert.equal(api.ppcSlots(slotHass(), { materials: [] }, "sensor.printer").length, 0);
  assert.equal(api.ppcSlots(slotHass(), { materials: "sensor.x" }, "sensor.printer").length, 0);
  assert.equal(api.ppcSlots(slotHass(), { materials: [{}, null, { name: "A" }, "x"] }, "sensor.printer").length, 0);
  assert.equal(api.ppcMatList({ materials: {} }).length, 0);
});

test("loaded count: loaded + active + feeding + error", () => {
  const n = (over) => api.ppcLoadedCount(api.ppcSlots(slotHass(over), slotConfig(), "sensor.printer"));
  assert.equal(n(), 4);
  assert.equal(n({ "sensor.feeder": "loading" }), 4);
  assert.equal(n({ "sensor.printer": "error" }), 4);
  assert.equal(n({ "sensor.mmu_slot_5_material": "unavailable" }), 3);
  assert.equal(n({ "sensor.mmu_slot_1_material": "" }), 3);
  assert.equal(api.ppcLoadedCount([]), 0);
});

test("the slot in use is the first active, feeding or error slot", () => {
  const pick = (...list) => {
    const s = api.ppcActiveSlot(list.map((state, i) => ({ state, name: String(i + 1) })));
    return s && s.name;
  };
  assert.equal(pick(), null);
  assert.equal(pick("loaded", "empty", "unavailable"), null);
  assert.equal(pick("loaded", "active"), "2");
  assert.equal(pick("loaded", "empty", "feeding"), "3");
  assert.equal(pick("error", "loaded"), "1");
  assert.equal(pick("loaded", "feeding", "active", "error"), "2", "the first one wins");
});

test("slot names default to the position in the list", () => {
  const cfg = { materials: [
    { material_entity: "sensor.mmu_slot_1_material" },
    { material_entity: "sensor.mmu_slot_2_material", name: "Left" },
    {},
    { material_entity: "sensor.mmu_slot_4_material", name: 7 },
    { material_entity: "sensor.mmu_slot_5_material", name: "  " }
  ] };
  assert.deepEqual(plain(api.ppcSlots(slotHass(), cfg, "sensor.printer").map((s) => s.name)), ["1", "Left", "7", "5"]);
});

test("every slot state has a colour from the theme and a label", () => {
  assert.deepEqual(plain(Object.keys(api.PPC_SLOT_STATES)), ["error", "feeding", "active", "loaded", "empty", "unavailable"]);
  for (const [st, look] of Object.entries(api.PPC_SLOT_STATES)) {
    assert.match(look[0], /^var\(--[a-z-]+-color, #[0-9a-f]{6}\)$/, st);
    assert.ok(api.PPC_I18N.en[look[1]], st);
  }
  assert.equal(api.ppcT("it", "loaded_count", { n: 4, t: 5 }), "4 di 5 slot caricati");
  assert.equal(api.ppcT("en", "slot", { name: "2" }), "Slot 2");
});

test("the materials signature follows only the entities of the section", () => {
  const sig = (over, cfg) => api.ppcMatSig(slotHass(over), cfg || slotConfig(), "sensor.printer");
  const base = sig();
  assert.equal(sig({ "sensor.unrelated": "1" }), base);
  assert.notEqual(sig({ "sensor.mmu_slot_3_material": "ASA" }), base);
  assert.notEqual(sig({ "binary_sensor.mmu_slot_1_active": "on" }), base);
  assert.notEqual(sig({ "sensor.feeder": "loading" }), base);
  assert.notEqual(sig({ "sensor.printer": "error" }), base);
  assert.notEqual(sig({ "sensor.mmu_slot_5_material": null }), sig({ "sensor.mmu_slot_5_material": "unavailable" }));
  const named = slotConfig();
  named.materials[0] = Object.assign({}, named.materials[0], { name: "A" });
  assert.notEqual(sig({}, named), base);
});

test("editor list helpers return new arrays and never change the input", () => {
  const a = { material_entity: "sensor.a" };
  const b = { material_entity: "sensor.b" };
  const c = { material_entity: "sensor.c" };
  const list = Object.freeze([a, b, c].map((x) => Object.freeze(x)));
  const added = api.ppcSlotAdd(list);
  assert.equal(added.length, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(added[3])), {});
  assert.deepEqual(api.ppcSlotRemove(list, 1), [a, c]);
  assert.deepEqual(api.ppcSlotMove(list, 0, 1), [b, a, c]);
  assert.deepEqual(api.ppcSlotMove(list, 2, -1), [a, c, b]);
  const same = api.ppcSlotMove(list, 0, -1);
  assert.deepEqual(same, [a, b, c]);
  assert.notEqual(same, list, "always a new array");
  assert.deepEqual(api.ppcSlotMove(list, 2, 1), [a, b, c]);
  assert.equal(list.length, 3);
});

test("editor: the matching active entity is proposed only if it exists", () => {
  const hass = slotHass();
  assert.equal(api.ppcSuggestActive(hass, "sensor.mmu_slot_2_material"), "binary_sensor.mmu_slot_2_active");
  assert.equal(api.ppcSuggestActive(hass, "sensor.mmu_slot_9_material"), null);
  assert.equal(api.ppcSuggestActive(hass, "sensor.printer"), null);
  assert.equal(api.ppcSuggestActive(hass, undefined), null);
  const list = Object.freeze([Object.freeze({ name: "X" })]);
  const out = api.ppcSlotEdit(hass, list, 0, { material_entity: "sensor.mmu_slot_2_material", name: "X" });
  assert.deepEqual(JSON.parse(JSON.stringify(out)),
    [{ material_entity: "sensor.mmu_slot_2_material", active_entity: "binary_sensor.mmu_slot_2_active", name: "X" }]);
  const none = api.ppcSlotEdit(hass, [{}], 0, { material_entity: "sensor.mmu_slot_9_material" });
  assert.deepEqual(JSON.parse(JSON.stringify(none)), [{ material_entity: "sensor.mmu_slot_9_material" }]);
  const kept = api.ppcSlotEdit(hass, [{}], 0, { material_entity: "sensor.mmu_slot_2_material", active_entity: "binary_sensor.mine" });
  assert.equal(kept[0].active_entity, "binary_sensor.mine", "a chosen active entity is never replaced");
  const cleared = api.ppcSlotEdit(hass, [{ material_entity: "sensor.mmu_slot_2_material", active_entity: "binary_sensor.mmu_slot_2_active" }],
    0, { material_entity: "sensor.mmu_slot_2_material", name: "" });
  assert.deepEqual(JSON.parse(JSON.stringify(cleared)), [{ material_entity: "sensor.mmu_slot_2_material" }],
    "clearing the active entity of an unchanged material does not bring it back; empty names are dropped");
});

/* ------------------------------------------------------------------ */
/* Nozzle                                                              */
/* ------------------------------------------------------------------ */

const NOZ = {
  nozzle_diameter_entity: "sensor.printer_tool_1_nozzle_diameter",
  nozzle_hardened_entity: "binary_sensor.printer_tool_1_hardened_nozzle",
  nozzle_high_flow_entity: "binary_sensor.printer_tool_1_high_flow_nozzle"
};
function nozHass(dia, hard, flow) {
  const states = {};
  const put = (id, v, unit) => { if (v !== null) states[id] = { state: v, attributes: unit ? { unit_of_measurement: unit } : {} }; };
  put(NOZ.nozzle_diameter_entity, dia, "mm");
  put(NOZ.nozzle_hardened_entity, hard);
  put(NOZ.nozzle_high_flow_entity, flow);
  return { states };
}
const noz = (hass, cfg, lang) => plain(api.ppcNozzle(hass, cfg || NOZ, lang || "en", lang || "en"));

test("nozzle diameter: locale, 1-2 decimals, no trailing zeros, dash when not a number", () => {
  assert.equal(api.ppcDiameterText("it", 0.4, "mm"), "0,4 mm");
  assert.equal(api.ppcDiameterText("en", 0.4, "mm"), "0.4 mm");
  assert.equal(api.ppcDiameterText("it", api.ppcNozzleNumber(nozHass("0.40"), NOZ.nozzle_diameter_entity), "mm"), "0,4 mm");
  assert.equal(api.ppcDiameterText("it", 0.25, "mm"), "0,25 mm");
  assert.equal(api.ppcDiameterText("en", 1, "mm"), "1.0 mm");
  assert.equal(api.ppcDiameterText("en", 0.123, undefined), "0.12 mm");
  for (const v of ["unknown", "unavailable", "abc", ""]) {
    assert.equal(api.ppcNozzleNumber(nozHass(v), NOZ.nozzle_diameter_entity), null, JSON.stringify(v));
  }
  assert.equal(api.ppcNozzleNumber(nozHass(null), NOZ.nozzle_diameter_entity), null, "missing entity");
  assert.equal(api.ppcDiameterText("it", null, "mm"), "\u2014");
  assert.equal(noz(nozHass("0.6", "on", "on"), NOZ, "it").cols[0].value, "0,6 mm");
  const unit = nozHass("400");
  unit.states[NOZ.nozzle_diameter_entity].attributes.unit_of_measurement = "\u00b5m";
  assert.equal(noz(unit, { nozzle_diameter_entity: NOZ.nozzle_diameter_entity }).cols[0].value, "400.0 \u00b5m", "unit of the entity");
});

test("nozzle scale: the nearest dot is highlighted, a title only when inexact", () => {
  assert.deepEqual(plain(api.PPC_NOZ_SIZES.map((d) => d[1])), [4, 6, 8, 10]);
  assert.equal(api.ppcNozzleDot(0.25), 0);
  assert.equal(api.ppcNozzleDot(0.4), 1);
  assert.equal(api.ppcNozzleDot(0.6), 2);
  assert.equal(api.ppcNozzleDot(0.8), 3);
  assert.equal(api.ppcNozzleDot(0.5), 2, "a tie goes to the larger nozzle");
  assert.equal(api.ppcNozzleDot(0.45), 1);
  assert.equal(api.ppcNozzleDot(0.3), 0);
  assert.equal(api.ppcNozzleDot(1.2), 3);
  assert.equal(api.ppcNozzleDot(0.1), 0);
  assert.equal(api.ppcNozzleDot(null), -1);
  const exact = noz(nozHass("0.4"), NOZ, "it").cols[0];
  assert.equal(exact.dot, 1);
  assert.equal(exact.title, "");
  const mid = noz(nozHass("0.5"), NOZ, "it").cols[0];
  assert.equal(mid.dot, 2);
  assert.equal(mid.title, "0,5 mm");
  assert.equal(noz(nozHass("unknown"), NOZ).cols[0].dot, -1);
});

test("hardened and high-flow: on, off, unknown, unavailable", () => {
  const cols = (h, f, lang) => noz(nozHass("0.4", h, f), NOZ, lang).cols.slice(1)
    .map((c) => [c.state, c.icon, c.value, c.detail, c.aria].join("|"));
  assert.deepEqual(cols("on", "off", "it"), [
    "on|mdi:diamond-stone|Indurito|CF / GF ok|Indurito",
    "off|mdi:speedometer-slow|Standard|Portata normale|Flusso standard"]);
  assert.deepEqual(cols("off", "on", "en"), [
    "off|mdi:diamond-stone|Standard|No abrasives|Standard tip",
    "on|mdi:speedometer|High-flow|High flow rate|High-flow"]);
  for (const v of ["unknown", "unavailable", null]) {
    assert.deepEqual(cols(v, v, "en"), [
      "unknown|mdi:diamond-stone|\u2014||Tip unknown",
      "unknown|mdi:speedometer-slow|\u2014||Flow unknown"], "not known is never shown as false: " + v);
  }
  assert.equal(api.ppcFlag(nozHass(null, "on"), NOZ.nozzle_hardened_entity), true);
  assert.equal(api.ppcFlag(nozHass(null, "off"), NOZ.nozzle_hardened_entity), false);
  assert.equal(api.ppcFlag(nozHass(null, "unknown"), NOZ.nozzle_hardened_entity), null);
});

test("nozzle columns: one per configured entity, summary for screen readers", () => {
  const keys = (cfg) => noz(nozHass("0.4", "on", "off"), cfg).cols.map((c) => c.key);
  assert.deepEqual(keys(NOZ), ["diameter", "tip", "flow"]);
  assert.deepEqual(keys({ nozzle_high_flow_entity: NOZ.nozzle_high_flow_entity }), ["flow"]);
  assert.deepEqual(keys({ nozzle_diameter_entity: NOZ.nozzle_diameter_entity, nozzle_high_flow_entity: NOZ.nozzle_high_flow_entity }),
    ["diameter", "flow"]);
  assert.deepEqual(keys({ nozzle_hardened_entity: "binary_sensor.missing" }), ["tip"], "a missing entity is still a column");
  assert.equal(noz(nozHass("0.4", "on", "off"), NOZ, "it").summary, "Ugello 0,4 mm, indurito, flusso standard");
  assert.equal(noz(nozHass("unknown", "off", "on"), NOZ, "en").summary, "Nozzle diameter unknown, standard tip, high-flow");
});

test("nozzle section hidden without entities or with show_nozzle false; no discovery", () => {
  const hass = nozHass("0.4", "on", "off");
  assert.equal(api.ppcNozzle(hass, {}, "en", "en"), null);
  assert.equal(api.ppcNozzle(hass, Object.assign({ show_nozzle: false }, NOZ), "en", "en"), null);
  assert.equal(api.ppcNozzle(hass, { nozzle_diameter_entity: "" }, "en", "en"), null);
  assert.equal(api.ppcNozSig(hass, Object.assign({ show_nozzle: false }, NOZ), "en"), "");
  /* a PrusaLink printer with a discovered nozzle diameter does not create the section */
  const pl = { entities: { "sensor.p": { platform: "prusalink", device_id: "d", translation_key: "printer_state" },
    "sensor.p_d": { platform: "prusalink", device_id: "d", translation_key: "nozzle_diameter" } }, states: { "sensor.p_d": { state: "0.4", attributes: {} } } };
  assert.equal(api.ppcResolve(pl, {}).entities.nozzle_diameter, "sensor.p_d");
  assert.equal(api.ppcNozzle(pl, {}, "en", "en"), null);
});

test("the nozzle diameter tile of the details is hidden only when the section shows the diameter", () => {
  assert.equal(api.ppcNozzleShowsDiameter(NOZ), true);
  assert.equal(api.ppcNozzleShowsDiameter({}), false);
  assert.equal(api.ppcNozzleShowsDiameter({ nozzle_hardened_entity: NOZ.nozzle_hardened_entity }), false);
  assert.equal(api.ppcNozzleShowsDiameter(Object.assign({ show_nozzle: false }, NOZ)), false);
});

test("the nozzle signature follows its entities and the locale", () => {
  const base = api.ppcNozSig(nozHass("0.4", "on", "off"), NOZ, "en");
  assert.equal(api.ppcNozSig(Object.assign(nozHass("0.4", "on", "off"), {}), NOZ, "en"), base);
  assert.notEqual(api.ppcNozSig(nozHass("0.6", "on", "off"), NOZ, "en"), base);
  assert.notEqual(api.ppcNozSig(nozHass("0.4", "unknown", "off"), NOZ, "en"), base);
  assert.notEqual(api.ppcNozSig(nozHass("0.4", "on", null), NOZ, "en"), base);
  assert.notEqual(api.ppcNozSig(nozHass("0.4", "on", "off"), NOZ, "it"), base);
});

test("nozzle_open is not an entity: the signature does not depend on it", () => {
  assert.deepEqual(plain(api.PPC_NOZ_ENTITIES), ["nozzle_diameter_entity", "nozzle_hardened_entity", "nozzle_high_flow_entity"]);
  const hass = nozHass("0.4", "on", "off");
  const base = api.ppcNozSig(hass, NOZ, "en");
  assert.equal(base, "sensor.printer_tool_1_nozzle_diameter=0.4~mm|binary_sensor.printer_tool_1_hardened_nozzle=on~|" +
    "binary_sensor.printer_tool_1_high_flow_nozzle=off~#en");
  for (const open of [true, false]) assert.equal(api.ppcNozSig(hass, Object.assign({ nozzle_open: open }, NOZ), "en"), base);
});

test("both sections are open by default", () => {
  assert.equal(api.PPC_DEFAULTS.materials_open, true);
  assert.equal(api.PPC_DEFAULTS.nozzle_open, true);
});

test("editor: false is always written, true only when the option was already there", () => {
  assert.equal(api.ppcOpenOption(undefined, true), undefined);
  assert.equal(api.ppcOpenOption(undefined, undefined), undefined);
  assert.equal(api.ppcOpenOption(undefined, false), false);
  assert.equal(api.ppcOpenOption(true, false), false);
  assert.equal(api.ppcOpenOption(true, true), true);
  assert.equal(api.ppcOpenOption(false, true), true);
  assert.equal(api.ppcOpenOption(false, undefined), false, "a value that is not given stays");
});

test("editor: changing a nozzle entity keeps nozzle_open", () => {
  const all = nozHass("0.4", "on", "off");
  const edit = (prev, value) => plain(api.ppcNozzleEdit(all, prev, value));
  const id = { nozzle_diameter_entity: "sensor.other" };
  assert.deepEqual(edit({ nozzle_open: false }, Object.assign({ show_nozzle: true, nozzle_open: false }, id)),
    Object.assign({ show_nozzle: true, nozzle_open: false }, id));
  assert.deepEqual(edit({ nozzle_open: false }, id), Object.assign({ show_nozzle: true, nozzle_open: false }, id));
  assert.deepEqual(edit({}, Object.assign({ nozzle_open: true }, id)), Object.assign({ show_nozzle: true }, id));
});

test("editor: the twin entities are proposed only if they exist and the field is empty", () => {
  const all = nozHass("0.4", "on", "off");
  assert.deepEqual(plain(api.ppcNozzleTwins(all, "nozzle_diameter_entity", NOZ.nozzle_diameter_entity)),
    { nozzle_hardened_entity: NOZ.nozzle_hardened_entity, nozzle_high_flow_entity: NOZ.nozzle_high_flow_entity });
  assert.deepEqual(plain(api.ppcNozzleTwins(all, "nozzle_high_flow_entity", NOZ.nozzle_high_flow_entity)),
    { nozzle_diameter_entity: NOZ.nozzle_diameter_entity, nozzle_hardened_entity: NOZ.nozzle_hardened_entity });
  assert.deepEqual(plain(api.ppcNozzleTwins(nozHass("0.4", null, "off"), "nozzle_diameter_entity", NOZ.nozzle_diameter_entity)),
    { nozzle_high_flow_entity: NOZ.nozzle_high_flow_entity }, "only existing twins");
  assert.deepEqual(plain(api.ppcNozzleTwins(all, "nozzle_diameter_entity", "sensor.other_nozzle_diameter")), {}, "no tool_N base");
  const picked = plain(api.ppcNozzleEdit(all, {}, { show_nozzle: true, nozzle_hardened_entity: NOZ.nozzle_hardened_entity }));
  assert.deepEqual(picked, Object.assign({ show_nozzle: true }, NOZ));
  const kept = plain(api.ppcNozzleEdit(all, {}, { nozzle_diameter_entity: NOZ.nozzle_diameter_entity, nozzle_hardened_entity: "binary_sensor.mine" }));
  assert.equal(kept.nozzle_hardened_entity, "binary_sensor.mine", "a chosen entity is never replaced");
  const cleared = plain(api.ppcNozzleEdit(all, NOZ, { show_nozzle: false, nozzle_diameter_entity: NOZ.nozzle_diameter_entity, nozzle_hardened_entity: "" }));
  assert.deepEqual(cleared, { show_nozzle: false, nozzle_diameter_entity: NOZ.nozzle_diameter_entity },
    "clearing a field of an unchanged entity does not bring it back");
});

/* ------------------------------------------------------------------ */
/* Sections, preview, personal data                                    */
/* ------------------------------------------------------------------ */

test("section headings have a label in every language", () => {
  for (const lang of Object.keys(api.PPC_I18N)) {
    for (const k of ["materials", "temperatures", "nozzle", "details"]) assert.ok(api.PPC_I18N[lang][k], lang + "." + k);
  }
  assert.equal(api.ppcT("it", "temperatures"), "Temperature");
  assert.equal(api.ppcT("en", "details"), "Details");
  assert.equal(api.ppcT("it", "details"), "Dettagli");
  assert.equal(api.ppcSecHead("mdi:x", "<b>", "4 of 5"),
    '<div class="sec-h"><ha-icon icon="mdi:x"></ha-icon><span class="sec-t">&lt;b&gt;</span><span class="sec-x">4 of 5</span></div>');
  assert.doesNotMatch(api.ppcSecHead("mdi:x", "T"), /sec-x/);
  assert.match(api.ppcSecToggle("mats", "mdi:x", "<b>", false), /^<button type="button"[^>]* aria-expanded="false" aria-controls="matsb">.*&lt;b&gt;/);
});

test("job preview ratio follows the image, within 4 / 5 and 21 / 9", () => {
  assert.equal(api.ppcPreviewRatio(300, 300), "1 / 1");
  assert.equal(api.ppcPreviewRatio(1920, 1080), "16 / 9");
  assert.equal(api.ppcPreviewRatio(380, 285), "4 / 3");
  assert.equal(api.ppcPreviewRatio(900, 300), "21 / 9", "3:1 is too wide");
  assert.equal(api.ppcPreviewRatio(200, 500), "4 / 5", "2:5 is too tall");
  assert.equal(api.ppcPreviewRatio(400, 500), "4 / 5");
  assert.equal(api.ppcPreviewRatio(0, 300), null);
  assert.equal(api.ppcPreviewRatio(300, 0), null);
  assert.equal(api.ppcPreviewRatio(undefined, undefined), null);
});

test("the PrusaLink material tile is left out only while the materials section is shown", () => {
  const slot = { material_entity: "sensor.mmu_slot_1_material" };
  assert.equal(api.ppcMaterialsVisible({ materials: [slot] }), true);
  assert.equal(api.ppcMaterialsVisible({ show_materials: true, materials: [slot] }), true);
  assert.equal(api.ppcMaterialsVisible({ show_materials: false, materials: [slot] }), false);
  assert.equal(api.ppcMaterialsVisible({}), false);
  assert.equal(api.ppcMaterialsVisible({ materials: [] }), false);
  assert.equal(api.ppcMaterialsVisible({ materials: [{}, { name: "A" }] }), false, "slots without material_entity are ignored");
  assert.equal(api.ppcMaterialsVisible(null), false);
});

/* Tracked files must not carry data of a real installation or person. The
   patterns are built from pieces so that this file does not match itself. */
test("no personal data in the tracked files", () => {
  let files;
  try {
    files = execFileSync("git", ["ls-files"], { cwd: new URL("..", import.meta.url), encoding: "utf8" }).split("\n").filter(Boolean);
  } catch (e) {
    return; /* not a git checkout */
  }
  const root = new URL("..", import.meta.url);
  const bad = [
    ["serial-like entity id", new RegExp("core" + "one_\\d{3,}", "i")],
    ["Windows user path", new RegExp("[A-Z]:" + "\\\\" + "Users" + "\\\\", "i")],
    ["Windows user path", new RegExp("[A-Z]:/" + "Users/[^/\\s]+/", "i")],
    ["home directory", new RegExp("/ho" + "me/[a-z]")],
    ["private network address", new RegExp("\\b(192\\.168|10\\.\\d{1,3}\\.\\d{1,3}|100\\.(6[4-9]|[7-9]\\d|1[01]\\d|12[0-7]))\\.\\d{1,3}\\b")],
    ["tailnet host", new RegExp("\\.ts" + "\\.net\\b", "i")]
  ];
  const email = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g;
  const allowedEmail = (m) => /noreply|no-reply|@example\.(com|org|net)$/i.test(m);
  const problems = [];
  for (const f of files) {
    const buf = readFileSync(new URL(f, root));
    if (/\.(png|jpe?g)$/i.test(f)) {
      /* images: no text, time or EXIF chunks in PNG, no APP1 (EXIF / XMP) or APP13 (IPTC) in JPEG */
      if (/\.png$/i.test(f)) {
        for (let i = 8; i + 8 <= buf.length;) {
          const len = buf.readUInt32BE(i);
          const type = buf.toString("latin1", i + 4, i + 8);
          if (["tEXt", "iTXt", "zTXt", "tIME", "eXIf"].includes(type)) problems.push(f + ": PNG chunk " + type);
          i += 12 + len;
        }
      } else {
        for (let i = 2; i + 4 <= buf.length && buf[i] === 0xff;) {
          const marker = buf[i + 1];
          if (marker === 0xda) break;
          if (marker === 0xe1 || marker === 0xed) problems.push(f + ": JPEG metadata segment");
          i += 2 + buf.readUInt16BE(i + 2);
        }
      }
      continue;
    }
    const text = buf.toString("utf8");
    for (const [what, re] of bad) if (re.test(text)) problems.push(f + ": " + what);
    for (const m of text.match(email) || []) if (!allowedEmail(m)) problems.push(f + ": e-mail address " + m);
  }
  assert.deepEqual(problems, []);
});

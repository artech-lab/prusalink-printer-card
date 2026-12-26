// End-to-end test in a real browser engine, with a simulated Home Assistant.
// Requires the dev dependencies:  npm install && npx playwright install chromium
// Run with:  npm run test:e2e   (a few seconds; CHROME_PATH=/path/to/chrome to use another browser)
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const CARD = fileURLToPath(new URL("../dist/prusalink-printer-card.js", import.meta.url));

const STUBS = `
<style>body{margin:0;padding:16px;background:#111;font-family:sans-serif;
  --primary-color:#03a9f4;--primary-text-color:#e1e1e1;--secondary-text-color:#9b9b9b;
  --card-background-color:#1c1c1c;--divider-color:rgba(225,225,225,.12);}
  #host{width:420px}</style>
<div id="host"></div>
<script>
customElements.define("ha-card", class extends HTMLElement {
  constructor(){ super(); this.attachShadow({mode:"open"}).innerHTML = '<slot></slot>'; }
});
customElements.define("ha-icon", class extends HTMLElement {});
customElements.define("ha-form", class extends HTMLElement {});
window.makeHass = function (lang, state) {
  const log = { services: [], api: [], more: [] };
  window.__log = log;
  const ents = {}, states = {};
  const add = function (id, key, value) {
    if (key) ents[id] = { entity_id: id, device_id: "dev1", platform: "prusalink", translation_key: key };
    states[id] = { state: String(value), attributes: {} };
  };
  add("sensor.printer", "printer_state", state);
  add("sensor.printer_progress", "progress", 40);
  add("sensor.printer_filename", "filename", "<b>part</b>.bgcode");
  add("sensor.printer_material", "material", "PLA");
  add("sensor.printer_nozzle", "nozzle_temperature", 215);
  add("sensor.printer_print_finish", "print_finish", new Date(Date.now() + 3600000).toISOString());
  add("button.printer_pause", "pause_job", "unknown");
  add("button.printer_resume", "resume_job", "unavailable");
  add("button.printer_cancel", "cancel_job", "unknown");
  add("sensor.other", null, 1);
  /* MMU slots, chosen by hand (not PrusaLink): PETG / PLA / empty / PLA / PLA, slot 2 active */
  ["PETG", "PLA", "unknown", "PLA", "PLA"].forEach(function (m, i) {
    add("sensor.mmu_slot_" + (i + 1) + "_material", null, m);
    add("binary_sensor.mmu_slot_" + (i + 1) + "_active", null, i === 1 ? "on" : "off");
  });
  add("sensor.mmu_feeder", null, "unknown");
  add("sensor.printer_nozzle_diameter", "nozzle_diameter", 0.4);
  /* nozzle of a tool, chosen by hand (not PrusaLink) */
  add("sensor.printer_tool_1_nozzle_diameter", null, "0.4");
  states["sensor.printer_tool_1_nozzle_diameter"].attributes.unit_of_measurement = "mm";
  add("binary_sensor.printer_tool_1_hardened_nozzle", null, "on");
  add("binary_sensor.printer_tool_1_high_flow_nozzle", null, "off");
  return {
    language: lang, locale: { language: lang }, states: states, entities: ents,
    devices: { dev1: { name: "Test printer", model: "FDM printer", manufacturer: "Demo" } },
    callApi: async function (method, path) { log.api.push(path); return []; },
    callService: async function (domain, service, data) { log.services.push(domain + "." + service + " " + data.entity_id); }
  };
};
window.mount = function (config, hass) {
  const card = document.createElement("prusalink-printer-card");
  card.setConfig(Object.assign({ type: "custom:prusalink-printer-card" }, config));
  card.addEventListener("hass-more-info", function (ev) { window.__log.more.push(ev.detail.entityId); });
  document.getElementById("host").innerHTML = "";
  document.getElementById("host").appendChild(card);
  card.hass = hass;
  window.card = card;
  return card;
};
</script>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.setContent(STUBS);
await page.addScriptTag({ path: CARD });
const q = (sel) => page.evaluate((s) => {
  const el = window.card.shadowRoot.querySelector(s);
  return el ? el.textContent.trim() : null;
}, sel);

// 1. discovery and rendering without configuration
await page.evaluate(() => window.mount({}, window.makeHass("en", "printing")));
assert.equal(await q("#name"), "Test printer");
assert.equal(await q("#pilltx"), "Printing");
assert.equal(await q("#big"), "40%");
assert.equal(await page.evaluate(() => window.card.shadowRoot.getElementById("pct")), null, "no percentage on the image");
assert.equal(await q("#file"), "<b>part</b>.bgcode", "file names are text, not HTML");
assert.match(await q("#chnv"), /^215/);
assert.ok((await q('[data-key="remaining"] .v')).startsWith("1h") || (await q('[data-key="remaining"] .v')) === "60 min");
assert.equal(await q('[data-key="material"] .v'), "PLA");
assert.ok((await page.evaluate(() => window.__log.api[0])).includes("filter_entity_id=sensor.printer_nozzle"));
console.log("ok - discovery and rendering");

// 2. a never-pressed button is enabled and pressing it calls the service
const buttons = await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("#acts button")]
  .map((b) => b.dataset.action + (b.disabled ? ":off" : ":on")));
assert.deepEqual(buttons, ["pause:on", "cancel:on"]);
await page.evaluate(() => window.card.shadowRoot.querySelector('button[data-action="pause"]').click());
assert.deepEqual(await page.evaluate(() => window.__log.services), ["button.press button.printer_pause"]);
console.log("ok - pause");

// 3. cancel needs a confirmation, and survives a state update in between
await page.evaluate(() => window.card.shadowRoot.querySelector('button[data-action="cancel"]').click());
assert.equal(await q('button[data-action="cancel"]'), "Confirm?");
await page.evaluate(() => { window.card.hass = window.card._hass; });
await page.evaluate(() => window.card.shadowRoot.querySelector('button[data-action="cancel"]').click());
assert.equal((await page.evaluate(() => window.__log.services)).pop(), "button.press button.printer_cancel");
assert.equal(await q('button[data-action="cancel"]'), "Cancel");
console.log("ok - cancel with confirmation");

// 4. more-info from a click and from the keyboard
await page.evaluate(() => window.card.shadowRoot.getElementById("head").click());
await page.evaluate(() => window.card.shadowRoot.querySelector('[data-key="material"]').dispatchEvent(
  new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true })));
assert.deepEqual(await page.evaluate(() => window.__log.more), ["sensor.printer", "sensor.printer_material"]);
console.log("ok - more-info");

// 5. Italian, paused, overrides
await page.evaluate(() => window.mount({ name: "Officina", subtitle: "", progress_entity: "sensor.other" },
  window.makeHass("it", "paused")));
assert.equal(await q("#name"), "Officina");
assert.equal(await q("#sub"), "In pausa");
assert.equal(await q("#big"), "1%");
assert.deepEqual(await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("#acts button")]
  .map((b) => b.textContent.trim() + (b.disabled ? ":off" : ":on"))), ["Riprendi:off", "Annulla:on"]);
console.log("ok - Italian and overrides");

// 6. no printer
await page.evaluate(() => { const h = window.makeHass("en", "idle"); h.entities = {}; window.mount({}, h); });
assert.equal(await q(".empty .t"), "No PrusaLink printer found");
console.log("ok - empty state");

// 7. materials section: five slots, states, count, scenes
const MATS = {
  feeder_entity: "sensor.mmu_feeder",
  materials: [1, 2, 3, 4, 5].map((n) => ({ material_entity: "sensor.mmu_slot_" + n + "_material",
    active_entity: "binary_sensor.mmu_slot_" + n + "_active" }))
};
const slots = () => page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("#mats .slot")].map((el) => ({
  state: el.dataset.state, name: el.querySelector(".sl").textContent, material: el.querySelector(".mn").textContent,
  title: el.querySelector(".mn").getAttribute("title"), label: el.querySelector(".st").textContent,
  aria: el.querySelector("ha-icon").getAttribute("aria-label")
})));
const setState = (id, value) => page.evaluate(([id, value]) => {
  const h = Object.assign({}, window.card._hass, { states: Object.assign({}, window.card._hass.states) });
  if (value === null) delete h.states[id];
  else h.states[id] = { state: value, attributes: {} };
  window.card.hass = h;
}, [id, value]);
await page.evaluate((m) => window.mount(m, window.makeHass("en", "printing")), MATS);
let s = await slots();
assert.deepEqual(s.map((x) => x.state), ["loaded", "active", "empty", "loaded", "loaded"]);
assert.deepEqual(s.map((x) => x.name), ["Slot 1", "Slot 2", "Slot 3", "Slot 4", "Slot 5"]);
assert.deepEqual(s.map((x) => x.material), ["PETG", "PLA", "\u2014", "PLA", "PLA"]);
assert.deepEqual(s.map((x) => x.label), ["Ready", "In use", "Empty", "Ready", "Ready"]);
assert.equal(s[0].title, "PETG");
assert.equal(s[2].title, null);
assert.equal(s[1].aria, "Slot 2: In use");
assert.equal(await q("#mats .sec-t"), "Materials");
assert.equal(await q("#mats .sec-x"), "4 of 5 slots loaded");
assert.equal(await q('[data-key="material"] .v'), null, "no PrusaLink material tile while the materials section is shown");
const cols = () => page.evaluate(() => getComputedStyle(window.card.shadowRoot.querySelector(".mgrid"))
  .gridTemplateColumns.split(" ").length);
assert.equal(await cols(), 5);
console.log("ok - materials: states and count");

// unrelated updates do not rebuild the section; slot changes do
await page.evaluate(() => { window.__slot = window.card.shadowRoot.querySelector("#mats .slot"); });
await setState("sensor.printer_nozzle", "216");
assert.ok(await page.evaluate(() => window.card.shadowRoot.querySelector("#mats .slot") === window.__slot));
await setState("sensor.mmu_feeder", "loading");
assert.ok(await page.evaluate(() => window.card.shadowRoot.querySelector("#mats .slot") !== window.__slot));
s = await slots();
assert.equal(s[1].state, "feeding");
assert.equal(s[1].label, "Loading");
await setState("sensor.mmu_slot_5_material", "unavailable");
s = await slots();
assert.equal(s[4].state, "unavailable");
assert.equal(s[4].material, "\u2014");
assert.equal(await q("#mats .sec-x"), "3 of 5 slots loaded");
assert.equal(await page.evaluate(() => getComputedStyle(window.card.shadowRoot.querySelectorAll("#mats .slot")[4]).opacity), "0.4");
await setState("sensor.printer", "attention");
assert.equal((await slots())[1].state, "error");
await setState("sensor.mmu_slot_4_material", null);
assert.equal((await slots())[3].state, "unavailable", "a missing entity is an unavailable slot");
console.log("ok - materials: feeding, unavailable, error, missing entity");

// more-info, narrow card, reduced motion
await page.evaluate(() => { window.__log.more = []; window.card.shadowRoot.querySelectorAll("#mats .slot")[0].click(); });
assert.deepEqual(await page.evaluate(() => window.__log.more), ["sensor.mmu_slot_1_material"]);
await page.evaluate((m) => { window.mount(m, window.makeHass("it", "printing")); }, MATS);
assert.equal(await q("#mats .sec-t"), "Materiali");
assert.equal(await q("#mats .sec-x"), "4 di 5 slot caricati");
assert.deepEqual((await slots()).map((x) => x.label), ["Pronto", "In uso", "Vuoto", "Pronto", "Pronto"]);
const pulse = () => page.evaluate(() => getComputedStyle(window.card.shadowRoot.querySelector("#mats .slot.s-active .ring")).animationName);
assert.equal(await pulse(), "ppcpulse");
await page.emulateMedia({ reducedMotion: "reduce" });
assert.equal(await pulse(), "none");
await page.emulateMedia({ reducedMotion: "no-preference" });
await page.evaluate(() => { document.getElementById("host").style.width = "320px"; });
assert.equal(await cols(), 3, "three columns below 360 px");
await page.evaluate(() => { document.getElementById("host").style.width = ""; });
console.log("ok - materials: more-info, Italian, narrow card, reduced motion");

// no section without slots, or when disabled
const hidden = () => page.evaluate(() => window.card.shadowRoot.getElementById("mats").classList.contains("hide"));
await page.evaluate(() => window.mount({ materials: [] }, window.makeHass("en", "idle")));
assert.ok(await hidden());
await page.evaluate(() => window.mount({ materials: [{ name: "no entity" }] }, window.makeHass("en", "idle")));
assert.ok(await hidden());
await page.evaluate((m) => window.mount(Object.assign({ show_materials: false }, m), window.makeHass("en", "idle")), MATS);
assert.ok(await hidden());
await page.evaluate(() => window.mount({ materials: [{ material_entity: "sensor.mmu_slot_1_material", name: "<i>A</i>" }] },
  window.makeHass("en", "idle")));
assert.ok(!(await hidden()));
assert.equal(await q("#mats .sl"), "Slot <i>A</i>", "names are text, not HTML");
assert.equal(await page.evaluate(() => getComputedStyle(window.card.shadowRoot.querySelector(".mgrid")).gridTemplateColumns.split(" ").length), 1);
console.log("ok - materials: hidden without slots");

// 8. nozzle section: one tile, up to three columns
const NOZ = {
  nozzle_diameter_entity: "sensor.printer_tool_1_nozzle_diameter",
  nozzle_hardened_entity: "binary_sensor.printer_tool_1_hardened_nozzle",
  nozzle_high_flow_entity: "binary_sensor.printer_tool_1_high_flow_nozzle"
};
const nozCols = () => page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("#noz .ncol")].map((el) => ({
  key: el.dataset.col, state: el.className.replace("ncol ", ""), label: el.querySelector(".nl").textContent,
  value: el.querySelector(".nv").textContent, detail: (el.querySelector(".nd") || { textContent: null }).textContent,
  icon: el.querySelector(".ni").getAttribute("icon"), aria: el.querySelector(".ni").getAttribute("aria-label"),
  dot: [...el.querySelectorAll(".nscale i")].findIndex((i) => i.classList.contains("on")),
  scaleTitle: el.querySelector(".nscale") ? el.querySelector(".nscale").getAttribute("title") : null
})));
const tile = () => page.evaluate(() => {
  const t = window.card.shadowRoot.querySelector("#noz .ntile");
  return t ? { aria: t.getAttribute("aria-label"), tracks: getComputedStyle(t).gridTemplateColumns.split(" ").length } : null;
});
const diaTile = () => page.evaluate(() => !!window.card.shadowRoot.querySelector('#grid [data-key="nozzle_diameter"]'));

await page.evaluate(() => window.mount({}, window.makeHass("it", "printing")));
assert.ok(await diaTile(), "the PrusaLink diameter tile is shown without the nozzle section");
assert.ok(await page.evaluate(() => window.card.shadowRoot.getElementById("noz").classList.contains("hide")),
  "no discovery for the nozzle section");
await page.evaluate((c) => window.mount(Object.assign({}, c.MATS, c.NOZ), window.makeHass("it", "printing")), { MATS, NOZ });
let n = await nozCols();
assert.deepEqual(n.map((x) => [x.key, x.state, x.label, x.value].join("|")),
  ["diameter|n-on|Diametro|0,4 mm", "tip|n-on|Punta|Indurito", "flow|n-off|Flusso|Standard"]);
assert.deepEqual(n.map((x) => x.detail), [null, "CF / GF ok", "Portata normale"]);
assert.deepEqual(n.map((x) => x.icon), ["mdi:diameter-outline", "mdi:diamond-stone", "mdi:speedometer-slow"]);
assert.deepEqual(n.slice(1).map((x) => x.aria), ["Indurito", "Flusso standard"]);
assert.equal(n[0].dot, 1);
assert.equal(n[0].scaleTitle, null);
assert.deepEqual(await tile(), { aria: "Ugello 0,4 mm, indurito, flusso standard", tracks: 3 });
assert.equal(await q("#noz .sec-t"), "Ugello");
assert.equal(await diaTile(), false, "the details tile is hidden while the section shows the diameter");
const sections = () => page.evaluate(() => [...window.card.shadowRoot.querySelector("ha-card").children]
  .filter((el) => !el.classList.contains("hide") && el.id).map((el) => {
    const before = getComputedStyle(el, "::before");
    return el.id + (el.classList.contains("sec") ? (before.content !== "none" && before.height === "1px" ? "|" : "") : "");
  }));
assert.deepEqual(await sections(), ["hero", "head", "mats", "temps|", "noz|", "dets|", "acts"],
  "order head > materials > temperatures > nozzle > details > actions; a divider before every section but the first");
assert.deepEqual(await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll(".sec .sec-h")].map((h) =>
  h.querySelector("ha-icon").getAttribute("icon") + " " + h.querySelector(".sec-t").textContent)),
  ["mdi:movie-roll Materiali", "mdi:thermometer Temperature", "mdi:printer-3d-nozzle Ugello", "mdi:information-outline Dettagli"]);
const nozLook = () => page.evaluate(() => {
  const c = [...window.card.shadowRoot.querySelectorAll("#noz .ncol")];
  const cs = (el) => getComputedStyle(el);
  return { bg: cs(c[0]).backgroundColor, left: c.map((el) => cs(el).borderLeftWidth), top: c.map((el) => cs(el).borderTopWidth),
    valueOpacity: c.map((el) => cs(el.querySelector(".nv")).opacity), display: cs(c[0]).display };
});
let look = await nozLook();
assert.deepEqual(look.left, ["0px", "0px", "0px"], "no borders, like the detail tiles");
assert.equal(look.bg, await page.evaluate(() => getComputedStyle(window.card.shadowRoot.querySelector("#grid .cell")).backgroundColor),
  "every column has the background of the detail tiles");
const heights = await page.evaluate(() => ({
  tile: window.card.shadowRoot.querySelector("#noz .ntile").getBoundingClientRect().height,
  cell: window.card.shadowRoot.querySelector("#grid .cell").getBoundingClientRect().height }));
console.log("  nozzle tile " + heights.tile + " px, detail tile " + heights.cell + " px");
assert.ok(heights.tile - heights.cell >= 8 && heights.tile - heights.cell <= 20, "compact nozzle tile: " + JSON.stringify(heights));
console.log("ok - nozzle: 0,4 / hardened / standard");

// scene 0,6 / not hardened / high-flow; unrelated updates do not rebuild
await page.evaluate(() => { window.__ncol = window.card.shadowRoot.querySelector("#noz .ncol"); });
await setState("sensor.printer_nozzle", "230");
assert.ok(await page.evaluate(() => window.card.shadowRoot.querySelector("#noz .ncol") === window.__ncol));
await setState("sensor.printer_tool_1_nozzle_diameter", "0.6");
await setState("binary_sensor.printer_tool_1_hardened_nozzle", "off");
await setState("binary_sensor.printer_tool_1_high_flow_nozzle", "on");
assert.ok(await page.evaluate(() => window.card.shadowRoot.querySelector("#noz .ncol") !== window.__ncol));
n = await nozCols();
assert.deepEqual(n.map((x) => [x.state, x.value, x.detail, x.icon].join("|")),
  ["n-on|0,6 mm||mdi:diameter-outline", "n-off|Standard|No abrasivi|mdi:diamond-stone", "n-on|High-flow|Portata alta|mdi:speedometer"]);
assert.equal(n[0].dot, 2);
await setState("sensor.printer_tool_1_nozzle_diameter", "0.5");
n = await nozCols();
assert.equal(n[0].dot, 2);
assert.equal(n[0].scaleTitle, "0,5 mm");
await setState("binary_sensor.printer_tool_1_hardened_nozzle", "unavailable");
await setState("sensor.printer_tool_1_nozzle_diameter", "unknown");
n = await nozCols();
assert.deepEqual(n.map((x) => [x.state, x.value].join("|")), ["n-unknown|\u2014", "n-unknown|\u2014", "n-on|High-flow"]);
assert.deepEqual((await nozLook()).valueOpacity, ["0.5", "0.5", "1"]);
assert.equal((await tile()).aria, "Ugello diametro non noto, punta non nota, high-flow");
console.log("ok - nozzle: 0,6 / standard / high-flow, inexact and unknown values");

// narrow card: the columns are stacked
await page.evaluate(() => { document.getElementById("host").style.width = "300px"; });
look = await nozLook();
assert.equal((await tile()).tracks, 1);
assert.deepEqual(look.left, ["0px", "0px", "0px"]);
assert.deepEqual(look.top, ["0px", "0px", "0px"]);
assert.equal(look.display, "grid");
await page.evaluate(() => { document.getElementById("host").style.width = ""; });
console.log("ok - nozzle: narrow card");

// columns follow the configured entities; show_nozzle false hides the section
await page.evaluate((c) => window.mount({ nozzle_high_flow_entity: c.nozzle_high_flow_entity }, window.makeHass("en", "idle")), NOZ);
assert.deepEqual((await nozCols()).map((x) => x.key), ["flow"]);
assert.equal((await tile()).tracks, 1);
assert.ok(await diaTile(), "the details tile stays when the section has no diameter");
await page.evaluate((c) => window.mount({ nozzle_diameter_entity: c.nozzle_diameter_entity, nozzle_hardened_entity: c.nozzle_hardened_entity },
  window.makeHass("en", "idle")), NOZ);
assert.deepEqual((await nozCols()).map((x) => x.key), ["diameter", "tip"]);
assert.equal((await tile()).aria, "Nozzle 0.4 mm, hardened");
await page.evaluate((c) => window.mount(Object.assign({ show_nozzle: false }, c), window.makeHass("en", "idle")), NOZ);
assert.ok(await page.evaluate(() => window.card.shadowRoot.getElementById("noz").classList.contains("hide")));
assert.ok(await diaTile(), "the details tile comes back with show_nozzle false");
await page.evaluate(() => { window.__log.more = []; });
await page.evaluate((c) => window.mount(c, window.makeHass("en", "idle")), NOZ);
await page.evaluate(() => window.card.shadowRoot.querySelectorAll("#noz .ncol")[1].click());
assert.deepEqual(await page.evaluate(() => window.__log.more), ["binary_sensor.printer_tool_1_hardened_nozzle"]);
console.log("ok - nozzle: columns, hidden, more-info");

// sections hidden by the options, dividers only between visible sections
await page.evaluate((c) => window.mount(Object.assign({ show_charts: false }, c.NOZ), window.makeHass("en", "printing")), { NOZ });
assert.deepEqual(await sections(), ["hero", "head", "noz", "dets|", "acts"]);
await page.evaluate((c) => window.mount(Object.assign({ show_details: false }, c.MATS), window.makeHass("en", "printing")), { MATS });
assert.deepEqual(await sections(), ["hero", "head", "mats", "temps|", "acts"]);
assert.equal(await page.evaluate(() => window.card.shadowRoot.querySelectorAll("#dets.hide .sec-h").length), 1,
  "show_details false hides the heading too");
await page.evaluate(() => window.mount({ show_charts: false, show_details: false }, window.makeHass("en", "printing")));
assert.deepEqual(await sections(), ["hero", "head", "acts"]);
await page.evaluate(() => { const h = window.makeHass("en", "idle");
  Object.keys(h.entities).forEach((id) => { if (id !== "sensor.printer") delete h.entities[id]; });
  window.mount({ show_charts: false }, h); });
assert.deepEqual(await sections(), ["hero", "head"], "a details section without tiles is hidden with its heading");
await page.evaluate(() => window.mount({}, window.makeHass("en", "printing")));
assert.equal(await q('[data-key="material"] .v'), "PLA", "without the materials section the PrusaLink material tile stays");
console.log("ok - sections: order, headings, dividers, material tile");

// collapsible sections
const ALL = Object.assign({}, MATS, NOZ);
const mountAs = (config, lang) => page.evaluate(([c, l]) => window.mount(c, window.makeHass(l, "printing")), [config, lang || "en"]);
/* what a section shows: open state, visible body, text and icon on the right of the heading */
const sec = (id) => page.evaluate((id) => {
  const root = window.card.shadowRoot;
  const x = root.getElementById(id + "x");
  const icon = x.querySelector("ha-icon");
  return { open: root.querySelector(`[data-toggle="${id}"]`).getAttribute("aria-expanded"),
    body: root.getElementById(id + "b").getBoundingClientRect().height > 0, text: x.textContent,
    icon: icon && icon.getAttribute("icon"), color: icon && icon.style.getPropertyValue("--c"), aria: icon && icon.getAttribute("aria-label") };
}, id);
const brief = async (id) => { const s = await sec(id); return [s.open, s.body, s.text].join("|"); };
const tap = (id) => page.locator(`prusalink-printer-card [data-toggle="${id}"]`).click();

await mountAs(ALL);
assert.equal(await brief("mats"), "true|true|4 of 5 slots loaded");
assert.equal(await brief("noz"), "true|true|");
const openHtml = await page.evaluate(() => window.card.shadowRoot.getElementById("mats").outerHTML);
assert.equal(await page.evaluate(() => window.card.getCardSize()), 11);
await tap("mats");
assert.deepEqual(await sec("mats"), { open: "false", body: false, text: "PLA", icon: "mdi:movie-roll",
  color: "var(--success-color, #4caf50)", aria: "Slot 2: In use" });
assert.equal(await brief("noz"), "true|true|", "the other section does not change");
assert.equal(await q('[data-key="material"]'), null, "the PrusaLink tiles stay hidden while collapsed");
assert.equal(await page.evaluate(() => window.card.getCardSize()), 10);
await tap("noz");
assert.deepEqual(await sec("noz"), { open: "false", body: false, text: "0.4 mm", icon: "mdi:diameter-outline",
  color: "var(--info-color, #03a9f4)", aria: "Diameter" });
assert.equal(await diaTile(), false, "the diameter tile stays hidden while collapsed");
await tap("mats");
assert.equal(await brief("mats"), "true|true|4 of 5 slots loaded");
assert.equal((await page.evaluate(() => window.card.shadowRoot.getElementById("mats").outerHTML)).replace(' class=""', ""),
  openHtml.replace(' class=""', ""), "the second tap restores everything");
assert.equal(await brief("noz"), "false|false|0.4 mm", "opening a section does not open the other");
assert.deepEqual(await page.evaluate(() => window.__log.more), [], "the heading never opens more-info");
await mountAs(ALL, "it");
await tap("noz");
assert.equal((await sec("noz")).text, "0,4 mm");
console.log("ok - collapsible: click, summaries, no more-info");

// keyboard: once for every press, also while the key is held down
for (const key of ["Enter", "Space"]) {
  for (const id of ["mats", "noz"]) {
    await mountAs(ALL);
    await page.locator(`prusalink-printer-card [data-toggle="${id}"]`).focus();
    await page.keyboard.press(key);
    assert.equal((await sec(id)).open, "false", key + " closes " + id);
    await page.keyboard.press(key);
    assert.equal((await sec(id)).open, "true", key + " opens " + id);
    await page.keyboard.down(key);
    await page.keyboard.down(key);
    await page.keyboard.up(key);
    assert.equal((await sec(id)).open, "false", key + " held down toggles once");
  }
}
assert.deepEqual(await page.evaluate(() => window.__log.more), []);
console.log("ok - collapsible: keyboard");

// the summary follows the states, the heading stays the same focused element
await mountAs(ALL);
await tap("mats");
await tap("noz");
await page.evaluate(() => {
  window.__btn = window.card.shadowRoot.querySelector('[data-toggle="mats"]');
  window.__btn.focus();
});
await setState("binary_sensor.mmu_slot_2_active", "off");
assert.deepEqual(await sec("mats"), { open: "false", body: false, text: "None in use", icon: null, color: null, aria: null });
await setState("binary_sensor.mmu_slot_1_active", "on");
assert.equal(await brief("mats"), "false|false|PETG");
assert.ok(await page.evaluate(() => window.card.shadowRoot.activeElement === window.__btn &&
  window.card.shadowRoot.querySelector('[data-toggle="mats"]') === window.__btn), "same button, still focused");
await setState("sensor.mmu_feeder", "loading");
assert.equal((await sec("mats")).color, "var(--warning-color, #ffa600)");
assert.equal((await sec("mats")).aria, "Slot 1: Loading");
await setState("sensor.printer", "attention");
assert.equal((await sec("mats")).color, "var(--error-color, #db4437)");
assert.equal((await sec("mats")).text, "PETG");
await setState("sensor.mmu_slot_1_material", "unknown");
assert.equal(await brief("mats"), "false|false|\u2014", "a slot in use without a material");
await setState("sensor.mmu_slot_1_material", "<b>X</b>");
assert.equal((await sec("mats")).text, "<b>X</b>", "materials are text, not HTML");
await setState("sensor.printer_tool_1_nozzle_diameter", "unknown");
assert.equal(await brief("noz"), "false|false|\u2014");
assert.equal((await sec("noz")).color, "var(--disabled-color, #6f6f6f)");
await mountAs({ nozzle_hardened_entity: NOZ.nozzle_hardened_entity, nozzle_open: false });
assert.deepEqual(await sec("noz"), { open: "false", body: false, text: "", icon: null, color: null, aria: null });
console.log("ok - collapsible: live summary");

// starting state from the configuration
await mountAs(Object.assign({ materials_open: false }, ALL));
assert.equal(await brief("mats"), "false|false|PLA");
assert.equal(await brief("noz"), "true|true|");
await mountAs(Object.assign({ materials_open: false, nozzle_open: false }, ALL));
assert.equal(await brief("noz"), "false|false|0.4 mm");
await tap("mats");
assert.equal(await brief("mats"), "true|true|4 of 5 slots loaded");
assert.equal(await brief("noz"), "false|false|0.4 mm");
// a rebuilt card (language, configuration) reacts once to every click, and a new language keeps the taps
await page.evaluate(() => { window.card.hass = Object.assign(window.makeHass("it", "printing"), {}); });
assert.equal(await brief("mats"), "true|true|4 di 5 slot caricati");
assert.equal(await brief("noz"), "false|false|0,4 mm");
await tap("noz");
assert.equal((await sec("noz")).open, "true");
await page.evaluate((c) => window.card.setConfig(c), ALL);
await tap("mats");
assert.equal((await sec("mats")).open, "false");
await page.evaluate(() => window.card.shadowRoot.querySelector('button[data-action="pause"]').click());
assert.deepEqual(await page.evaluate(() => window.__log.services), ["button.press button.printer_pause"], "one press after a rebuild");
console.log("ok - collapsible: options and rebuilds");

// narrow card: a long material is cut with an ellipsis, title and arrow stay visible
await page.evaluate(() => { document.getElementById("host").style.width = "300px"; });
await mountAs(Object.assign({ materials_open: false }, ALL));
await setState("sensor.mmu_slot_2_material", "Polycarbonate blend with carbon fiber, matte black");
const narrow = await page.evaluate(() => {
  const root = window.card.shadowRoot;
  const span = root.querySelector("#matsx span");
  const title = root.querySelector("#mats .sec-t");
  const box = root.getElementById("mats").getBoundingClientRect();
  const chev = root.querySelector("#mats .chev").getBoundingClientRect();
  return { cut: span.scrollWidth > span.clientWidth, dots: getComputedStyle(span).textOverflow, title: title.scrollWidth <= title.clientWidth,
    chev: chev.width === 22 && chev.right <= box.right && span.getBoundingClientRect().right <= chev.left };
});
assert.deepEqual(narrow, { cut: true, dots: "ellipsis", title: true, chev: true });
await page.evaluate(() => { document.getElementById("host").style.width = ""; });
console.log("ok - collapsible: narrow card");

// job preview: takes the proportions of the image, label always at the top right
const ratio = await page.evaluate(async () => {
  const c = document.createElement("canvas");
  c.width = 120; c.height = 120;
  c.getContext("2d").fillRect(0, 0, 120, 120);
  const h = window.makeHass("en", "printing");
  h.entities["camera.printer_preview"] = { entity_id: "camera.printer_preview", device_id: "dev1", platform: "prusalink", translation_key: "job_preview" };
  h.states["camera.printer_preview"] = { state: "idle", attributes: { entity_picture: c.toDataURL("image/png") } };
  window.mount({}, h);
  const mpv = window.card.shadowRoot.getElementById("mpv");
  const before = mpv.style.aspectRatio;
  const pv = window.card.shadowRoot.getElementById("pv");
  if (!pv.complete || !pv.naturalWidth) await new Promise((r) => pv.addEventListener("load", r, { once: true }));
  await new Promise((r) => setTimeout(r, 20));
  window.card.hass = h;
  const tag = getComputedStyle(mpv.querySelector(".pvtag"));
  const img = getComputedStyle(pv);
  return { before, after: mpv.style.aspectRatio, box: Math.round(mpv.getBoundingClientRect().width / mpv.getBoundingClientRect().height * 100) / 100,
    tag: [tag.top, tag.right], pad: img.padding, full: mpv.classList.contains("full") };
});
assert.equal(ratio.before, "", "placeholder ratio before the image loads");
assert.equal(ratio.after, "1 / 1");
assert.equal(ratio.box, 1);
assert.deepEqual(ratio.tag, ["8px", "8px"]);
assert.equal(ratio.pad, "0px");
assert.ok(ratio.full);
console.log("ok - job preview ratio");

// 9. editor: emits a clean configuration
const cfg = await page.evaluate(async () => {
  const ed = document.createElement("prusalink-printer-card-editor");
  let out = null;
  ed.addEventListener("config-changed", (ev) => { out = ev.detail.config; });
  document.getElementById("host").appendChild(ed);
  ed.setConfig({ type: "custom:prusalink-printer-card" });
  ed.hass = window.makeHass("it", "idle");
  await new Promise((r) => setTimeout(r, 50));
  const form = ed.querySelector("ha-form");
  const labels = [form.computeLabel({ name: "device" }), form.computeLabel({ name: "", title: "entities" })];
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { type: "custom:prusalink-printer-card", name: "", device: "dev1" } } }));
  return { out, labels, fields: form.schema.length };
});
assert.deepEqual(cfg.out, { type: "custom:prusalink-printer-card", device: "dev1" });
assert.deepEqual(cfg.labels, ["Stampante", "Entità (avanzate)"]);
console.log("ok - editor");

// 10. editor: materials list (add, remove, move, proposed active entity, no mutation)
const ed = await page.evaluate(async () => {
  const deepFreeze = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === "object") deepFreeze(v); }); return Object.freeze(o); };
  const given = deepFreeze({ type: "custom:prusalink-printer-card", name: "P", materials: [
    { material_entity: "sensor.mmu_slot_1_material" }, { material_entity: "sensor.mmu_slot_2_material", name: "B" }] });
  const before = JSON.stringify(given);
  document.getElementById("host").innerHTML = "";
  const ed = document.createElement("prusalink-printer-card-editor");
  const out = [];
  ed.addEventListener("config-changed", (ev) => out.push(JSON.parse(JSON.stringify(ev.detail.config))));
  document.getElementById("host").appendChild(ed);
  ed.hass = window.makeHass("en", "idle");
  ed.setConfig(given);
  await new Promise((r) => setTimeout(r, 50));
  const rows = () => [...ed.querySelectorAll(".ppc-slot")];
  const op = (i, name) => rows()[i].querySelector('[data-op="' + name + '"]').click();
  const res = { panel: ed.querySelector("ha-expansion-panel").header, titles: rows().map((r) => r.querySelector(".ppc-slot-t").textContent),
    mainHasMaterials: "materials" in ed.querySelector("ha-form").data,
    labels: [...rows()[0].querySelectorAll("ha-icon-button")].map((b) => b.label + (b.disabled ? ":off" : ":on")) };
  ed.querySelector(".ppc-add").click();
  res.add = out.at(-1).materials;
  res.rowsAfterAdd = rows().length;
  op(0, "down");
  res.down = out.at(-1).materials;
  op(2, "up");
  res.up = out.at(-1).materials;
  const rowForm = (i) => rows()[i].querySelector("ha-form");
  rowForm(1).dispatchEvent(new CustomEvent("value-changed", { detail: { value: { material_entity: "sensor.mmu_slot_3_material" } } }));
  res.suggested = out.at(-1).materials[1];
  rowForm(1).dispatchEvent(new CustomEvent("value-changed", { detail: { value: { material_entity: "sensor.mmu_slot_9_material", name: "" } } }));
  res.notSuggested = out.at(-1).materials[1];
  res.rowData = rowForm(1).data;
  op(1, "remove");
  res.removed = out.at(-1).materials;
  const mform = ed.querySelectorAll("ha-form")[1];
  mform.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { show_materials: false, feeder_entity: "sensor.mmu_feeder" } } }));
  res.mform = out.at(-1);
  ed.querySelector("ha-form").dispatchEvent(new CustomEvent("value-changed", { detail: { value: { type: "custom:prusalink-printer-card", name: "Q" } } }));
  res.main = out.at(-1);
  op(1, "remove");
  op(0, "remove");
  res.empty = out.at(-1);
  /* materials_open: true is not added, false is written and survives every change of the slots */
  res.openData = mform.data.materials_open;
  const fire = (value) => mform.dispatchEvent(new CustomEvent("value-changed", { detail: { value: Object.assign({}, mform.data, value) } }));
  fire({ show_materials: true });
  res.openClean = "materials_open" in out.at(-1);
  fire({ materials_open: false });
  res.kept = [out.at(-1).materials_open];
  const keep = () => res.kept.push(out.at(-1).materials_open);
  ed.querySelector(".ppc-add").click(); keep();
  ed.querySelector(".ppc-add").click(); keep();
  rowForm(0).dispatchEvent(new CustomEvent("value-changed", { detail: { value: { material_entity: "sensor.mmu_slot_1_material" } } })); keep();
  op(0, "down"); keep();
  op(0, "remove"); keep();
  fire({ feeder_entity: "" }); keep();
  ed.querySelector("ha-form").dispatchEvent(new CustomEvent("value-changed", { detail: { value: { type: "custom:prusalink-printer-card" } } })); keep();
  res.mainHasOpen = "materials_open" in ed.querySelector("ha-form").data;
  res.unchanged = JSON.stringify(given) === before;
  return res;
});
const m1 = { material_entity: "sensor.mmu_slot_1_material" };
const m2 = { material_entity: "sensor.mmu_slot_2_material", name: "B" };
assert.equal(ed.panel, "Materials (MMU slots)");
assert.deepEqual(ed.titles, ["Slot 1", "Slot B"]);
assert.equal(ed.mainHasMaterials, false, "the slot list is edited outside the main form");
assert.deepEqual(ed.labels, ["Move up:off", "Move down:on", "Remove:on"]);
assert.deepEqual(ed.add, [m1, m2, {}]);
assert.equal(ed.rowsAfterAdd, 3);
assert.deepEqual(ed.down, [m2, m1, {}]);
assert.deepEqual(ed.up, [m2, {}, m1]);
assert.deepEqual(ed.suggested, { material_entity: "sensor.mmu_slot_3_material", active_entity: "binary_sensor.mmu_slot_3_active" });
assert.deepEqual(ed.notSuggested, { material_entity: "sensor.mmu_slot_9_material" }, "no proposal when the entity does not exist");
assert.deepEqual(ed.rowData, ed.notSuggested);
assert.deepEqual(ed.removed, [m2, m1]);
assert.deepEqual(ed.mform, { type: "custom:prusalink-printer-card", name: "P", show_materials: false,
  feeder_entity: "sensor.mmu_feeder", materials: [m2, m1] });
assert.deepEqual(ed.main, { type: "custom:prusalink-printer-card", name: "Q", show_materials: false,
  feeder_entity: "sensor.mmu_feeder", materials: [m2, m1] }, "the main form keeps the materials options");
assert.deepEqual(ed.empty, { type: "custom:prusalink-printer-card", name: "Q", show_materials: false,
  feeder_entity: "sensor.mmu_feeder" });
assert.ok(ed.unchanged, "the received configuration is never modified");
assert.equal(ed.openData, true);
assert.equal(ed.openClean, false, "true is not added to a configuration without the option");
assert.deepEqual(ed.kept, Array(8).fill(false));
assert.equal(ed.mainHasOpen, false);
console.log("ok - editor: materials");

// 11. editor: nozzle panel (twins proposed only if they exist, no mutation)
const ned = await page.evaluate(async () => {
  const given = Object.freeze({ type: "custom:prusalink-printer-card", nozzle_diameter_entity: "sensor.x" });
  document.getElementById("host").innerHTML = "";
  const ed = document.createElement("prusalink-printer-card-editor");
  const out = [];
  ed.addEventListener("config-changed", (ev) => out.push(JSON.parse(JSON.stringify(ev.detail.config))));
  document.getElementById("host").appendChild(ed);
  const hass = window.makeHass("en", "idle");
  delete hass.states["binary_sensor.printer_tool_1_high_flow_nozzle"];
  ed.hass = hass;
  ed.setConfig(given);
  await new Promise((r) => setTimeout(r, 50));
  const panel = ed.querySelector('ha-expansion-panel[data-panel="nozzle"]');
  const form = panel.querySelector("ha-form");
  const res = { header: panel.header, data: form.data, labels: form.schema.map((s) => form.computeLabel(s)),
    mainHas: "nozzle_diameter_entity" in ed.querySelector("ha-form").data,
    mainSchema: JSON.stringify(ed.querySelector("ha-form").schema).includes("nozzle_diameter_entity") };
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { show_nozzle: true,
    nozzle_diameter_entity: "sensor.printer_tool_1_nozzle_diameter" } } }));
  res.picked = out.at(-1);
  res.formData = form.data;
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: Object.assign({}, form.data, { show_nozzle: false, nozzle_hardened_entity: "" }) } }));
  res.cleared = out.at(-1);
  ed.querySelector("ha-form").dispatchEvent(new CustomEvent("value-changed", { detail: { value: { type: "custom:prusalink-printer-card", name: "N" } } }));
  res.main = out.at(-1);
  const fire = (value) => form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: Object.assign({}, form.data, value) } }));
  fire({ nozzle_open: false });
  res.kept = [out.at(-1).nozzle_open];
  fire({ nozzle_diameter_entity: "sensor.y" });
  res.kept.push(out.at(-1).nozzle_open);
  fire({ nozzle_diameter_entity: "" });
  res.kept.push(out.at(-1).nozzle_open);
  ed.querySelector("ha-form").dispatchEvent(new CustomEvent("value-changed", { detail: { value: { type: "custom:prusalink-printer-card" } } }));
  res.kept.push(out.at(-1).nozzle_open);
  res.mainHasOpen = "nozzle_open" in ed.querySelector("ha-form").data;
  res.unchanged = JSON.stringify(given) === '{"type":"custom:prusalink-printer-card","nozzle_diameter_entity":"sensor.x"}';
  return res;
});
assert.equal(ned.header, "Nozzle");
assert.deepEqual(ned.data, { show_nozzle: true, nozzle_open: true, nozzle_diameter_entity: "sensor.x" });
assert.deepEqual(ned.labels, ["Show the nozzle", "Section open when the card opens", "Nozzle diameter", "Hardened nozzle (binary sensor)", "High-flow nozzle (binary sensor)"]);
assert.equal(ned.mainHas, false);
assert.equal(ned.mainSchema, false, "the diameter is edited only in the nozzle panel");
assert.deepEqual(ned.picked, { type: "custom:prusalink-printer-card", show_nozzle: true,
  nozzle_diameter_entity: "sensor.printer_tool_1_nozzle_diameter",
  nozzle_hardened_entity: "binary_sensor.printer_tool_1_hardened_nozzle" }, "the missing high-flow twin is not proposed");
assert.deepEqual(ned.formData, { show_nozzle: true, nozzle_open: true, nozzle_diameter_entity: "sensor.printer_tool_1_nozzle_diameter",
  nozzle_hardened_entity: "binary_sensor.printer_tool_1_hardened_nozzle" });
assert.deepEqual(ned.cleared, { type: "custom:prusalink-printer-card", show_nozzle: false,
  nozzle_diameter_entity: "sensor.printer_tool_1_nozzle_diameter" });
assert.deepEqual(ned.main, { type: "custom:prusalink-printer-card", name: "N", show_nozzle: false,
  nozzle_diameter_entity: "sensor.printer_tool_1_nozzle_diameter" }, "the main form keeps the nozzle options");
assert.deepEqual(ned.kept, Array(4).fill(false));
assert.equal(ned.mainHasOpen, false);
assert.ok(ned.unchanged);
console.log("ok - editor: nozzle");

assert.deepEqual(errors, [], "no page errors");
await browser.close();
console.log("all end-to-end tests passed");

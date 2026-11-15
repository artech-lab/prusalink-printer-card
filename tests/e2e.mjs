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
  return {
    language: lang, locale: { language: lang }, states: states, entities: ents,
    devices: { dev1: { name: "Test printer", model: "MK4S" } },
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
assert.equal(await q("#pct"), "40%");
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
assert.equal(await q("#pct"), "1%");
assert.deepEqual(await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("#acts button")]
  .map((b) => b.textContent.trim() + (b.disabled ? ":off" : ":on"))), ["Riprendi:off", "Annulla:on"]);
console.log("ok - Italian and overrides");

// 6. no printer
await page.evaluate(() => { const h = window.makeHass("en", "idle"); h.entities = {}; window.mount({}, h); });
assert.equal(await q(".empty .t"), "No PrusaLink printer found");
console.log("ok - empty state");

// 7. editor: emits a clean configuration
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

assert.deepEqual(errors, [], "no page errors");
await browser.close();
console.log("all end-to-end tests passed");

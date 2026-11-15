// Regenerates the README images with demo data (no real printer, no real photos).
// scripts/demo/ holds a camera frame of an empty print chamber and a slicer thumbnail used as job preview.
// Needs the dev dependencies:  npm install && npx playwright install chromium
// Run with:  npm run screenshots   (CHROME_PATH=/path/to/chrome to use another browser)
const { chromium } = require("playwright");
const mdi = require("@mdi/js");
const path = require("path");
const fs = require("fs");
const ROOT = path.join(__dirname, "..");
const CARD = path.join(ROOT, "dist", "prusalink-printer-card.js");
const DEMO = path.join(__dirname, "demo");
const OUT = path.join(ROOT, "images");
const ORIGIN = "http://ha.local";

const names = ["mdiPrinter3dNozzle", "mdiPauseCircleOutline", "mdiCheckCircleOutline", "mdiPowerSleep", "mdiCheck",
  "mdiCogOutline", "mdiStopCircleOutline", "mdiAlertCircleOutline", "mdiAlertOutline", "mdiLanDisconnect",
  "mdiCameraOffOutline", "mdiTimerSand", "mdiFlagCheckered", "mdiCubeOutline", "mdiSpeedometer", "mdiFan",
  "mdiDiameterVariant", "mdiLightningBoltOutline", "mdiPause", "mdiPlay", "mdiStop", "mdiPrinter3dOff"];
const icons = {};
for (const n of names) icons["mdi:" + n.slice(3).replace(/([a-z])([A-Z0-9])/g, "$1-$2").replace(/([0-9])([A-Z])/g, "$1-$2").toLowerCase()] = mdi[n];

const THEMES = {
  dark: "--primary-color:#03a9f4;--primary-text-color:#e1e1e1;--secondary-text-color:#9b9b9b;--card-background-color:#1c1c1c;--secondary-background-color:#282828;--divider-color:rgba(225,225,225,.12);--rgb-primary-text-color:225,225,225;background:#111111;",
  light: "--primary-color:#03a9f4;--primary-text-color:#212121;--secondary-text-color:#727272;--card-background-color:#ffffff;--secondary-background-color:#e5e5e5;--divider-color:rgba(0,0,0,.12);--rgb-primary-text-color:33,33,33;background:#fafafa;"
};
const html = (theme) => `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:20px;font-family:Inter,Roboto,"DejaVu Sans",sans-serif;-webkit-font-smoothing:antialiased;${THEMES[theme]}}
#host{width:430px}</style></head><body><div id="host"></div><script>
const ICONS = ${JSON.stringify(icons)};
customElements.define("ha-card", class extends HTMLElement { constructor(){ super(); this.attachShadow({mode:"open"}).innerHTML =
 '<style>:host{display:block;background:var(--card-background-color);border-radius:12px;border:1px solid var(--divider-color);color:var(--primary-text-color);box-sizing:border-box;overflow:hidden}</style><slot></slot>'; } });
customElements.define("ha-icon", class extends HTMLElement {
  static get observedAttributes(){ return ["icon"]; }
  connectedCallback(){ this.render(); } attributeChangedCallback(){ this.render(); }
  render(){ if(!this.shadowRoot) this.attachShadow({mode:"open"}); const p = ICONS[this.getAttribute("icon")] || "";
    this.shadowRoot.innerHTML = '<style>:host{display:inline-flex;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)}svg{width:100%;height:100%;fill:currentColor}</style><svg viewBox="0 0 24 24"><path d="'+p+'"/></svg>'; }
});
</script></body></html>`;

/* fake printer: entity registry, device and states */
function demoHass(lang, state, withCamera, now) {
  const dev = "demo_printer";
  const p = "sensor.workshop_printer";
  const keys = {
    [p]: "printer_state", [p + "_progress"]: "progress", [p + "_filename"]: "filename", [p + "_material"]: "material",
    [p + "_print_speed"]: "print_speed", [p + "_print_start"]: "print_start", [p + "_print_finish"]: "print_finish",
    [p + "_nozzle_temperature"]: "nozzle_temperature", [p + "_nozzle_target"]: "nozzle_target_temperature",
    [p + "_heatbed_temperature"]: "heatbed_temperature", [p + "_heatbed_target"]: "heatbed_target_temperature",
    [p + "_print_fan"]: "fan_print", [p + "_hotend_fan"]: "fan_hotend", [p + "_nozzle_diameter"]: "nozzle_diameter",
    "camera.workshop_printer_preview": "job_preview", "button.workshop_printer_pause_job": "pause_job",
    "button.workshop_printer_resume_job": "resume_job", "button.workshop_printer_continue_job": "continue_job",
    "button.workshop_printer_cancel_job": "cancel_job"
  };
  const entities = {};
  for (const id of Object.keys(keys)) entities[id] = { entity_id: id, device_id: dev, platform: "prusalink", translation_key: keys[id] };
  const job = state === "printing" || state === "paused";
  const s = (v, unit) => ({ state: String(v), attributes: unit ? { unit_of_measurement: unit } : {} });
  const iso = (ms) => new Date(ms).toISOString();
  const states = {
    [p]: s(state),
    [p + "_progress"]: s(job ? 62 : 0, "%"),
    [p + "_filename"]: job ? s("bracket_R1_0.4n_0.2mm_PETG.bgcode") : s("unavailable"),
    [p + "_material"]: s("PETG"),
    [p + "_print_speed"]: s(100, "%"),
    [p + "_print_start"]: job ? s(iso(now - 82 * 60000)) : s("unavailable"),
    [p + "_print_finish"]: job ? s(iso(now + 52 * 60000)) : s("unavailable"),
    [p + "_nozzle_temperature"]: s(job ? 239.6 : 31.2, "°C"),
    [p + "_nozzle_target"]: s(job ? 240 : 0, "°C"),
    [p + "_heatbed_temperature"]: s(job ? 84.8 : 27.5, "°C"),
    [p + "_heatbed_target"]: s(job ? 85 : 0, "°C"),
    [p + "_print_fan"]: s(state === "printing" ? 5920 : 0, "rpm"),
    [p + "_hotend_fan"]: s(job ? 7140 : 0, "rpm"),
    [p + "_nozzle_diameter"]: s(0.4, "mm"),
    "sensor.workshop_printer_energy_today": s(job ? 0.73 : 0.12, "kWh"),
    "camera.workshop_printer_preview": { state: "idle", attributes: { entity_picture: "/api/camera_proxy/camera.workshop_printer_preview?token=demo" } },
    "camera.workshop_camera": { state: "idle", attributes: { entity_picture: "/api/camera_proxy/camera.workshop_camera?token=demo" } },
    "button.workshop_printer_pause_job": s(state === "printing" ? "unknown" : "unavailable"),
    "button.workshop_printer_resume_job": s(state === "paused" ? "unknown" : "unavailable"),
    "button.workshop_printer_continue_job": s("unavailable"),
    "button.workshop_printer_cancel_job": s(job ? "unknown" : "unavailable")
  };
  const config = { energy_entity: "sensor.workshop_printer_energy_today" };
  if (withCamera) config.camera_entity = "camera.workshop_camera";
  return {
    hass: {
      language: lang, locale: { language: lang, time_format: "24" }, states, entities,
      devices: { [dev]: { id: dev, name: "Workshop printer", model: "MK4S", manufacturer: "Prusa" } },
      user: { is_admin: true }
    },
    config
  };
}

/* fake temperature history: heat-up 85 minutes ago, then steady */
function demoHistory(state, now) {
  const job = state === "printing" || state === "paused";
  const start = now - 3 * 3600000;
  const heat = now - 85 * 60000;
  const series = (id, room, target) => {
    const pts = [];
    for (let t = start; t <= now; t += 120000) {
      let v = room;
      if (job && t >= heat) v = target - (target - room) * Math.exp(-(t - heat) / (target > 150 ? 90000 : 260000));
      if (job && t >= heat + 600000) v = target + Math.sin(t / 400000) * (target > 150 ? 0.8 : 0.4);
      pts.push({ entity_id: id, state: v.toFixed(1), last_changed: new Date(t).toISOString() });
    }
    return pts;
  };
  const step = (id, target) => [
    { entity_id: id, state: "0", last_changed: new Date(start).toISOString() },
    { entity_id: id, state: String(job ? target : 0), last_changed: new Date(heat).toISOString() }
  ];
  const p = "sensor.workshop_printer";
  return [series(p + "_nozzle_temperature", 30, 240), step(p + "_nozzle_target", 240),
    series(p + "_heatbed_temperature", 27, 85), step(p + "_heatbed_target", 85)];
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const shot = async (file, theme, lang, state, withCamera) => {
    const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 470, height: 1200 } });
    page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
    await page.route(ORIGIN + "/**", (route) => {
      const url = route.request().url();
      if (url.indexOf("camera.workshop_camera") >= 0) return route.fulfill({ path: path.join(DEMO, "camera.jpg") });
      if (url.indexOf("camera.workshop_printer_preview") >= 0) return route.fulfill({ path: path.join(DEMO, "preview.png") });
      return route.fulfill({ contentType: "text/html", body: html(theme) });
    });
    await page.goto(ORIGIN + "/");
    await page.addScriptTag({ path: CARD });
    const now = Date.now();
    const demo = demoHass(lang, state, withCamera, now);
    await page.evaluate(([demo, history]) => {
      demo.hass.callApi = async () => history;
      demo.hass.callService = async () => {};
      const card = document.createElement("prusalink-printer-card");
      card.setConfig(Object.assign({ type: "custom:prusalink-printer-card" }, demo.config));
      document.getElementById("host").appendChild(card);
      card.hass = demo.hass;
      window.card = card;
    }, [demo, demoHistory(state, now)]);
    await page.waitForFunction(() => window.card.shadowRoot.querySelector("#chn svg path"));
    await page.waitForTimeout(1200);
    await page.locator("#host").screenshot({ path: file });
    await page.close();
    console.log("wrote", path.relative(ROOT, file));
  };
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "ppc-shots-"));
  await shot(path.join(tmp, "printing-dark.png"), "dark", "en", "printing", true);
  await shot(path.join(OUT, "paused-light-it.png"), "light", "it", "paused", false);
  await shot(path.join(tmp, "idle-dark.png"), "dark", "en", "idle", false);

  /* composite preview: printing on the left, paused (Italian, light) and idle on the right */
  const b64 = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
  const fig = (f, t) => `<figure><img src="${b64(f)}"><figcaption>${t}</figcaption></figure>`;
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1100, height: 1400 } });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;font-family:Inter,Roboto,"DejaVu Sans",sans-serif;-webkit-font-smoothing:antialiased}
    #c{display:inline-flex;gap:28px;align-items:flex-start;padding:30px 32px 26px;background:#111111;}
    .col{display:flex;flex-direction:column;gap:22px}
    figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:10px}
    img{width:430px;display:block}
    figcaption{color:#9b9b9b;font-size:15px;letter-spacing:.2px}
  </style></head><body><div id="c">
    <div class="col">${fig(path.join(tmp, "printing-dark.png"), "Printing, with a live camera")}</div>
    <div class="col">${fig(path.join(OUT, "paused-light-it.png"), "Paused, job preview (Italian, light theme)")}${fig(path.join(tmp, "idle-dark.png"), "Idle")}</div>
  </div></body></html>`);
  await page.waitForTimeout(300);
  await page.locator("#c").screenshot({ path: path.join(OUT, "preview.png") });
  await page.close();
  console.log("wrote images/preview.png");
  fs.rmSync(tmp, { recursive: true, force: true });
  await browser.close();
})();

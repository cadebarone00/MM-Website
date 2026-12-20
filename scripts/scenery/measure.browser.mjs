// Measures how heavy a 3D scenery page is to load and turn.
// Usage: node scripts/scenery/measure.browser.mjs <url> [--headed]
// Prints one JSON line: { url, downloadMB, readySeconds, fpsTurning, heapMB, drawsIdle3s }
// Use --headed for comparable numbers: headless uses software drawing, headed uses the real graphics chip.
import { chromium } from "playwright";

const url = process.argv[2];
const headed = process.argv.includes("--headed");
if (!url || url.startsWith("--")) {
  console.error("Usage: node scripts/scenery/measure.browser.mjs <url> [--headed]");
  process.exit(2);
}

const OVERALL_TIMEOUT_MS = 180000; // the page pulls big photos from a US government server, so be patient
const QUIET_MS = 1500; // "ready" = this long with no request in flight
const round = (n, places) => Math.round(n * 10 ** places) / 10 ** places;

const browser = await chromium.launch({ headless: !headed });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });

  // Count requests still in flight so we can tell when the network has gone quiet.
  let inFlight = 0;
  let lastActivity = Date.now();
  const touch = () => { lastActivity = Date.now(); };
  page.on("request", () => { inFlight++; touch(); });
  page.on("requestfinished", () => { inFlight = Math.max(0, inFlight - 1); touch(); });
  page.on("requestfailed", () => { inFlight = Math.max(0, inFlight - 1); touch(); });

  // Bytes on the wire for every response, cross-origin included (the page's own timing entries report 0 for
  // cross-origin files such as the USGS photos). Files served from the browser's disk cache count as 0.
  const cdp = await page.context().newCDPSession(page);
  let downloadBytes = 0;
  cdp.on("Network.loadingFinished", (event) => { downloadBytes += event.encodedDataLength || 0; });
  await cdp.send("Network.enable");

  const start = Date.now();
  const deadline = start + OVERALL_TIMEOUT_MS;
  let timedOut = false;

  await page.goto(url, { waitUntil: "domcontentloaded", timeout: OVERALL_TIMEOUT_MS }).catch(() => { timedOut = true; });

  // Ready: a canvas exists and the network has been quiet for QUIET_MS, or the canvas's parent says data-ready="true".
  let readyAt = null;
  while (!timedOut && Date.now() < deadline) {
    const state = await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      return { hasCanvas: !!canvas, flagged: canvas?.parentElement?.dataset.ready === "true" };
    }).catch(() => ({ hasCanvas: false, flagged: false }));
    if (state.flagged || (state.hasCanvas && inFlight === 0 && Date.now() - lastActivity >= QUIET_MS)) { readyAt = Date.now(); break; }
    await page.waitForTimeout(250);
  }
  if (readyAt === null) timedOut = true;
  const readySeconds = round(((readyAt ?? Date.now()) - start) / 1000, 1);

  const downloadAtReady = downloadBytes;

  let fpsTurning = null;
  let drawsIdle3s = null;
  let heapMB = null;
  let measureError = null;
  // A crash while measuring must still print the JSON line with what we have.
  try {
  const canvas = await page.$("canvas");
  if (canvas) {
    // Frames per second while dragging the mouse across the canvas for 4 s.
    const box = await canvas.boundingBox();
    await page.evaluate(() => {
      window.__frames = 0;
      const tick = () => { window.__frames++; window.__raf = requestAnimationFrame(tick); };
      window.__raf = requestAnimationFrame(tick);
    });
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx - 200, cy);
    await page.mouse.down();
    const dragStart = Date.now();
    for (let i = 0; Date.now() - dragStart < 4000; i++) {
      await page.mouse.move(cx - 200 + 400 * ((i % 40) / 40), cy + 40 * Math.sin(i / 6));
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    const seconds = (Date.now() - dragStart) / 1000;
    const frames = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__frames; });
    fpsTurning = round(frames / seconds, 1);

    // Idle draws: change in the host's data-draws counter over 3 s with no input (null if the page has none).
    const readDraws = () => canvas.evaluate((c) => {
      for (let el = c; el; el = el.parentElement) if (el.dataset && el.dataset.draws !== undefined) return Number(el.dataset.draws);
      return null;
    });
    const before = await readDraws();
    if (before !== null) {
      await page.waitForTimeout(3000);
      drawsIdle3s = (await readDraws()) - before;
    }
  }

  const heapBytes = await page.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : null)).catch(() => null);
  if (heapBytes !== null) heapMB = round(heapBytes / 1048576, 1);
  } catch (error) { measureError = String(error.message || error).split("\n")[0]; }

  const result = { url, downloadMB: round(downloadAtReady / 1048576, 2), readySeconds, fpsTurning, heapMB, drawsIdle3s };
  if (timedOut) result.timedOut = true;
  if (measureError) result.measureError = measureError;
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}

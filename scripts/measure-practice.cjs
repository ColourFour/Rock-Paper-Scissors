// Start review-server.mjs with both checkouts before running. Requires Playwright + Chromium.
const { chromium } = require("playwright");
const { writeFileSync } = require("node:fs");
const origin = process.env.REVIEW_ORIGIN || "http://127.0.0.1:8174";
const rows = [];
async function measure(browser, build, device, view) {
  const prefix =
    (build === "baseline" ? "/baseline" : "") + "/Rock-Paper-Scissors/";
  const url =
    origin + prefix + (view === "question" ? "p1/?q=12spring25_q07" : "");
  const mobile = device === "mobile";
  const context = await browser.newContext({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 960 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.setCacheDisabled", { cacheDisabled: true });
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 40,
    downloadThroughput: 1250000,
    uploadThroughput: 250000,
  });
  const included = new Map();
  session.on("Network.requestWillBeSent", (e) => {
    if (e.request.url.startsWith(origin + prefix))
      included.set(e.requestId, { url: e.request.url, bytes: 0 });
  });
  session.on("Network.loadingFinished", (e) => {
    if (included.has(e.requestId))
      included.get(e.requestId).bytes = e.encodedDataLength;
  });
  await page.addInitScript(
    ({ view, build }) => {
      window.shifts = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput)
            shifts.push([entry.startTime, entry.value]);
      }).observe({ type: "layout-shift", buffered: true });
      function watch() {
        const home = view === "home";
        const baseline = build === "baseline";
        const img = document.querySelector(home ? ".art img" : "#q-image img");
        const controls = document.querySelector(
          home
            ? ".courses a"
            : baseline
              ? "#reveal"
              : "#attempt button[type=submit]",
        );
        const text = document.querySelector("#question-text")?.innerText;
        const contentReady =
          home || baseline
            ? img?.complete && img.naturalWidth
            : view === "journey"
              ? text || document.querySelector("#question-image")?.naturalWidth
              : text?.includes("Hence");
        if (contentReady && controls?.getClientRects().length) {
          requestAnimationFrame(() => {
            window.usable = performance.now();
          });
        } else requestAnimationFrame(watch);
      }
      requestAnimationFrame(watch);
    },
    { view, build },
  );
  await page.goto(url);
  let elapsedBeforeQuestion = 0;
  const earlierWindows = [];
  if (view === "journey") {
    const start = await page.evaluate(() => performance.timeOrigin);
    await page.locator(".art img").evaluate((img) => img.decode());
    earlierWindows.push(await page.evaluate(() => window.shifts));
    await page.locator(".courses a").first().click();
    if (build === "baseline") {
      earlierWindows.push(await page.evaluate(() => window.shifts));
      await page.locator('.extra a[href*="topic=all"]').click();
    } else {
      earlierWindows.push(await page.evaluate(() => window.shifts));
      await page.locator("#course-random").click();
    }
    elapsedBeforeQuestion =
      (await page.evaluate(() => performance.timeOrigin)) - start;
  }
  await page.waitForFunction(() => window.usable, null, { timeout: 60000 });
  if (view === "question") {
    const correct =
      build === "baseline"
        ? (await page.locator("#q-image img").getAttribute("src")).includes(
            "12spring25_q07",
          )
        : await page.evaluate(() => state.current.id === "12spring25_q07");
    if (!correct) throw Error("Unexpected question");
  }
  await page.waitForTimeout(650);
  const metrics = await page.evaluate(
    ({ earlierWindows, elapsedBeforeQuestion }) => {
      let cls = 0,
        group = 0,
        start = -Infinity,
        previous = -Infinity;
      for (const windowShifts of [...earlierWindows, shifts]) {
        group = 0;
        start = previous = -Infinity;
        for (const [time, value] of windowShifts) {
          if (time - previous >= 1000 || time - start >= 5000) {
            start = time;
            group = 0;
          }
          group += value;
          cls = Math.max(cls, group);
          previous = time;
        }
      }
      return {
        usable_ms: Math.round(elapsedBeforeQuestion + usable),
        cls: Number(cls.toFixed(4)),
      };
    },
    { earlierWindows, elapsedBeforeQuestion },
  );
  const requests = [...included.values()];
  rows.push({
    device,
    view,
    build,
    ...metrics,
    resources: requests.map((r) => ({
      file: r.url.split("/Rock-Paper-Scissors/").pop(),
      bytes: r.bytes,
    })),
    requests: requests.length,
    transfer_bytes: requests.reduce((sum, r) => sum + r.bytes, 0),
  });
  await context.close();
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
  });
  try {
    for (let run = 0; run < 3; run++)
      for (const device of ["desktop", "mobile"])
        for (const view of ["home", "question", "journey"])
          for (const build of ["baseline", "revised"])
            await measure(browser, build, device, view);
    const result = { chromium: browser.version(), measurements: rows };
    writeFileSync(
      process.argv[2] || "reports/practice-performance.json",
      JSON.stringify(result, null, 2) + "\n",
    );
    console.table(rows.map(({ resources, ...metrics }) => metrics));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

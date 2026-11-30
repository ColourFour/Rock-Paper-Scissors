const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const data = path.join(__dirname, "../data/practice-v1");
const manifest = JSON.parse(fs.readFileSync(path.join(data, "manifest.json")));
const base =
  (process.env.REVIEW_ORIGIN || "http://127.0.0.1:8197") +
  "/Rock-Paper-Scissors/";
const log = {
  courses: [],
  topics: 0,
  subtopics: 0,
  sizes: [],
  errors: [],
  externalRequests: [],
  writtenRequests: [],
};
const read = (name) => JSON.parse(fs.readFileSync(path.join(data, name)));
async function keyboardTo(page, selector) {
  for (let i = 0; i < 55; i++) {
    if (
      await page
        .locator(selector)
        .evaluate((el) => document.activeElement === el)
    )
      return;
    await page.keyboard.press("Tab");
  }
  throw Error("Keyboard could not reach " + selector);
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 860 },
    });
    const urls = [];
    page.on("pageerror", (err) => log.errors.push(err.message));
    page.on("request", (req) => {
      urls.push(req.url());
      if (!req.url().startsWith(base) && !req.url().startsWith("data:"))
        log.externalRequests.push(req.url());
      if (req.method() !== "GET" || req.postData())
        log.writtenRequests.push(req.url());
    });
    const ready = () => page.locator("#attempt:visible").waitFor();
    for (const [family, entry] of Object.entries(manifest.families)) {
      const familyData = read(entry.file);
      const ordered = familyData.rows.toSorted(
        (a, b) => a.courseScore - b.courseScore || (a.id < b.id ? -1 : 1),
      );
      await page.goto(base);
      await keyboardTo(page, '.courses a[href="./' + family + '/"]');
      const directoryStart = urls.length;
      await page.keyboard.press("Enter");
      await page.locator("#topic-directory .topic-card").first().waitFor();
      assert(await page.locator("#course-title").isVisible());
      assert.equal(await page.locator("#attempt").isVisible(), false);
      assert(!urls.slice(directoryStart).some(url => /\/(details|step-3)\//.test(url)));
      if (family === "p1") {
        assert(await page.locator("#course-random[data-guided]").isVisible());
        await keyboardTo(page, "#next-course-guide");
        await page.keyboard.press("Enter");
        assert(await page.locator("#topic-directory[data-guided]").isVisible());
        await page.keyboard.press("Enter");
        assert.equal(await page.locator("#course-guide").isVisible(), false);
        await page.locator("#open-course-guide").click();
        assert(await page.locator("#course-random[data-guided]").isVisible());
        await page.locator("#dismiss-course-guide").click();
      } else {
        assert.equal(await page.locator("#course-guide").isVisible(), false);
      }

      const subtopicLink = page.locator("#topic-directory li a").first();
      const scope = new URL(await subtopicLink.getAttribute("href"), page.url()).searchParams;
      await subtopicLink.click();
      await ready();
      assert.equal(await page.locator("#topic-select").inputValue(), scope.get("topic"));
      assert.equal(await page.locator("#subtopic-select").inputValue(), scope.get("subtopic"));
      await page.getByRole("link", { name: "Browse topics" }).click();
      await page.locator("#topic-directory .topic-card").first().waitFor();
      const topicLink = page.locator("#topic-directory h3 a").first();
      const linkedTopic = new URL(await topicLink.getAttribute("href"), page.url()).searchParams.get("topic");
      await topicLink.click();
      await ready();
      assert.equal(await page.locator("#topic-select").inputValue(), linkedTopic);
      assert.equal(await page.locator("#subtopic-select").inputValue(), "all");
      await page.goBack();
      await page.locator("#topic-directory .topic-card").first().waitFor();
      await keyboardTo(page, "#course-random");
      await page.keyboard.press("Enter");
      await ready();
      assert.equal(await page.evaluate(() => state.current.wholeQuestionStars), 1);
      const randomOpener = await page.evaluate(() => state.current.id);
      assert.match(
        await page.locator("#difficulty-select option:checked").textContent(),
        /Start at level 1/,
      );
      if (family === "p1") {
        await page.goto(base + family + "/?q=" + ordered[0].id);
        await ready();
        assert(await page.locator("#question-text").isVisible());
        await page.locator("#working").fill("y=6sqrt(x)-x^2/2+c\n6=12-8+c");
        await page.locator("#final-answer").fill("y=6sqrt(x)-x^2/2+2");
        await page.locator("#attempt button[type=submit]").click();
        assert.match(
          await page.locator("#feedback").innerText(),
          /4 \/ 4 marks/,
        );
      }
      await page.selectOption("#difficulty-select", "4");
      assert.equal(
        await page.evaluate(() => state.current.wholeQuestionStars),
        4,
      );
      await page.selectOption("#difficulty-select", "all");
      const topics = await page
        .locator("#topic-select option")
        .evaluateAll((opts) => opts.map((o) => o.value).slice(1));
      for (const topic of topics) {
        await page.selectOption("#topic-select", topic);
        await ready();
        assert(
          await page.evaluate((t) => state.current.coverage.includes(t), topic),
        );
        const orderedPool = await page.evaluate(() =>
          state.pool.map((q) => ({
            id: q.uid,
            rank:
              q.starTopic === elements.topicSelect.value ? q.packetRank : null,
          })),
        );
        assert.deepEqual(
          orderedPool,
          orderedPool.toSorted(
            (a, b) =>
              (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
              (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
          ),
        );
        const subs = await page
          .locator("#subtopic-select option")
          .evaluateAll((opts) => opts.map((o) => o.value).slice(1));
        for (const label of subs) {
          await page.selectOption("#subtopic-select", label);
          await ready();
          assert(
            await page.evaluate(
              (l) => subtopicsFor(state.current).includes(l),
              label,
            ),
          );
          log.subtopics++;
        }
        log.topics++;
      }
      log.courses.push({
        family,
        randomOpener,
        topics: topics.length,
      });
    }
    await page.goto(base + "p1/?q=12spring25_q07#part-a");
    await ready();
    assert.equal(new URL(page.url()).hash, "#part-a");
    const before = urls.length;
    const wording = await page.locator("#question-text").textContent();
    assert(
      wording.includes("3 tan² θ + 5 sin² θ ≡") &&
        wording.includes("Hence solve the equation") &&
        wording.includes("0° < θ < 270°") &&
        wording.includes("[3]") &&
        wording.includes("[4]"),
    );
    assert.equal(await page.locator("#part-a math mfrac").count(), 1);
    assert.equal(
      await page.locator("#question-image").getAttribute("src"),
      null,
    );
    await keyboardTo(page, "#working");
    await page.keyboard.type("3s^2/c^2+5s^2");
    await keyboardTo(page, "#attempt button[type=submit]");
    await page.keyboard.press("Enter");
    assert.match(await page.locator("#feedback").innerText(), /1 \/ 3 marks/);
    assert.equal(urls.length, before, "Submitting a response made a request");
    await page.selectOption("#attempt-part", "b");
    await page.locator("#attempt button[type=submit]").click();
    assert.match(
      await page.locator("#feedback").innerText(),
      /Guided self-check/,
    );
    assert.equal(
      await page.locator("#feedback input[type=checkbox]").count(),
      4,
    );
    assert.equal(await page.locator("#working").inputValue(), "");
    await page.selectOption("#attempt-part", "a");
    assert.equal(await page.locator("#working").inputValue(), "3s^2/c^2+5s^2");
    await page.locator("#original-scan summary").click();
    await page.waitForFunction(
      () => document.querySelector("#question-image").naturalWidth > 0,
    );
    await page.goto(base + "p1/?q=11summer21_q03");
    await ready();
    await page.selectOption("#attempt-part", "b");
    await page.locator("#working").fill("16+8x+x²\n16*1080+8*(-810)+243");
    await page.locator("#final-answer").fill("11053");
    await page.locator("#attempt button[type=submit]").click();
    assert.match(await page.locator("#feedback").innerText(), /2 \/ 3 marks/);
    await page.goto(base + "p1/?q=11summer21_q04");
    await ready();
    await page.waitForFunction(
      () => document.querySelector("#reviewed-figure").naturalWidth > 0,
    );
    assert.equal(
      await page.locator("#question-image").getAttribute("src"),
      null,
    );
    await page.locator("#final-answer").fill("2,2pi/8,1");
    await page.locator("#attempt button[type=submit]").click();
    assert.match(await page.locator("#feedback").innerText(), /3 \/ 3 marks/);
    const shared = "caie-9709-2010-s-11-q06";
    await page.goto(base + "p1/?topic=integration&q=" + shared);
    await ready();
    await page.locator("#working").fill("My shared draft");
    await page.locator("#mark-complete").click();
    await page.locator("#topic-select").selectOption("differentiation");
    await ready();
    assert.equal(await page.evaluate(() => state.current.uid), shared);
    await page.selectOption("#subtopic-select", {
      index: await page.evaluate(() =>
        [...elements.subtopicSelect.options].findIndex((o) =>
          subtopicsFor(state.current).includes(o.value),
        ),
      ),
    });
    await page.reload();
    await ready();
    assert.equal(
      await page.locator("#working").inputValue(),
      "My shared draft",
    );
    assert.equal(
      await page.locator("#mark-complete").getAttribute("aria-pressed"),
      "true",
    );
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + "p1/");
      await page.locator("#topic-directory .topic-card").first().waitFor();
      const random = await page.locator("#course-random").boundingBox();
      assert(random && random.y + random.height < 844);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.goto(base + "p1/?q=12spring25_q07");
      await ready();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Page overflow at " + width,
      );
      assert(await page.locator("#working").boundingBox());
      for (const id of [
        "#difficulty-select",
        "#topic-select",
        "#subtopic-select",
      ]) {
        const r = await page.locator(id).boundingBox();
        assert(r.x >= 0 && r.x + r.width <= width && r.y < 340);
      }
      if (process.env.SCREEN_DIR && width === 390)
        await page.screenshot({
          path: path.join(process.env.SCREEN_DIR, "phone.png"),
          fullPage: true,
        });
      log.sizes.push(width);
    }
    // Account for every reviewed ID, link and held scheme in the compact runtime.
    for (const [f, entry] of Object.entries(manifest.families)) {
      await page.goto(base + f + "/");
      await page.locator("#topic-directory .topic-card").first().waitFor();
      const runtime = await page.evaluate(() =>
        state.allQuestions.map((q) => [
          q.uid,
          q.id,
          q.courseScore,
          q.packetRank,
          q.questionImage,
          q.markSchemeImage,
        ]),
      );
      const full = read(entry.file).rows;
      const mapped = new Map(runtime.map((row) => [row[0], row.slice(1)]));
      assert.equal(mapped.size, full.length);
      for (const q of full)
        assert.deepEqual(mapped.get(q.id), [
          q.legacy,
          q.courseScore,
          q.packetRank,
          "../data/step-3/" + q.questionImage,
          q.schemeImage ? "../data/step-3/" + q.schemeImage : null,
        ]);
    }
    const missing = await page.evaluate(() => {
      elements.topicSelect.value = "all";
      const rated = state.allQuestions.find(question => question.courseScore !== null);
      const q = {
        ...rated,
        uid: "test-unrated",
        courseScore: null,
        wholeQuestionStars: null,
      };
      return [
        difficultyGroupFor(q),
        [q, rated].sort(compareQuestion)[1].uid,
      ];
    });
    assert.deepEqual(missing, ["unranked", "test-unrated"]);
    assert.deepEqual(log.errors, []);
    assert.deepEqual(log.externalRequests, []);
    assert.deepEqual(log.writtenRequests, []);
    console.log(JSON.stringify(log, null, 2));
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

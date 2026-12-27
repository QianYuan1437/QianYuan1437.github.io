// Run with Node, playwright-core and a local Chrome. No external requests.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { owner } from "../docs/catalog.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright-core");
const base = "https://qianyuan1437.github.io/";
const snapshot = JSON.parse(readFileSync(new URL("../docs/repos-data.json",import.meta.url)));
const browser = await chromium.launch({channel:"chrome"});
try {
  for (const mobile of [false,true]) {
    const page = await browser.newPage({isMobile:mobile,hasTouch:mobile,colorScheme:"light"});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const at = selector => page.locator(selector);
    let apiResponse;
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.hostname === "api.github.com") {
        return apiResponse ? route.fulfill({json:apiResponse}) : route.fulfill({status:403});
      }
      assert.equal(url.origin + "/",base);
      const file = url.pathname === "/" ? "/index.html" : url.pathname;
      return route.fulfill({path:fileURLToPath(new URL("../docs" + file,import.meta.url))});
    });
    await page.goto(base);
    await at(".card").first().waitFor();
    assert.equal(await at(".card").count(),snapshot.pages.length);
    assert.match(await at("#hero-meta").textContent(),/已保存的目录/);
    for (const width of mobile ? [320,360,375,390,414,540,700] : [701,768,860,861,1000,1001,1280,1440]) {
      await page.setViewportSize({width,height:width === 320 ? 560 : 800});
      const layout = await page.evaluate(() => {
        const rects = selector => [...document.querySelectorAll(selector)]
          .map(el => el.getBoundingClientRect()).filter(r => r.width);
        const ys = rects("nav a,nav .settings svg,nav .settings span").map(r => r.y+r.height/2);
        const row = rects(".card");
        return {
          columns:row.filter(r => r.top === row[0].top).length,
          overflow:document.documentElement.scrollWidth > innerWidth ||
            rects("nav,.card,.options,select").some(r => r.left < 0 || r.right > innerWidth),
          alignment:Math.max(...ys)-Math.min(...ys),
          target:Math.min(...rects("select,#chips button,.card-links a").map(r => r.height))
        };
      });
      assert.equal(layout.columns,width > 1000 ? 3 : width > 700 ? 2 : 1);
      assert(!layout.overflow && layout.alignment <= 1 && (!mobile || layout.target >= 44),width + JSON.stringify(layout));
    }
    if (mobile) await page.setViewportSize({width:320,height:560});
    const open = () => mobile ? at(".settings").tap() : at(".settings").click();
    await open();
    assert(await at("dialog").evaluate(d => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight));
    await at("[value=dark]").check();
    await at("[value=violet]").check();
    await at(".done").click();
    await page.reload();
    await at(".card").first().waitFor();
    assert.equal(await at("html").getAttribute("data-theme"),"dark");
    assert.equal(await at("html").getAttribute("data-accent"),"violet");
    await open();
    await at("#reset").click();
    await page.keyboard.press("Escape");
    await page.emulateMedia({colorScheme:"dark"});
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    await at("#sites").check();
    assert.equal(await at(".card").count(),snapshot.pages.filter(p => p.featured).length);
    await at("#search").fill("arxivcbf");
    assert.equal(await at(".visit").getAttribute("href"),base + "ArxivCBF/");
    assert.equal(await at(".repo").getAttribute("href"),"https://github.com/" + owner + "/ArxivCBF");
    await at("#origin").selectOption("fork");
    await at("#search").fill("no such repository 12345");
    await at("#clear").click();
    assert.equal(await at(".card").count(),snapshot.pages.length);
    await page.getByRole("button",{name:"研究",exact:true}).click();
    await at("#sort").selectOption("name");
    const sorted = snapshot.pages.filter(p => p.type === "研究")
      .sort((a,b) => Number(a.isFork)-Number(b.isFork) || a.name.localeCompare(b.name,"zh-CN"));
    assert.deepEqual(await at(".card h2").allTextContents(),sorted.map(p => p.name));
    apiResponse = [{owner:{login:owner},private:false,name:"New-Release",pushed_at:"2026-01-01",has_pages:true}];
    await page.reload();
    await page.getByText(/已向 GitHub 核对/).waitFor();
    assert.equal(await at(".card h2").textContent(),"New-Release");
    assert.equal(await at(".visit").getAttribute("href"),base+"New-Release/");
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(mobile ? "Mobile passed" : "Desktop passed");
  }
} finally {
  await browser.close();
}

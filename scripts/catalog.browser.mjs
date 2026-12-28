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
    for (const width of mobile ? [320,360,375,390,414,540,700] : [701,768,860,861,960,961,1000,1001,1280,1440]) {
      await page.setViewportSize({width,height:width === 320 ? 560 : 800});
      const layout = await page.evaluate(() => {
        const rects = selector => [...document.querySelectorAll(selector)]
          .map(el => el.getBoundingClientRect()).filter(r => r.width);
        const ys = rects("nav a,nav .settings svg,nav .settings span").map(r => r.y+r.height/2);
        const row = rects(".card");
        return {
          overlap:rects("#origin")[0].right > rects("#sort")[0].left ||
            rects(".sites")[0].right > rects("#origin")[0].left,
          columns:row.filter(r => r.top === row[0].top).length,
          overflow:document.documentElement.scrollWidth > innerWidth ||
            rects("nav,.card,.options,.picker button,#views").some(r => r.left < 0 || r.right > innerWidth),
          alignment:Math.max(...ys)-Math.min(...ys),
          target:Math.min(...rects(".picker button,#chips button,.card-links a").map(r => r.height))
        };
      });
      assert.equal(layout.columns,width > 1000 ? 3 : width > 700 ? 2 : 1);
      assert(!layout.overflow && !layout.overlap && layout.alignment <= 1 && (!mobile || layout.target >= 44),width + JSON.stringify(layout));
      for (const id of ["origin","sort"]) {
        if (mobile) await at("#"+id).tap();
        else await at("#"+id).click();
        const inBounds = await at("[role=listbox]:visible").evaluate(menu => {
          const rect = menu.getBoundingClientRect();
          return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight &&
            parseFloat(getComputedStyle(menu).borderRadius) > 0;
        });
        assert(inBounds,id+" "+width);
        await page.keyboard.press("Escape");
        assert.equal(await at("#"+id).getAttribute("aria-expanded"),"false");
        assert.equal(await page.evaluate(() => document.activeElement.id),id);
      }
    }
    if (mobile) await page.setViewportSize({width:320,height:560});
    const open = () => mobile ? at(".settings").tap() : at(".settings").click();
    await at("#views [value=list]").click();
    await at(".bookmark").first().click();
    await open();
    assert(await at("dialog").evaluate(d => d.scrollWidth <= d.clientWidth &&
      d.getBoundingClientRect().height <= innerHeight && d.querySelector(".done").getBoundingClientRect().bottom <= innerHeight));
    await at("[value=same]").check();
    await at("[value=mixed]").check();
    await at("[value=dark]").check();
    await at("[value=violet]").check();
    await at(".done").click();
    await page.reload();
    await at(".card").first().waitFor();
    assert.equal(await at("html").getAttribute("data-theme"),"dark");
    assert.equal(await at("html").getAttribute("data-accent"),"violet");
    assert.equal(await at("html").getAttribute("data-view"),"list");
    assert.equal(await at(".card [target]").count(),0);
    assert.equal(await at(".bookmark[aria-pressed=true]").count(),1);
    assert.deepEqual(await at(".card h2").allTextContents(),snapshot.pages.map(p => p.name));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole("button",{name:"收藏",exact:true}).click();
    assert.equal(await at(".card").count(),1);
    await at(".bookmark").click();
    assert(await at("#empty").isVisible());
    await at("#clear").click();
    await open();
    await at("#reset").click();
    await page.keyboard.press("Escape");
    await page.emulateMedia({colorScheme:"dark"});
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    assert.equal(await at("html").getAttribute("data-view"),"grid");
    assert.equal(await at(".card h2 a").first().getAttribute("target"),"_blank");
    await at("#origin").click();
    await at("h1").click();
    assert(await at("#sources").isHidden());
    await at("#origin").focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    assert.equal(await at(".card").count(),snapshot.pages.filter(p=>p.isFork).length);
    await at("#clear").click();
    await at("#sites").check();
    assert.equal(await at(".card").count(),snapshot.pages.filter(p => p.featured).length);
    await at("#search").fill("arxivcbf");
    assert.equal(await at(".visit").getAttribute("href"),base + "ArxivCBF/");
    assert.equal(await at(".repo").getAttribute("href"),"https://github.com/" + owner + "/ArxivCBF");
    await at("#origin").click();
    await at('[data-value="fork"]').click();
    assert(await at("#empty").isVisible());
    await at("#erase").click();
    assert.equal(await at(".card").count(),snapshot.pages.filter(p=>p.isFork && p.featured).length);
    await at("#search").fill("no such repository 12345");
    await at("#clear").click();
    assert.equal(await at(".card").count(),snapshot.pages.length);
    await page.getByRole("button",{name:"研究",exact:true}).click();
    await at("#sort").click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    const sorted = snapshot.pages.filter(p => p.type === "研究")
      .sort((a,b) => Number(a.isFork)-Number(b.isFork) || a.name.localeCompare(b.name,"zh-CN"));
    assert.deepEqual(await at(".card h2").allTextContents(),sorted.map(p => p.name));
    await at("#sort").click();
    await at('[data-value="reverse"]').click();
    const reversed = sorted.slice().sort((a,b) => Number(a.isFork)-Number(b.isFork) || b.name.localeCompare(a.name,"zh-CN"));
    assert.deepEqual(await at(".card h2").allTextContents(),reversed.map(p => p.name));
    await page.reload();
    await at(".card").first().waitFor();
    assert.equal(await at("#sort").getAttribute("value"),"reverse");
    await at("#sort").click();
    await at('[data-value="oldest"]').click();
    const oldest = snapshot.pages.slice().sort((a,b) => Number(a.isFork)-Number(b.isFork) ||
      Date.parse(a.updated_at)-Date.parse(b.updated_at));
    assert.deepEqual(await at(".card h2").allTextContents(),oldest.map(p => p.name));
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

import { test } from "node:test";
import assert from "node:assert/strict";
import { owner, buildPages, fetchPages } from "../docs/catalog.mjs";

const repo = {name:"New-Test", owner:{login:owner}, private:false, pushed_at:"2026-01-01", has_pages:true, fork:true};
test("only public owned projects, including deployed forks, excluding self", () => {
  const pages = buildPages([repo,repo,{...repo,name:"secret",private:true},
    {...repo,name:"other",owner:{login:"someone"}},{...repo,name:owner+".github.io"}]);
  assert.equal(pages.length,1);
  assert.equal(pages[0].url,"https://qianyuan1437.github.io/New-Test/");
  assert.equal(pages[0].isFork,true);
});
test("no invented sites, OSS uses the domain, ordinary repositories stay on GitHub", () => {
  const pages = buildPages([{...repo,has_pages:false,homepage:"javascript:bad"},
    {...repo,has_pages:false,name:"osssync"}]);
  assert.equal(pages.length,2);
  assert.equal(pages.find(p=>p.name===repo.name).featured,false);
  assert.equal(pages.find(p=>p.name==="osssync").url,"https://143709123.xyz/software/oss-sync/");
});
test("stable across API ordering and paginates", async t => {
  const batch = Array.from({length:100},(_,i)=>({...repo,name:"site"+i}));
  assert.deepEqual(buildPages(batch),buildPages(batch.slice().reverse()));
  const orig = globalThis.fetch;
  t.after(()=>{ globalThis.fetch = orig; });
  globalThis.fetch = async url => Response.json(url.endsWith("page=1") ? batch : [repo]);
  assert.equal((await fetchPages()).length,101);
  globalThis.fetch = async () => Response.json([]);
  await assert.rejects(fetchPages(), /Empty/);
});

export const owner = "QianYuan1437";
const host = owner.toLowerCase() + ".github.io";
const labels = {
  ArxivCBF: "arXiv 控制障碍函数（CBF）论文追踪",
  IEEECBF: "控制障碍函数（CBF）期刊与预印本追踪",
  "DOB-VS-ESO": "扰动观测器与扩张状态观测器对比解析",
  "IK-Show": "IK Zoo · 逆运动学",
  "RC-Show": "RC Zoo",
};
function category(name, desc) {
  if (/study|guide|interview|learning|isaacgym|Q2A2/i.test(name)) return ["学习","📚"];
  if (/arxiv|paper|research|robot|cbf|control|dob|eso|atlas|arm|show/i.test(name)) return ["研究","🧠"];
  if (/monitor|tool|dashboard|script|sync|api|bot|oss|工具|软件|播放器|日程/i.test(name+" "+desc)) return ["工具","🔧"];
  return ["内容","📰"];
}

export function buildPages(repos) {
  const pages = new Map();
  for (const r of repos) {
    if (r.private !== false || r.owner?.login?.toLowerCase() !== owner.toLowerCase()
        || !/^[a-z0-9_.-]+$/i.test(r.name) || r.name.toLowerCase() === host) continue;
    const name = r.name;
    const desc = labels[name] || r.description || "暂无仓库描述。";
    const [type, icon] = category(name, desc);
    const path = "/" + name + "/";
    const repo = "https://github.com/" + owner + "/" + name;
    let url = repo;
    if (r.has_pages) url = name === "143709123.xyz" ? "https://143709123.xyz/" : "https://" + host + path;
    if (name === "osssync") url = "https://143709123.xyz/software/oss-sync/";
    pages.set(name, { repoName:name, name, desc, url, path:new URL(url).pathname, type, icon,
      badge:type, featured:url !== repo, updated_at:r.pushed_at || r.updated_at, isFork:Boolean(r.fork) });
  }
  return [...pages.values()].sort((a,b) => b.updated_at.localeCompare(a.updated_at) || a.name.localeCompare(b.name,"en"));
}

export async function fetchPages(token) {
  const headers = {Accept:"application/vnd.github+json"};
  if (token) headers.Authorization = "Bearer " + token;
  const repos = [];
  for (let page = 1; ; page++) {
    const url = "https://api.github.com/users/" + owner + "/repos?type=owner&per_page=100&sort=full_name&page=" + page;
    const res = await fetch(url, {headers, signal:AbortSignal.timeout(10000)});
    if (!res.ok) throw new Error("GitHub HTTP " + res.status);
    const batch = await res.json();
    if (!Array.isArray(batch)) throw new Error("Invalid repository list");
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const pages = buildPages(repos);
  if (!pages.length) throw new Error("Empty repository list");
  return pages;
}

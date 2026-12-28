"use strict";
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const view = $("#view");
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat(9).filter(x => x != null && x !== false));
  return el;
}
const store = {
  get(k, d) { try { const v = localStorage.getItem("vd." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("vd." + k, JSON.stringify(v)); return true; } catch { return false; } }
};
const safe = u => /^https:\/\//i.test(u || "") ? u : null;
const out = (u, props, ...kids) => h("a", { href: safe(u) || "#", target: "_blank", rel: "noopener", ...props }, ...kids);
const DAY = 864e5;
const dayNo = () => Math.floor((Date.now() + 72e5) / DAY);          // days, South African time
const weekNo = () => Math.floor((dayNo() - 4) / 7);                 // weeks start on Monday
function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 6e4);
  if (!(m >= 0)) return "just now";
  if (m < 60) return m + " min ago";
  if (m < 1440) return Math.round(m / 60) + " h ago";
  const d = Math.round(m / 1440); return d + (d === 1 ? " day ago" : " days ago");
}
const dateStr = iso => new Date(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Johannesburg" });
const cacheData = {};
async function load(path) {
  if (cacheData[path] && Date.now() - cacheData[path].t < 6e5) return cacheData[path].v;
  const r = await fetch(path);
  if (!r.ok) throw new Error("Could not load " + path);
  const v = await r.json(); cacheData[path] = { t: Date.now(), v }; return v;
}
/* Lesson text: "## " heading, "- " bullet, "1. " numbered step, otherwise paragraph. */
function prose(lines) {
  const o = []; let list = null, kind = "";
  for (const l of lines) {
    const m = l.match(/^(- |\d+\. )/);
    if (m) {
      const k = m[1] === "- " ? "ul" : "ol";
      if (!list || kind !== k) { list = h(k); kind = k; o.push(list); }
      list.append(h("li", null, l.slice(m[1].length)));
    } else { list = null; o.push(l.startsWith("## ") ? h("h2", null, l.slice(3)) : h("p", null, l)); }
  }
  return o;
}
const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", brief: "M4 8h16v11H4zM9 8V5h6v3M4 13h16", play: "M12 3a9 9 0 100 18 9 9 0 000-18zM10 8.500l5.500 3.500-5.500 3.500z",
  coin: "M12 3a9 9 0 100 18 9 9 0 000-18zM9.500 17V7.500h3a2.700 2.700 0 010 5.400h-3M12.500 13l2.800 4", book: "M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13",
  pad: "M7 7.500h10a4.800 4.800 0 010 9.600c-2 0-2.500-2.100-5-2.100s-3 2.100-5 2.100a4.800 4.800 0 010-9.600zM8 10v3.500M6.200 11.800h3.600M16.500 11.800h.01",
  bell: "M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 21h4", bulb: "M9.500 18h5M10.500 21h3M8 14.500a6 6 0 118 0c-.8.800-1.200 1.500-1.300 2h-5.400c-.1-.5-.5-1.200-1.300-2z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM5 20c1-4 4-5 7-5s6 1 7 5", build: "M3 20h18M5 20V9l7-5 7 5v11M10 20v-6h4v6", code: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  cart: "M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01", chart: "M5 20v-7M12 20V5M19 20v-11", flag: "M5 21V4M5 5h13l-3 4 3 4H5", sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
  shield: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z", pen: "M4 20l1-4L16 5l3 3L8 19z", up: "M7 17L17 7M9 7h8v8", down: "M7 7l10 10M17 9v8H9", card: "M3 6h18v12H3zM3 10h18", plus: "M12 5v14M5 12h14", back: "M19 12H5M11 6l-6 6 6 6"
};
const ic = n => { const s = h("span", { "aria-hidden": "true", style: "display:grid;place-items:center" }); s.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + ICONS[n] + '"/></svg>'; return s; };
const tile = (icon, color) => h("span", { class: "tile " + (color || "") }, ICONS[icon] ? ic(icon) : icon);
const meter = (n, of) => h("span", { class: "meter", "aria-hidden": "true" }, h("i", { style: "width:" + Math.round(100 * n / Math.max(1, of)) + "%" }));
const GROUP_LOOK = [["bulb", ""], ["flag", "red"], ["pen", "pink"], ["chart", "orange"], ["sliders", ""], ["shield", "red"], ["build", "pink"]];
const SECTOR_LOOK = { "Engineering & construction": ["build", "", "var(--black)"], "Software & technology": ["code", "red", "var(--red)"], "Trade & services": ["cart", "orange", "var(--orange)"], "Trade, retail & services": ["cart", "orange"], "Leadership": ["user", "pink"] };
const sectorTile = s => { const l = SECTOR_LOOK[s] || ["coin", "pink"]; return tile(l[0], l[1]); };
const row = (href, title, sub, done, t) => h("a", { class: "row has-tile" + (done ? " done" : ""), href }, t, h("span", null, h("b", null, title), sub && h("span", { class: "soft" }, sub)));
const back = (href, label) => h("a", { class: "back", href, style: "display:inline-flex;align-items:center;gap:8px;text-decoration:none" }, ic("back"), label);
function chips(names, cur, pick) {
  return h("div", { class: "chips" }, names.map(n => h("button", { type: "button", "aria-pressed": String(n === cur), onclick: () => pick(n) }, n)));
}
function markDone(key, id, on) { const d = store.get(key, []); const s = new Set(d); on ? s.add(id) : s.delete(id); store.set(key, [...s]); }

/* ---------- read aloud ---------- */
const reader = { queue: [], i: 0, token: 0, playing: false, title: "", next: null };
function voice() {
  const v = speechSynthesis.getVoices();
  return v.find(x => /en[-_]ZA/i.test(x.lang)) || v.find(x => /en[-_]GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang));
}
function listen(title, lines, next) {
  if (!("speechSynthesis" in window)) return alert("This phone's browser cannot read aloud.");
  reader.queue = [title + ".", ...lines.flatMap(l => l.replace(/^(## |- )/, "").match(/[^.!?]+[.!?]*\s*/g) || [])];
  Object.assign(reader, { i: 0, title, next }); play();
}
function play() {
  const t = ++reader.token; speechSynthesis.cancel(); reader.playing = true; drawPlayer();
  const step = () => {
    if (t !== reader.token) return;
    if (reader.i >= reader.queue.length) { const n = reader.next; stop(); if (n) n(); return; }
    const u = new SpeechSynthesisUtterance(reader.queue[reader.i]);
    const v = voice(); if (v) u.voice = v; u.lang = v ? v.lang : "en-ZA"; u.rate = store.get("rate", 1);
    u.onend = () => { if (t === reader.token) { reader.i++; step(); } };
    u.onerror = () => { if (t === reader.token) { reader.playing = false; reader.token++; drawPlayer(); } };
    speechSynthesis.speak(u);
  };
  step();
}
function pause() { reader.token++; speechSynthesis.cancel(); reader.playing = false; drawPlayer(); }
function stop() { reader.token++; speechSynthesis.cancel(); reader.playing = false; reader.queue = []; drawPlayer(); }
function drawPlayer() {
  const p = $("#player"); p.hidden = !reader.queue.length; if (p.hidden) return;
  const rate = store.get("rate", 1);
  p.replaceChildren(h("span", null, reader.title),
    h("button", { type: "button", "aria-label": "Reading speed", onclick: () => { store.set("rate", rate >= 1.5 ? 0.9 : rate >= 1.2 ? 1.5 : rate >= 1 ? 1.2 : 1); reader.playing ? play() : drawPlayer(); } }, rate + "×"),
    h("button", { type: "button", onclick: () => reader.playing ? pause() : play() }, reader.playing ? "Pause" : "Play"),
    h("button", { type: "button", onclick: stop }, "Stop"));
}

/* ---------- tabs ---------- */
const TABS = [["daily", "Daily updates"], ["principles", "Principles"], ["people", "Successes & failures"], ["opportunities", "Opportunities"],
  ["learn", "Videos & notes"], ["problems", "Business problem"], ["game", "Money game"], ["motivation", "Motivation"]];
const lessons = PRINCIPLES.flatMap(g => g.lessons.map(l => ({ ...l, group: g.name })));
const staleNote = iso => Date.now() - new Date(iso) > 36 * 36e5 &&
  h("div", { class: "card warn" }, "This was last updated " + ago(iso) + ". You may be offline, or the daily update may have stopped. Check the Actions page on GitHub.");

let newsFilter = "All";
async function daily() {
  const n = await load("data/news.json");
  const look = { saBusiness: ["chart", ""], saPolitics: ["flag", "red"], worldBusiness: ["chart", "pink"], worldPolitics: ["flag", "orange"] };
  const names = { saBusiness: "SA business", saPolitics: "SA politics", worldBusiness: "World business", worldPolitics: "World politics" };
  const l = lessons[dayNo() % lessons.length];
  const body = h("div");
  const draw = () => body.replaceChildren(
    chips(["All", ...Object.values(names)], newsFilter, x => { newsFilter = x; draw(); }),
    ...Object.entries(names).filter(([, v]) => newsFilter === "All" || newsFilter === v).map(([k, v]) => {
      const items = (n.sections[k] || []).slice(0, newsFilter === "All" ? 6 : 40);
      return h("section", null, h("h2", null, v),
        items.length ? h("div", { class: "list" }, items.map(i => out(i.url, { class: "row has-tile" }, tile(...look[k]), h("span", null, h("b", null, i.title), i.text && h("span", { class: "soft" }, i.text), h("span", { class: "soft" }, i.source + ", " + ago(i.date))))))
          : h("p", { class: "soft" }, "No recent stories. The next update will try again."));
    }));
  draw();
  let fresh = null; try { const o = await load("data/opportunities.json"); fresh = [...o.funding, ...o.tenders].filter(i => new Date(i.first) > Date.now() - 7 * DAY).length; } catch { /* tile shows a dash */ }
  const known = store.get("lessons", []).length, solved = Object.values(store.get("answers", {})).filter(a => a.seen).length, w = PROBLEMS[weekNo() % PROBLEMS.length];
  return [h("h1", null, new Date().toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" })),
    h("p", { class: "soft" }, "News updated " + ago(n.updated) + ". Tap a story to read it at the source."), staleNote(n.updated),
    h("a", { class: "hero", href: "#principles" }, h("span", { class: "top" }, "My progress", h("span", { class: "pill" }, solved + " of " + PROBLEMS.length + " problems")),
      h("span", { class: "big" }, known + " of " + lessons.length), "lessons learned", meter(known, lessons.length)),
    h("div", { class: "pair" },
      h("a", { class: "card", href: "#opportunities" }, h("span", { class: "soft" }, "New this week"), h("span", { class: "big" }, fresh == null ? "–" : String(fresh)), h("span", { class: "soft" }, "opportunities")),
      h("a", { class: "hero red", href: "#problems/" + w.id }, "This week's problem", h("b", null, w.t))),
    h("div", { class: "list" }, row("#principles/" + l.id, "Today's lesson: " + l.t, l.s, false, tile("bulb", "red"))),
    body];
}

function openLesson(id, base) {
  const i = lessons.findIndex(x => x.id === id); if (i < 0) return null;
  const l = lessons[i], nx = lessons[i + 1], done = store.get("lessons", []).includes(id);
  const say = k => { const x = lessons[k]; if (x) listen(x.t, x.b, () => { if (store.get("autonext", true)) say(k + 1); }); };
  return [back("#" + base, base === "learn" ? "Videos & notes" : "Principles"), h("h1", null, l.t), h("p", { class: "soft" }, l.group),
    h("button", { class: "btn", type: "button", onclick: () => say(i) }, "Listen"), prose(l.b),
    l.links && [h("h2", null, "Official links"), h("ul", null, l.links.map(([t, u]) => h("li", null, out(u, null, t))))],
    h("label", { class: "check" }, h("input", { type: "checkbox", checked: done, onchange: e => markDone("lessons", id, e.target.checked) }), "I have learned this"),
    notes("lesson." + id),
    nx && h("a", { class: "btn alt", href: "#" + base + "/" + nx.id }, "Next: " + nx.t)];
}
function notes(key) {
  const st = h("span", { class: "soft", role: "status" });
  return h("label", null, "My notes (saved on this phone) ", st,
    h("textarea", { placeholder: "What will you use from this?", value: store.get("notes", {})[key] || "",
      oninput: e => { const n = store.get("notes", {}); n[key] = e.target.value; st.textContent = store.set("notes", n) ? "Saved" : "Could not save"; } }));
}
function lessonList(base) {
  const done = store.get("lessons", []);
  return PRINCIPLES.map((g, i) => [h("h2", null, g.name), h("div", { class: "list" }, g.lessons.map(l => row("#" + base + "/" + l.id, l.t, l.s, done.includes(l.id), tile(...GROUP_LOOK[i]))))]);
}
function principles(id) {
  if (id) return openLesson(id, "principles");
  const known = store.get("lessons", []), d = store.get("roadmap", []), total = ROADMAP.reduce((a, s) => a + s.items.length, 0);
  return [h("h1", null, "Business principles"), h("p", null, "Work from the top. Together these lessons cover the fundamentals of starting and running a company."),
    h("div", { class: "hero red" }, h("span", { class: "top" }, "Lessons learned", h("span", { class: "pill" }, d.length + " of " + total + " roadmap steps")), h("span", { class: "big" }, known.length + " of " + lessons.length), meter(known.length, lessons.length)),
    h("div", { class: "list" }, PRINCIPLES.map((g, i) => { const n = g.lessons.filter(l => known.includes(l.id)).length;
      return h("div", { class: "row has-tile" }, tile(...GROUP_LOOK[i]), h("span", null, h("span", { class: "split" }, h("span", null, g.name), h("b", null, n + " of " + g.lessons.length)), meter(n, g.lessons.length))); })),
    h("details", { class: "card lead" }, h("summary", null, h("strong", null, "My company roadmap: " + d.length + " of " + total + " done")),
      ROADMAP.map((s, a) => [h("h3", null, s.t), s.items.map((x, b) => h("label", { class: "check" },
        h("input", { type: "checkbox", checked: d.includes(a + "." + b), onchange: e => markDone("roadmap", a + "." + b, e.target.checked) }), x))])),
    lessonList("principles")];
}

let peopleFilter = "All";
function people(id) {
  if (id) {
    const p = PEOPLE.find(x => x.id === id); if (!p) return null;
    const secs = [["Background", p.background], [p.won ? "How they succeeded" : "What went wrong", p.story], [p.won ? "Principles they applied" : "Principles they did not apply", p.principles], ["What to take from this", p.lesson]];
    const lines = secs.flatMap(([t, b]) => ["## " + t, ...[].concat(b)]);
    return [back("#people", "Successes & failures"), h("h1", null, p.name), h("p", { class: "soft" }, p.company),
      h("button", { class: "btn", type: "button", onclick: () => listen(p.name, lines) }, "Listen"), prose(lines),
      p.links && h("p", null, "Related lessons: ", p.links.map((x, i) => { const l = lessons.find(y => y.id === x); return [i ? ", " : "", h("a", { href: "#principles/" + x }, l.t)]; })),
      notes("person." + id),
      h("p", { class: "soft" }, "A summary of public reporting, checked December 2026. ", out("https://www.google.com/search?q=" + encodeURIComponent(p.name + " " + p.company), null, "Read more"))];
  }
  const show = PEOPLE.filter(p => peopleFilter === "All" || (peopleFilter === "Succeeded") === p.won);
  return [h("h1", null, "Successes and failures"), h("p", null, "Real people, what they started with, and the principles that decided the result."),
    chips(["All", "Succeeded", "Failed"], peopleFilter, x => { peopleFilter = x; render(true); }),
    h("div", { class: "list" }, show.map(p => row("#people/" + p.id, p.name, (p.won ? "Succeeded: " : "Failed: ") + p.company + ". " + p.short, false, tile(p.won ? "up" : "down", p.won ? "" : "red"))))];
}

/* Open tenders by sector. The rows beneath are the legend and the table. */
function donut(by, total) {
  const R = 78, C = 2 * Math.PI * R, parts = Object.keys(SECTOR_LOOK).filter(k => by[k]).map(k => [k, by[k].length, SECTOR_LOOK[k][2]]);
  let at = 0;
  const arcs = parts.map(([k, n, c]) => { const len = n / total * C, gap = parts.length > 1 ? 3 : 0, s = '<circle cx="95" cy="95" r="' + R + '" style="stroke:' + c + '" stroke-width="22" stroke-dasharray="' + Math.max(1, len - gap) + " " + C + '" stroke-dashoffset="' + -at + '" transform="rotate(-90 95 95)"><title>' + k.replace("&", "&amp;") + ": " + n + "</title></circle>"; at += len; return s; }).join("");
  const ring = h("div", { class: "donut" }); ring.innerHTML = '<svg viewBox="0 0 190 190" aria-hidden="true">' + arcs + "</svg>";
  ring.append(h("div", null, h("b", null, String(total)), h("span", { class: "soft" }, "open tenders")));
  return h("div", { class: "card" }, ring, parts.map(([k, n, c]) => h("button", { class: "key", type: "button", onclick: () => { const e = document.getElementById("sec-" + k[0]); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - $("header").offsetHeight - 8); } },
    h("i", { style: "background:" + c }), h("span", null, k), h("b", null, String(n)), h("small", null, Math.round(100 * n / total) + "%"))));
}
let oppFilter = "New this week";
async function opportunities() {
  const o = await load("data/opportunities.json"), body = h("div"), wk = Date.now() - 7 * DAY;
  const card = i => out(i.url, { class: "row has-tile" }, sectorTile(i.sector), h("span", null, h("b", null, i.title),
    h("span", { class: "soft" }, new Date(i.first) > wk && h("span", { class: "tag new" }, "New"), i.sector && h("span", { class: "tag" }, i.sector),
      i.source, i.closes ? ", closes " + dateStr(i.closes) : ", " + ago(i.date), i.ref ? ", ref " + i.ref : "")));
  const list = (a, none) => a.length ? h("div", { class: "list" }, a.map(card)) : h("p", { class: "soft" }, none);
  const tenderNote = h("p", { class: "soft" }, "Tapping a tender opens its document. Search the reference on ", out("https://www.etenders.gov.za/Home/opportunities?id=1", null, "eTenders"), " to confirm the closing date and any briefing before you bid.");
  const draw = () => {
    let c;
    if (oppFilter === "New this week") {
      const f = o.funding.filter(i => new Date(i.first) > wk), t = o.tenders.filter(i => new Date(i.first) > wk);
      c = [h("h2", null, "Funding and programmes"), list(f, "Nothing new this week. See the funding directory."), h("h2", null, "Government tenders"), tenderNote, list(t.slice(0, 25), "No new tenders this week.")];
    } else if (oppFilter === "Tenders") {
      const by = {}; o.tenders.forEach(i => (by[i.sector] ||= []).push(i));
      c = [o.tenders.length > 0 && donut(by, o.tenders.length), tenderNote, ...Object.entries(by).map(([k, v]) => [h("h2", { id: "sec-" + k[0] }, k), list(v, "")]).flat(), !o.tenders.length && h("p", null, "No open tenders loaded.")];
    } else if (oppFilter === "Funding news") c = [list(o.funding, "No recent items.")];
    else if (oppFilter === "Funding directory") c = [h("p", null, "Programmes for young or small business owners. Amounts and rules change, so confirm on the official site. None of the genuine programmes asks you to pay to apply."),
      ...FUNDING.map(f => h("div", { class: "card" }, h("h3", null, f.t), h("p", null, f.what), h("p", { class: "soft" }, f.who), f.note && h("p", { class: "soft" }, f.note), out(f.url, null, "Official site")))];
    else c = [h("p", null, "Ideas that can start within R10,000 to R100,000. The costs are rough planning estimates, not quotes, so check real prices."),
      ...IDEAS.map(i => h("details", { class: "card" }, h("summary", null, h("strong", null, i.t), h("span", { class: "soft", style: "display:block" }, i.sector + ", roughly " + i.cost)),
        h("p", null, i.why), h("p", null, h("strong", null, "Test it first: "), i.test), h("p", null, h("strong", null, "Main risk: "), i.risk)))];
    body.replaceChildren(chips(["New this week", "Tenders", "Funding news", "Funding directory", "Start-up ideas"], oppFilter, x => { oppFilter = x; draw(); }), ...c.flat(9).filter(Boolean));
  };
  draw();
  return [h("h1", null, "Business opportunities"), h("p", null, "For South Africans under 35 and early in their careers. ", h("a", { href: "#principles/opportunity-score" }, "How to score an opportunity")),
    h("p", { class: "soft" }, "Updated " + ago(o.updated) + "."), staleNote(o.updated), body];
}

const vidRow = v => h("a", { class: "row vid", href: "#learn/v-" + v.id }, h("img", { src: "https://i.ytimg.com/vi/" + v.id + "/mqdefault.jpg", alt: "", loading: "lazy" }),
  h("span", null, h("b", null, v.title), h("span", { class: "soft" }, v.by + (v.len ? ", " + v.len : v.date ? ", " + ago(v.date) : ""))));
let learnFilter = "Videos";
async function learn(id) {
  let fresh = [];
  try { fresh = (await load("data/videos.json")).videos; } catch { /* curated list still works */ }
  if (id && id.startsWith("v-")) {
    const v = [...VIDEOS.flatMap(g => g.items), ...fresh].find(x => x.id === id.slice(2)); if (!v) return null;
    return [back("#learn", "Videos & notes"), h("div", { class: "frame" }, h("iframe", { src: "https://www.youtube-nocookie.com/embed/" + v.id + "?playsinline=1", title: v.title, allow: "fullscreen; encrypted-media; picture-in-picture", referrerpolicy: "strict-origin-when-cross-origin", allowfullscreen: "" })),
      h("h1", null, v.title), h("p", { class: "soft" }, v.by), out("https://www.youtube.com/watch?v=" + v.id, null, "Open in YouTube"), h("p"), notes("video." + v.id)];
  }
  if (id) return openLesson(id, "learn");
  const body = h("div");
  const draw = () => {
    let c;
    if (learnFilter === "Videos") c = VIDEOS.map(g => [h("h2", null, g.name), h("div", { class: "list" }, g.items.map(vidRow))]);
    else if (learnFilter === "New videos") c = fresh.length ? [h("p", { class: "soft" }, "Latest uploads from business channels, refreshed daily."), h("div", { class: "list" }, fresh.map(vidRow))] : [h("p", null, "No new videos loaded yet.")];
    else if (learnFilter === "Notes to listen to") c = [h("p", null, "Open a note and tap Listen. Your phone reads it aloud, then moves on to the next one. Keep the screen on, because iPhones stop this kind of speech when locked."),
      h("label", { class: "check" }, h("input", { type: "checkbox", checked: store.get("autonext", true), onchange: e => store.set("autonext", e.target.checked) }), "Continue to the next note"), lessonList("learn")];
    else c = social(draw);
    body.replaceChildren(chips(["Videos", "New videos", "Notes to listen to", "TikTok & Instagram"], learnFilter, x => { learnFilter = x; draw(); }), ...c.flat(9).filter(Boolean));
  };
  draw();
  return [h("h1", null, "Educational videos and notes"), body];
}
function social(draw) {
  const saved = store.get("saved", []), t = h("input", { placeholder: "e.g. Pricing advice", "aria-label": "Title" }), u = h("input", { type: "url", placeholder: "https://…", "aria-label": "Link" }), er = h("p", { class: "err", role: "alert" });
  const topics = ["small business South Africa", "SWOT analysis", "business finance basics", "leadership skills", "entrepreneur South Africa"];
  return [h("p", null, "TikTok and Instagram do not let other apps list their videos, so these open a search there. Save the good ones below."),
    h("div", { class: "list" }, topics.map(q => h("div", { class: "row" }, h("b", null, q[0].toUpperCase() + q.slice(1)), out("https://www.tiktok.com/search?q=" + encodeURIComponent(q), null, "TikTok"), "  ·  ", out("https://www.instagram.com/explore/search/keyword/?q=" + encodeURIComponent(q), null, "Instagram")))),
    h("h2", null, "My saved videos"),
    saved.length > 0 && h("div", { class: "list" }, saved.map((s, i) => h("div", { class: "row" }, out(s.u, null, s.t), h("button", { class: "btn alt", type: "button", style: "float:right;margin:0", onclick: () => { if (confirm("Remove “" + s.t + "”?")) { saved.splice(i, 1); store.set("saved", saved); draw(); } } }, "Remove")))),
    h("label", null, "Title", t), h("label", null, "Link from TikTok, Instagram or anywhere", u), er,
    h("button", { class: "btn", type: "button", onclick: () => {
      if (!safe(u.value.trim())) { er.textContent = "Paste a full link that starts with https://"; return; }
      saved.unshift({ t: t.value.trim() || "Saved video", u: u.value.trim() }); store.set("saved", saved); draw();
    } }, "Save video")];
}

function problems(id) {
  if (id) {
    const i = PROBLEMS.findIndex(x => x.id === id); if (i < 0) return null;
    const p = PROBLEMS[i], ans = store.get("answers", {}), a = ans[id] || { text: "", marks: [] };
    const st = h("span", { class: "soft", role: "status" }), save = () => { ans[id] = a; st.textContent = store.set("answers", ans) ? "Saved" : "Could not save"; };
    const model = h("div"), btn = h("button", { class: "btn", type: "button", onclick: () => {
      if (a.text.trim().length < 80 && !confirm("You have written very little. You learn more by trying first. Show the answer anyway?")) return;
      a.seen = true; save(); show();
    } }, "Compare with the worked answer");
    const score = h("p", { role: "status" });
    const tally = () => { score.textContent = "Your score: " + a.marks.length + " of " + p.rubric.length; };
    const show = () => { btn.hidden = true; model.replaceChildren(h("h2", null, "Worked answer"), ...prose(p.answer), h("h2", null, "Score yourself"), h("p", { class: "soft" }, "Tick only what your own answer covered."),
      ...p.rubric.map((r, k) => h("label", { class: "check" }, h("input", { type: "checkbox", checked: a.marks.includes(k), onchange: e => { a.marks = a.marks.filter(x => x !== k); if (e.target.checked) a.marks.push(k); save(); tally(); } }), r)), score,
      h("p", null, "Revise: ", p.links.map((x, k) => [k ? ", " : "", h("a", { href: "#principles/" + x }, lessons.find(y => y.id === x).t)]).flat())); tally(); };
    if (a.seen) show();
    return [back("#problems", "Business problems"), h("h1", null, p.t), h("p", { class: "soft" }, p.sector), prose(p.brief), h("h2", null, "Your task"), h("ol", null, p.tasks.map(x => h("li", null, x))),
      h("details", { class: "card" }, h("summary", null, "Give me a hint"), h("p", null, p.hint)),
      h("label", null, "Your analysis ", st, h("textarea", { style: "min-height:240px", value: a.text, oninput: e => { a.text = e.target.value; save(); } })), btn, model];
  }
  const a = store.get("answers", {}), w = PROBLEMS[weekNo() % PROBLEMS.length];
  const sub = p => p.sector + (a[p.id]?.seen ? ", scored " + a[p.id].marks.length + " of " + p.rubric.length : a[p.id]?.text ? ", started" : "");
  return [h("h1", null, "Business problems"), h("p", null, "Write your own analysis first, then compare it with a worked answer and score yourself."),
    h("a", { class: "hero red", href: "#problems/" + w.id }, h("span", { class: "top" }, "This week's problem", h("span", { class: "pill" }, w.sector)), h("span", { class: "big", style: "font-size:24px" }, w.t)),
    h("div", { class: "list" }, PROBLEMS.map(p => row("#problems/" + p.id, p.t, sub(p), a[p.id]?.seen, sectorTile(p.sector))))];
}

async function motivation() {
  const m = await load("content/motivation.json"), n = weekNo() % m.length, done = store.get("actions", []);
  const w = m[n], key = String(weekNo());
  const past = [1, 2, 3, 4, 5, 6].map(k => m[(n - k + m.length) % m.length]);
  return [h("h1", null, "This week's motivation"),
    h("div", { class: "card lead" }, h("h2", { style: "margin-top:0" }, w.title), h("p", null, w.text), h("p", null, h("strong", null, "Do this week: "), w.action),
      h("button", { class: "btn", type: "button", onclick: () => listen(w.title, [w.text, "Do this week. " + w.action]) }, "Listen"),
      h("label", { class: "check" }, h("input", { type: "checkbox", checked: done.includes(key), onchange: e => markDone("actions", key, e.target.checked) }), "I did it")),
    h("p", { class: "soft" }, "Actions completed so far: " + done.length + ". A new one arrives every Monday."),
    h("h2", null, "Earlier weeks"), past.map(x => h("details", { class: "card" }, h("summary", null, h("strong", null, x.title)), h("p", null, x.text), h("p", null, h("strong", null, "Action: "), x.action)))];
}

/* ---------- settings, notifications, backup ---------- */
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function setupPush() {
  // Must run straight from the tap: iPhone only shows the permission question then.
  if (await Notification.requestPermission() !== "granted") throw new Error("Notifications were not allowed. Turn them on in iPhone Settings > Notifications > Venture Daily, then try again.");
  const reg = await navigator.serviceWorker.ready;
  const old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe();
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("raw", kp.publicKey), jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: new Uint8Array(pub) });
  const code = b64(new TextEncoder().encode(JSON.stringify({ v: 1, key: jwk.d, sub: sub.toJSON() })));
  store.set("pushcode", code); return code;
}
function settings() {
  const msg = h("p", { role: "status" }), codeBox = h("div");
  const can = "PushManager" in window && "Notification" in window && "serviceWorker" in navigator;
  const drawCode = () => { const c = store.get("pushcode", ""); codeBox.replaceChildren(...(c ? [
    h("p", null, "Your phone is ready. Now link it to GitHub, once only:"),
    h("ol", null, ["Tap Copy setup code.", "On github.com, open your repository, then Settings > Secrets and variables > Actions > New repository secret.", "Name it PUSH_SETUP, paste the code as the value, and save.", "Open Actions > Weekly notifications > Run workflow to send a test."].map(x => h("li", null, x))),
    h("button", { class: "btn", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(c); msg.textContent = "Copied. Treat it like a password and paste it only into the GitHub secret."; } catch { codeBox.append(h("code", null, c)); msg.textContent = "Press and hold the code to copy it."; } } }, "Copy setup code")] : [])); };
  drawCode();
  const restore = h("textarea", { placeholder: "Paste a backup here", "aria-label": "Backup text" });
  return [back("#daily", "Back"), h("h1", null, "Settings"), h("h2", null, "Notifications"),
    h("p", null, "Mondays around 06:30: motivation. Fridays around 16:30: the week's opportunities. GitHub can run late, sometimes by an hour or more."),
    !standalone() && h("div", { class: "card warn" }, h("strong", null, "Install the app first. "), "In Safari, tap Share, then Add to Home Screen. Open Venture Daily from your Home Screen and come back to this page. iPhone allows notifications only for installed apps (iOS 16.4 or later)."),
    can ? h("button", { class: "btn", type: "button", onclick: async e => {
      if (store.get("pushcode", "") && !confirm("This makes a new setup code. The old one will stop working until you replace the secret on GitHub. Continue?")) return;
      e.target.disabled = true; msg.textContent = "Setting up…";
      try { await setupPush(); msg.textContent = "Notifications are allowed on this phone."; drawCode(); } catch (x) { msg.textContent = x.message; }
      e.target.disabled = false;
    } }, store.get("pushcode", "") ? "Set up again" : "Turn on notifications") : h("p", { class: "soft" }, "Notifications are not available in this window."),
    msg, codeBox,
    h("h2", null, "Back up my work"), h("p", null, "Your notes, answers and ticks are stored only on this phone. Deleting the app deletes them, so copy a backup into Notes or an email now and then."),
    h("button", { class: "btn", type: "button", onclick: async e => {
      const d = {}; for (const k of BACKUP) d[k] = store.get(k, null);
      const s = JSON.stringify(d); try { await navigator.clipboard.writeText(s); e.target.textContent = "Backup copied"; } catch { restore.value = s; }
    } }, "Copy backup"), restore,
    h("button", { class: "btn alt", type: "button", onclick: e => {
      let d; try { d = JSON.parse(restore.value); if (!d || typeof d !== "object" || !BACKUP.some(k => k in d)) throw 0; } catch { alert("That is not a Venture Daily backup."); return; }
      if (!confirm("Replace the notes and answers on this phone with this backup?")) return;
      for (const k of BACKUP) if (d[k] != null) store.set(k, d[k]); e.target.textContent = "Restored";
    } }, "Restore backup")];
}
const BACKUP = ["notes", "answers", "lessons", "roadmap", "saved", "actions", "gameBest"];

/* ---------- routing ---------- */
const PAGES = { daily, principles, people, opportunities, learn, problems, game, motivation, settings };
const scrolls = {}; let current = "", seq = 0;
async function render(keep) {
  const hash = location.hash.slice(1) || "daily", [tab, id] = hash.split("/"), my = ++seq;
  if (current) scrolls[current] = scrollY;
  document.querySelectorAll("#tabs a, #dock a").forEach(a => { const on = a.dataset.t === tab; on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); if (on && a.dataset.t && a.closest("#tabs")) a.parentNode.scrollTo({ left: a.offsetLeft - a.parentNode.offsetLeft - 60 }); });
  let kids;
  try { kids = await (PAGES[tab] || daily)(id); }
  catch (e) { kids = [h("h1", null, "Could not load this page"), h("p", null, "Check your signal and try again."), h("button", { class: "btn", type: "button", onclick: () => render() }, "Try again")]; console.error(e); }
  if (my !== seq) return;
  const y = scrollY;
  view.replaceChildren(...(kids || [h("h1", null, "Not found"), h("a", { href: "#daily" }, "Go to daily updates")]).flat(9).filter(Boolean));
  current = hash; scrollTo(0, keep === true ? y : id ? 0 : scrolls[hash] || 0);
}
$("#tabs").append(...TABS.map(([t, n]) => h("a", { href: "#" + t, "data-t": t }, n)));
$("#dock").append(...[["daily", "home"], ["opportunities", "brief"], ["learn", "play"], ["game", "pad"], ["principles", "book"]].map(([t, i]) => h("a", { href: "#" + t, "data-t": t, "aria-label": TABS.find(x => x[0] === t)[1] }, ic(i))));
$("#settings").append(ic("bell"));
const greet = () => { const x = new Date().getHours(); $("#greet").textContent = x < 12 ? "Good morning" : x < 18 ? "Good afternoon" : "Good evening"; };
greet();
$("#settings").onclick = () => { location.hash = "settings"; };
addEventListener("hashchange", () => render());
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  greet();
  // Coming back after a while: refresh lists, but never redraw a page someone may be typing in.
  if (Date.now() - hiddenAt > 18e5 && !location.hash.includes("/") && location.hash !== "#settings") { for (const k in cacheData) delete cacheData[k]; render(true); }
});
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(console.error);
  navigator.serviceWorker.addEventListener("message", e => { if (PAGES[e.data?.tab]) location.hash = e.data.tab; });
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
render();

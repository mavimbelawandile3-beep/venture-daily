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
const look = i => GROUP_LOOK[i % GROUP_LOOK.length];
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
const fortnight = () => Math.floor((weekNo() - WEEK_ZERO) / 2) + 1;    // the same count as in scripts/update.py
const weekLesson = () => { const l = lessons.filter(x => x.year); return l[(((weekNo() - WEEK_ZERO) % l.length) + l.length) % l.length]; };
const weekCase = () => 100000 + weekNo() - WEEK_ZERO;                   // weekly cases have their own numbers
const solvedCount = () => Object.values(store.get("answers", {})).filter(a => a.seen).length + Object.values(store.get("cases", {})).filter(a => a.marked).length;
const TABS = [["daily", "Daily updates"], ["principles", "Principles"], ["people", "Successes & failures"], ["opportunities", "Opportunities"],
  ["learn", "Videos & notes"], ["finances", "My finances"], ["invest", "Investments"], ["problems", "Business problems"], ["game", "Money games"], ["motivation", "Motivation"]];
const lessons = PRINCIPLES.flatMap(g => g.lessons.map(l => ({ ...l, group: g.name, year: g.year })));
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
  const known = store.get("lessons", []).length, w = makeCase(weekCase()), wl = weekLesson(), saved = store.get("backupAt", 0), work = known + solvedCount();
  return [h("h1", null, new Date().toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" })),
    h("p", { class: "soft" }, "News updated " + ago(n.updated) + ". Tap a story to read it at the source."), staleNote(n.updated),
    h("a", { class: "hero", href: "#principles" }, h("span", { class: "top" }, "My progress", h("span", { class: "pill" }, solvedCount() + " problems solved")),
      h("span", { class: "big" }, known + " of " + lessons.length), "lessons learned", meter(known, lessons.length)),
    h("div", { class: "pair" },
      h("a", { class: "card", href: "#opportunities" }, h("span", { class: "soft" }, "New this week"), h("span", { class: "big" }, fresh == null ? "–" : String(fresh)), h("span", { class: "soft" }, "opportunities")),
      h("a", { class: "hero red", href: "#problems/" + w.id }, "This week's problem", h("b", null, w.t))),
    h("div", { class: "list" }, row("#principles/" + wl.id, "This week's principle: " + wl.t, wl.s, store.get("lessons", []).includes(wl.id), tile("flag", "orange")), row("#principles/" + l.id, "Today's lesson: " + l.t, l.s, false, tile("bulb", "red"))),
    work >= 5 && Date.now() - saved > 45 * DAY && h("a", { class: "card warn", href: "#settings", style: "display:block;color:inherit;text-decoration:none" }, h("strong", null, "Back up your work. "), "Your notes and answers live only on this phone. Tap to copy a backup."),
    body];
}

function openLesson(id, base) {
  const i = lessons.findIndex(x => x.id === id); if (i < 0) return null;
  const l = lessons[i], nx = lessons[i + 1], done = store.get("lessons", []).includes(id);
  const say = k => { const x = lessons[k]; if (x) listen(x.t, x.b, () => { if (store.get("autonext", true)) say(k + 1); }); };
  return [back("#" + base, { learn: "Videos & notes", invest: "Investments" }[base] || "Principles"), h("h1", null, l.t), h("p", { class: "soft" }, l.group),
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
  return PRINCIPLES.map((g, i) => [h("h2", null, g.name), h("div", { class: "list" }, g.lessons.map(l => row("#" + base + "/" + l.id, l.t, l.s, done.includes(l.id), tile(...look(i)))))]);
}
function principles(id) {
  if (id) return openLesson(id, "principles");
  const known = store.get("lessons", []), d = store.get("roadmap", []), total = ROADMAP.reduce((a, s) => a + s.items.length, 0);
  return [h("h1", null, "Business principles"), h("p", null, "Work from the top. Together these lessons cover the fundamentals of starting and running a company."),
    h("div", { class: "hero red" }, h("span", { class: "top" }, "Lessons learned", h("span", { class: "pill" }, d.length + " of " + total + " roadmap steps")), h("span", { class: "big" }, known.length + " of " + lessons.length), meter(known.length, lessons.length)),
    h("h2", null, "This week"), h("div", { class: "list" }, row("#principles/" + weekLesson().id, weekLesson().t, weekLesson().s, known.includes(weekLesson().id), tile("flag", "orange"))), h("p", { class: "soft" }, "There is one principle for every week of the year. After 52 weeks the plan starts again, so you can test what you now do by habit."),
    h("div", { class: "list" }, PRINCIPLES.map((g, i) => { const n = g.lessons.filter(l => known.includes(l.id)).length;
      return h("div", { class: "row has-tile" }, tile(...look(i)), h("span", null, h("span", { class: "split" }, h("span", null, g.name), h("b", null, n + " of " + g.lessons.length)), meter(n, g.lessons.length))); })),
    h("details", { class: "card lead" }, h("summary", null, h("strong", null, "My company roadmap: " + d.length + " of " + total + " done")),
      ROADMAP.map((s, a) => [h("h3", null, s.t), s.items.map((x, b) => h("label", { class: "check" },
        h("input", { type: "checkbox", checked: d.includes(a + "." + b), onchange: e => markDone("roadmap", a + "." + b, e.target.checked) }), x))])),
    lessonList("principles")];
}

let peopleFilter = "All";
const THEMES = [["funding", /loan|invest(or|ment)|raised|capital|debt|borrow/i], ["cash-flow", /cash|bankrupt|insolv|liquidat|creditors/i], ["risk", /risk|crisis|crash|recession|fire\b|lawsuit/i], ["ethics", /fraud|scandal|convict|corrupt|misled|false/i], ["advantage", /patent|brand|unique|first to|dominant/i], ["marketing", /advertis|marketing|customers|campaign/i], ["leading", /chief executive|leadership|managers?|board/i], ["process", /factory|production|assembly|efficien|supply/i], ["five-forces", /competit|rival/i], ["pricing", /price|discount|cheap/i], ["hiring", /employ|staff|workers|hired/i], ["negotiation", /acqui|merger|deal|contract/i]];
const storyDate = iso => dateStr(iso + "T10:00:00Z");
async function people(id) {
  if (id && id.startsWith("w-")) return story(id);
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
  let b = []; try { b = (await load("data/stories/index.json")).batches; load("data/stories/" + b[0].n + ".json").catch(() => {}); } catch { /* the first collection still works */ }
  const ok = won => peopleFilter === "All" || (peopleFilter === "Succeeded") === won;
  const list = x => { const i = x.items.map((s, k) => [s, k]).filter(([s]) => ok(s.k === "won")); return i.length ? h("div", { class: "list" }, i.map(([s, k]) => row("#people/w-" + x.n + "-" + k, s.t, (s.k === "won" ? "Succeeded: " : "Failed: ") + s.s, store.get("read", []).includes(x.n + "-" + k), tile(s.k === "won" ? "up" : "down", s.k === "won" ? "" : "red")))) : h("p", { class: "soft" }, "None in this set."); };
  const total = PEOPLE.length + b.reduce((a, x) => a + x.items.length, 0);
  return [h("h1", null, "Successes and failures"), h("p", null, "True stories. New ones arrive every two weeks, and the earlier ones stay here. " + total + " stories so far."),
    chips(["All", "Succeeded", "Failed"], peopleFilter, x => { peopleFilter = x; render(true); }),
    b[0] && [h("h2", null, "Newest stories"), h("p", { class: "soft" }, "Added " + storyDate(b[0].date) + ". The next set is due two weeks later."), list(b[0])],
    b.length > 1 && [h("h2", null, "Previous weeks"), b.slice(1).map(x => { const d = h("details", { class: "fold" }, h("summary", null, "Added " + storyDate(x.date) + ", " + x.items.length + " stories")); d.addEventListener("toggle", () => { if (d.open && d.children.length === 1) d.append(list(x)); }); return d; })],
    h("h2", null, "Core collection"), h("p", { class: "soft" }, "Written for this app, with the principles each person applied or ignored."), h("div", { class: "list" }, PEOPLE.filter(p => ok(p.won)).map(p => row("#people/" + p.id, p.name, (p.won ? "Succeeded: " : "Failed: ") + p.company + ". " + p.short, false, tile(p.won ? "up" : "down", p.won ? "" : "red"))))];
}
async function story(id) {
  const [, n, k] = id.split("-"); if (!/^\d+$/.test(n)) return null;
  const x = (await load("data/stories/" + n + ".json")).items[k]; if (!x) return null;
  const won = x.k === "won", lines = x.secs.flatMap(([t, b]) => [...(t ? ["## " + t] : []), ...b]), all = lines.join(" "), th = THEMES.filter(([i, rx]) => lessons.some(l => l.id === i) && (all.match(new RegExp(rx, "gi")) || []).length > 1).slice(0, 5);
  markDone("read", n + "-" + k, true);
  const ask = won ? ["What did they know or own that gave them a start?", "What was the first customer or first small win?", "Which decision mattered most, and what was the risk?", "What could you copy in the next 90 days?"] : ["When was the first warning sign, and who could have seen it?", "Was the cause cash, competition, leadership, honesty or timing?", "Which single decision would you change?", "What rule will you set in your own business because of this?"];
  return [back("#people", "Successes & failures"), h("h1", null, x.t), h("p", { class: "soft" }, (won ? "Succeeded: " : "Failed: ") + x.s), h("button", { class: "btn", type: "button", onclick: () => listen(x.t, lines) }, "Listen"), prose(lines),
    h("h2", null, "Analyse it yourself"), h("ol", null, ask.map(q => h("li", null, q))), th.length > 0 && h("p", null, "Principles this story touches: ", th.map(([i], j) => [j ? ", " : "", h("a", { href: "#principles/" + i }, lessons.find(l => l.id === i).t)])), notes("story." + n + "." + k),
    h("p", { class: "soft" }, "Shortened from the Wikipedia article “", out(x.url, null, x.t), "”, used under the ", out("https://creativecommons.org/licenses/by-sa/4.0/", null, "CC BY-SA 4.0"), " licence. Chosen automatically, so check important facts at the source.")];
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

const vidRow = v => v.k === "tt" ? h("a", { class: "row has-tile", href: "#learn/t-" + v.id }, tile("play", "red"), h("span", null, h("b", null, v.title), h("span", { class: "soft" }, v.by + ", TikTok")))
  : h("a", { class: "row vid", href: "#learn/v-" + v.id }, h("img", { src: "https://i.ytimg.com/vi/" + v.id + "/mqdefault.jpg", alt: "", loading: "lazy" }),
  h("span", null, h("b", null, v.title), h("span", { class: "soft" }, v.by + (v.len ? ", " + v.len : v.date ? ", " + ago(v.date) : ""))));
/* Pages that TikTok and Instagram offer for showing inside other apps. */
const CREATORS = [["tt", "ahormozi", "Alex Hormozi", "Offers, sales and growing a small business"], ["tt", "harvardbusinessreview", "Harvard Business Review", "Leadership and management"], ["tt", "forbes", "Forbes", "Founders and companies"], ["tt", "entrepreneur", "Entrepreneur", "Start-up stories and tips"], ["tt", "inc", "Inc.", "How founders solved problems"], ["tt", "garyvee", "Gary Vaynerchuk", "Marketing and patience"],
  ["ig", "harvard_business_review", "Harvard Business Review", "Leadership and management"], ["ig", "hormozi", "Alex Hormozi", "Offers and sales"], ["ig", "ycombinator", "Y Combinator", "Advice for start-ups"]];
const embedOf = u => { let m; if ((m = u.match(/tiktok\.com\/.*video\/(\d{15,21})/))) return ["tall", "https://www.tiktok.com/player/v1/" + m[1]]; if ((m = u.match(/instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([\w-]+)/))) return ["tall", "https://www.instagram.com/p/" + m[1] + "/embed/"]; if ((m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/))([\w-]{11})/))) return ["", "https://www.youtube-nocookie.com/embed/" + m[1] + "?playsinline=1"]; return null; };
const frame = (src, title, kind) => h("div", { class: "frame " + (kind || "") }, h("iframe", { src, title, allow: "fullscreen; encrypted-media; picture-in-picture; autoplay; clipboard-write", referrerpolicy: "strict-origin-when-cross-origin", allowfullscreen: "" }));
let learnFilter = "New videos";
async function learn(id) {
  let sets = [];
  try { sets = (await load("data/videos.json")).batches || []; } catch { /* curated list still works */ }
  if (id && /^[vt]-/.test(id)) {
    const v = [...VIDEOS.flatMap(g => g.items), ...sets.flatMap(b => b.items)].find(x => x.id === id.slice(2)); if (!v) return null;
    const tt = v.k === "tt", url = tt ? "https://www.tiktok.com/@" + v.user + "/video/" + v.id : "https://www.youtube.com/watch?v=" + v.id;
    return [back("#learn", "Videos & notes"), frame(tt ? "https://www.tiktok.com/player/v1/" + v.id : "https://www.youtube-nocookie.com/embed/" + v.id + "?playsinline=1", v.title, tt && "tall"),
      h("h1", null, v.title), h("p", { class: "soft" }, v.by), out(url, null, tt ? "Open in TikTok" : "Open in YouTube"), h("p"), notes("video." + v.id)];
  }
  if (id && id.startsWith("c-")) { const c = CREATORS[id.slice(2)]; if (!c) return null; const tt = c[0] === "tt";
    return [back("#learn", "Videos & notes"), h("h1", null, c[2]), h("p", { class: "soft" }, c[3] + ". Latest videos from " + (tt ? "TikTok" : "Instagram") + "."), frame(tt ? "https://www.tiktok.com/embed/@" + c[1] : "https://www.instagram.com/" + c[1] + "/embed/", c[2], "tall"), h("p", null, out(tt ? "https://www.tiktok.com/@" + c[1] : "https://www.instagram.com/" + c[1] + "/", null, "Open the profile in " + (tt ? "TikTok" : "Instagram")))]; }
  if (id && id.startsWith("s-")) { const v = store.get("saved", [])[id.slice(2)], e = v && embedOf(v.e || v.u); if (!e) return null;
    return [back("#learn", "Videos & notes"), h("h1", null, v.t), frame(e[1], v.t, e[0]), h("p", null, out(v.u, null, "Open the original"))]; }
  if (id) return openLesson(id, "learn");
  const body = h("div");
  const draw = () => {
    let c; const now = sets[0], old = sets.slice(1);
    if (learnFilter === "New videos") c = now ? [h("p", { class: "soft" }, "Added " + storyDate(now.date) + ". A new set arrives every two weeks, and this one then moves to the Videos tab."), h("h2", null, "Longer lessons"), h("div", { class: "list" }, now.items.filter(v => v.k !== "tt").map(vidRow)), now.items.some(v => v.k === "tt") && [h("h2", null, "Short videos"), h("div", { class: "list" }, now.items.filter(v => v.k === "tt").map(vidRow))]] : [h("p", null, "No new videos loaded yet.")];
    else if (learnFilter === "Videos") c = [old.length > 0 && [h("h2", null, "Earlier new videos"), old.map((b, i) => { const d = h("details", { class: "fold" }, h("summary", null, "Added " + storyDate(b.date) + ", " + b.items.length + " videos")); const fill = () => { if (d.open && d.children.length === 1) d.append(h("div", { class: "list" }, b.items.map(vidRow))); }; d.addEventListener("toggle", fill); if (!i) { d.open = true; fill(); } return d; })],
      VIDEOS.map(g => [h("h2", null, g.name), h("div", { class: "list" }, g.items.map(vidRow))])];
    else if (learnFilter === "Notes to listen to") c = [h("p", null, "Open a note and tap Listen. Your phone reads it aloud, then moves on to the next one. Keep the screen on, because iPhones stop this kind of speech when locked."),
      h("label", { class: "check" }, h("input", { type: "checkbox", checked: store.get("autonext", true), onchange: e => store.set("autonext", e.target.checked) }), "Continue to the next note"), lessonList("learn")];
    else c = social(draw, sets);
    body.replaceChildren(chips(["New videos", "Videos", "TikTok & Instagram", "Notes to listen to"], learnFilter, x => { learnFilter = x; draw(); }), ...c.flat(9).filter(Boolean));
  };
  draw();
  return [h("h1", null, "Educational videos and notes"), body];
}
function social(draw, sets) {
  const saved = store.get("saved", []), t = h("input", { placeholder: "e.g. Pricing advice", "aria-label": "Title" }), u = h("input", { type: "url", placeholder: "https://…", "aria-label": "Link" }), er = h("p", { class: "err", role: "alert" }), short = sets.flatMap(b => b.items).filter(v => v.k === "tt").slice(0, 12);
  const people = k => h("div", { class: "list" }, CREATORS.map((c, i) => c[0] === k && row("#learn/c-" + i, c[2], c[3], false, tile("user", k === "tt" ? "" : "pink"))));
  const save = async btn => {
    let link = u.value.trim(); if (!safe(link)) { er.textContent = "Paste a full link that starts with https://"; return; }
    let name = t.value.trim(), e = null; btn.disabled = true;
    if (/tiktok\.com/.test(link) && navigator.onLine) try { const r = await (await fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(link), { signal: AbortSignal.timeout?.(8000) })).json(); const v = (r.html || "").match(/player\/v1\/(\d+)|data-video-id="(\d+)"/); if (v) e = "https://www.tiktok.com/@" + (r.author_unique_id || "video") + "/video/" + (v[1] || v[2]); name ||= (r.title || "").slice(0, 80); } catch { /* the plain link is still saved */ }
    saved.unshift({ t: name || "Saved video", u: link, ...(e && { e }) }); store.set("saved", saved); draw();
  };
  return [h("p", null, "These play inside the app, so you do not need an account."),
    short.length > 0 && [h("h2", null, "Business videos on TikTok"), h("div", { class: "list" }, short.map(vidRow))], h("h2", null, "TikTok creators"), people("tt"), h("h2", null, "Instagram pages"), people("ig"),
    h("h2", null, "My saved videos"), h("p", { class: "soft" }, "Found a good one? In TikTok or Instagram tap Share, then Copy link, and paste it here."),
    saved.length > 0 && h("div", { class: "list" }, saved.map((s, i) => h("div", { class: "row split", style: "align-items:center" }, embedOf(s.e || s.u) ? h("a", { href: "#learn/s-" + i }, s.t) : out(s.u, null, s.t), h("button", { class: "btn alt", type: "button", style: "margin:0", onclick: () => { if (confirm("Remove “" + s.t + "”?")) { saved.splice(i, 1); store.set("saved", saved); draw(); } } }, "Remove")))),
    h("label", null, "Link", u), h("label", null, "Title (optional for TikTok)", t), er, h("button", { class: "btn", type: "button", onclick: e => save(e.target) }, "Save video")];
}

/* First marking of a written answer: looks for the figures and key words of each point. The reader can correct it. */
const tidy = s => String(s).toLowerCase().replace(/[−–]/g, "-").replace(/(\d)[ ,\u00a0](?=\d{3})/g, "$1").replace(/(\d+(?:\.\d+)?)\s*(?:million|m\b)/g, (_, x) => String(Math.round(x * 1e6))).replace(/(\d+(?:\.\d+)?)\s*k\b/g, (_, x) => String(Math.round(x * 1e3)));
const PLAIN = /^(about|after|before|their|there|which|would|could|should|instead|rather|other|than|that|with|from|only|calculated|considered|suggested|planned|named|noticed|offered|gave|found|proposed|recognised|identified|showed|least|both|more|into|over)$/;
function covers(text, point) {
  const T = tidy(text), P = tidy(point), nums = P.match(/\d+(?:\.\d+)?/g) || [];
  if (nums.length) return nums.filter(n => new RegExp("(^|[^\\d.])" + n.replace(".", "\\.") + "(?![\\d]|\\.\\d)").test(T)).length >= Math.ceil(nums.length / 2);
  const w = [...new Set((P.match(/[a-z]{4,}/g) || []).filter(x => !PLAIN.test(x)).map(x => x.slice(0, 5)))];
  return w.length > 0 && w.filter(x => T.includes(x)).length >= Math.max(2, Math.ceil(w.length * .4));
}
function caseView(no) {
  const c = makeCase(no), all = store.get("cases", {}), a = all[no] ||= { n: [], p: null, text: "", at: 0 }, N = c.qs.length + 1 + c.rubric.length;
  const st = h("span", { class: "soft", role: "status" }), save = () => { st.textContent = store.set("cases", all) ? "Saved" : "Could not save"; }, week = no >= 100000;
  const head = [back("#problems", "Business problems"), h("h1", null, c.t), h("p", { class: "soft" }, (week ? "Weekly case" : "Case " + no) + ", " + c.sector), h("div", { class: "card" }, c.brief.map(x => h("p", null, x)))];
  const later = () => { const x = nextCase(); location.hash = "problems/case-" + x; };
  if (a.marked) {
    const ok = c.qs.map((q, i) => isRight(q, a.n[i] ?? "")), pick = a.p === c.pick.right, sum = h("span", { class: "big" }), bar = h("div");
    const tally = () => { a.score = ok.filter(Boolean).length + (pick ? 1 : 0) + a.ticks.length; a.of = N; sum.textContent = a.score + " of " + N; bar.replaceChildren(meter(a.score, N)); }; tally();
    return [head, h("div", { class: "hero" }, "Your mark", sum, a.score / N >= .8 ? "Strong work" : a.score / N >= .5 ? "Good base. Study the points you missed" : "Read the worked answer, then try a similar case", bar),
      h("h2", null, "Calculations"), h("div", { class: "list" }, c.qs.map((q, i) => h("div", { class: "row" }, h("b", null, (ok[i] ? "✓ " : "✗ ") + q.q), h("span", { class: "soft" }, "You: " + (a.n[i] || "no answer") + ". Answer: " + showNum(q)), !ok[i] && h("span", { class: "soft" }, q.how)))),
      h("h2", null, "Decision"), h("div", { class: "card" }, h("p", null, h("strong", null, (pick ? "✓ " : "✗ ") + c.pick.opts[c.pick.right])), a.p != null && !pick && h("p", null, "You chose: " + c.pick.opts[a.p] + "."), h("p", null, c.pick.why)),
      h("h2", null, "Your recommendation"), h("p", { class: "soft" }, "The app looked for key words, so it can miss a point or give one too easily. Correct the ticks to be fair to yourself."),
      a.text && h("div", { class: "card", style: "white-space:pre-wrap" }, a.text), c.rubric.map(([t], k) => h("label", { class: "check" }, h("input", { type: "checkbox", checked: a.ticks.includes(k), onchange: e => { a.ticks = a.ticks.filter(x => x !== k); if (e.target.checked) a.ticks.push(k); tally(); save(); } }), t)),
      h("p", null, "Revise: ", c.links.map((x, k) => [k ? ", " : "", h("a", { href: "#principles/" + x }, lessons.find(y => y.id === x).t)])), h("button", { class: "btn", type: "button", onclick: later }, "Next case"), h("button", { class: "btn alt", type: "button", onclick: () => { all[no] = { n: [], p: null, text: "", at: 0 }; save(); render(); } }, "Try this one again")];
  }
  return [head, h("h2", null, "1. Calculate"), c.qs.map((q, i) => h("label", null, q.q + (q.unit === "R" ? " (R)" : q.unit ? " (" + q.unit + ")" : ""), h("input", { inputmode: "text", autocomplete: "off", value: a.n[i] || "", oninput: e => { a.n[i] = e.target.value; a.at = Date.now(); save(); } }))),
    h("h2", null, "2. Decide"), h("p", null, c.pick.q), c.pick.opts.map((o, i) => h("label", { class: "check" }, h("input", { type: "radio", name: "pick", checked: a.p === i, onchange: () => { a.p = i; a.at = Date.now(); save(); } }), o)),
    h("h2", null, "3. Recommend"), h("label", null, "Explain what you would do, the risks and your next step. ", st, h("textarea", { style: "min-height:190px", value: a.text, oninput: e => { a.text = e.target.value; a.at = Date.now(); save(); } })),
    h("button", { class: "btn wide", type: "button", onclick: () => { const miss = c.qs.filter((_, i) => !a.n[i]).length + (a.p == null ? 1 : 0) + (a.text.trim().length < 40 ? 1 : 0); if (miss && !confirm(miss + (miss === 1 ? " part is" : " parts are") + " still empty or very short. Mark it anyway?")) return;
      a.ticks = c.rubric.map((x, k) => new RegExp(x[1], "i").test(a.text) ? k : -1).filter(k => k >= 0); a.marked = Date.now(); save(); render(); scrollTo(0, 0); } }, "Mark my solution")];
}
const nextCase = () => { const all = store.get("cases", {}); let n = 1; while (all[n]?.marked) n++; return n; };
function problems(id) {
  if (id && /^case-\d{1,9}$/.test(id) && +id.slice(5) > 0) return caseView(+id.slice(5));
  if (id) {
    const i = PROBLEMS.findIndex(x => x.id === id); if (i < 0) return null;
    const p = PROBLEMS[i], ans = store.get("answers", {}), a = ans[id] || { text: "", marks: [] };
    const st = h("span", { class: "soft", role: "status" }), save = () => { ans[id] = a; st.textContent = store.set("answers", ans) ? "Saved" : "Could not save"; };
    const model = h("div"), btn = h("button", { class: "btn", type: "button", onclick: () => {
      if (a.text.trim().length < 80 && !confirm("You have written very little. You learn more by trying first. Mark it anyway?")) return;
      if (!a.seen) a.marks = p.rubric.map((r, k) => covers(a.text, r) ? k : -1).filter(k => k >= 0);
      a.seen = true; save(); show();
    } }, "Mark my solution");
    const score = h("p", { role: "status" });
    const tally = () => { score.textContent = "Your mark: " + a.marks.length + " of " + p.rubric.length; };
    const show = () => { btn.hidden = true; model.replaceChildren(h("h2", null, "Your mark"), h("p", { class: "soft" }, "The app looked for key figures and words, so it can be wrong. Compare with the worked answer below and correct the ticks."),
      ...p.rubric.map((r, k) => h("label", { class: "check" }, h("input", { type: "checkbox", checked: a.marks.includes(k), onchange: e => { a.marks = a.marks.filter(x => x !== k); if (e.target.checked) a.marks.push(k); save(); tally(); } }), r)), score, h("h2", null, "Worked answer"), ...prose(p.answer),
      h("p", null, "Revise: ", p.links.map((x, k) => [k ? ", " : "", h("a", { href: "#principles/" + x }, lessons.find(y => y.id === x).t)]).flat())); tally(); };
    if (a.seen) show();
    return [back("#problems", "Business problems"), h("h1", null, p.t), h("p", { class: "soft" }, p.sector), prose(p.brief), h("h2", null, "Your task"), h("ol", null, p.tasks.map(x => h("li", null, x))),
      h("details", { class: "card" }, h("summary", null, "Give me a hint"), h("p", null, p.hint)),
      h("label", null, "Your analysis ", st, h("textarea", { style: "min-height:240px", value: a.text, oninput: e => { a.text = e.target.value; save(); } })), btn, model];
  }
  const a = store.get("answers", {}), cs = store.get("cases", {}), w = makeCase(weekCase()), nx = nextCase(), n = makeCase(nx), mine = Object.keys(cs).filter(k => cs[k].marked || cs[k].at).sort((x, y) => (cs[y].marked || cs[y].at) - (cs[x].marked || cs[x].at)), marked = mine.filter(k => cs[k].marked && cs[k].of), avg = marked.length ? Math.round(100 * marked.reduce((s, k) => s + cs[k].score / cs[k].of, 0) / marked.length) : null;
  const sub = p => p.sector + (a[p.id]?.seen ? ", marked " + a[p.id].marks.length + " of " + p.rubric.length : a[p.id]?.text ? ", started" : "");
  const caseRow = k => { const c = makeCase(+k); return row("#problems/case-" + k, c.t, (k >= 100000 ? "Weekly case" : "Case " + k) + (cs[k].marked ? ", marked " + cs[k].score + " of " + cs[k].of : ", started"), !!cs[k].marked, sectorTile(c.sector)); };
  return [h("h1", null, "Business problems"), h("p", null, "Calculate, decide and explain. The app marks your solution and shows the working. There is always a next case."),
    h("a", { class: "hero red", href: "#problems/case-" + weekCase() }, h("span", { class: "top" }, "This week's problem", h("span", { class: "pill" }, w.sector)), h("span", { class: "big", style: "font-size:24px" }, w.t)),
    h("a", { class: "hero", href: "#problems/case-" + nx }, h("span", { class: "top" }, "Practise, case " + nx, h("span", { class: "pill" }, marked.length + " marked" + (avg == null ? "" : ", average " + avg + "%"))), h("span", { class: "big", style: "font-size:24px" }, n.t)),
    mine.length > 0 && [h("h2", null, "My cases"), h("div", { class: "list" }, mine.slice(0, 8).map(caseRow)), mine.length > 8 && h("details", { class: "fold" }, h("summary", null, "Older cases (" + (mine.length - 8) + ")"), h("div", { class: "list" }, mine.slice(8).map(caseRow)))],
    h("h2", null, "Longer case studies"), h("div", { class: "list" }, PROBLEMS.map(p => row("#problems/" + p.id, p.t, sub(p), a[p.id]?.seen, sectorTile(p.sector))))];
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
    h("h2", null, "Back up my work"), h("p", null, "Your notes, answers, games and finance figures are stored only on this phone. Deleting the app deletes them, so copy a backup into Notes or an email now and then."),
    h("button", { class: "btn", type: "button", onclick: async e => {
      const d = {}; for (const k of BACKUP) d[k] = store.get(k, null); store.set("backupAt", Date.now());
      const s = JSON.stringify(d); try { await navigator.clipboard.writeText(s); e.target.textContent = "Backup copied"; } catch { restore.value = s; }
    } }, "Copy backup"), restore,
    h("button", { class: "btn alt", type: "button", onclick: e => {
      let d; try { d = JSON.parse(restore.value); if (!d || typeof d !== "object" || !BACKUP.some(k => k in d)) throw 0; } catch { alert("That is not a Venture Daily backup."); return; }
      if (!confirm("Replace the notes and answers on this phone with this backup?")) return;
      for (const k of BACKUP) if (d[k] != null) store.set(k, d[k]); e.target.textContent = "Restored";
    } }, "Restore backup")];
}
const BACKUP = ["notes", "answers", "lessons", "roadmap", "saved", "actions", "gameBest", "cases", "read", "drills", "game", "shop", "debtgame", "debtbest", "money", "calc"];

/* ---------- routing ---------- */
const PAGES = { daily, principles, people, opportunities, learn, finances, invest, problems, game, motivation, settings };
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
  const opened = Date.now(), had = !!navigator.serviceWorker.controller; let ready = false;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => document.addEventListener("visibilitychange", () => { if (!document.hidden) r.update().catch(() => {}); })).catch(console.error);
  navigator.serviceWorker.addEventListener("message", e => { if (PAGES[e.data?.tab]) location.hash = e.data.tab; });
  /* A new version installs itself. Switch to it just after opening, or else when the app is next put away. */
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!had || ready) return; ready = true; if (document.hidden || (Date.now() - opened < 2e4 && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName))) location.reload(); });
  document.addEventListener("visibilitychange", () => { if (ready && document.hidden) location.reload(); });
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
render();

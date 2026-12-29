/* My finances and Investments. Every figure stays in this phone's storage. Nothing here is sent anywhere. */
const DEAR = 12;                                                   // yearly % from which a debt counts as expensive
const MODES = { debt: ["Debt first", 1], balanced: ["Balanced", .8], business: ["Business sooner", .6] };
const moneyNew = () => ({ inc: 0, ess: 0, other: 0, reserve: 0, fund: 0, goal: 50000, debts: [], mode: "balanced", hist: [] });

/* Simulates the plan month by month. mode "min" pays only the minimums, for comparison. */
function moneyPlan(m, mode) {
  const debts = m.debts.map((d, i) => ({ ...d, i })).filter(d => d.b > 0), free0 = m.inc - m.ess - m.other, month1 = m.ess + debts.reduce((a, d) => a + d.min, 0), share = MODES[mode]?.[1];
  let reserve = m.reserve, fund = m.fund, invest = 0, interest = 0, first = null, dearFree = debts.some(d => d.rate >= DEAR) ? null : 0, clear = debts.length ? null : 0, starter = reserve >= month1 ? 0 : null, full = reserve >= 3 * m.ess ? 0 : null, fundAt = fund >= m.goal ? 0 : null;
  const order = [];
  for (let t = 1; t <= 600; t++) {
    for (const d of debts) if (d.b > 0) { const x = d.b * d.rate / 1200; d.b += x; interest += x; }
    let pool = free0; const now = { mins: 0, reserve: 0, fund: 0, invest: 0, debts: {} };
    for (const d of debts) if (d.b > 0) { const p = Math.min(d.min, d.b); d.b -= p; pool -= p; now.mins += p; }
    if (pool < 0) { if (t === 1) return { short: -pool, mins: now.mins }; pool = 0; }
    if (mode !== "min") {
      const pay = (amt, list) => { for (const d of list) { const p = Math.min(amt, d.b); if (p > 0) { d.b -= p; amt -= p; now.debts[d.i] = (now.debts[d.i] || 0) + p; } } return amt; };
      const dear = debts.filter(d => d.b > .5 && d.rate >= DEAR).sort((a, b) => b.rate - a.rate), cheap = debts.filter(d => d.b > .5 && d.rate < DEAR).sort((a, b) => b.rate - a.rate);
      const toFund = x => { const p = Math.min(x, Math.max(0, m.goal - fund)); fund += p; now.fund += p; return x - p; };
      if (reserve < month1) { const p = Math.min(pool, month1 - reserve); reserve += p; now.reserve += p; pool -= p; }
      if (pool > 0 && dear.length) { let left = toFund(pool * (1 - share)); left = pay(pool * share + left, dear); pool = left; }
      if (pool > 0 && !dear.some(d => d.b > .5)) {
        const third = 3 * m.ess;
        if (reserve < third) { const p = Math.min(pool * .5, third - reserve); reserve += p; now.reserve += p; pool -= p; }
        let rest = pool; const c = cheap.length ? pay(rest * .2, cheap) : 0; rest = cheap.length ? rest * .8 + c : rest;
        const back = toFund(rest / 2); now.invest += rest / 2 + back; invest += rest / 2 + back;
      } else if (pool > 0) { now.reserve += pool; reserve += pool; }
    }
    if (t === 1) first = now;
    for (const d of debts) if (d.b <= .5 && !order.some(o => o.n === d.n && o.i === d.i)) { d.b = 0; order.push({ n: d.n, i: d.i, t }); }
    if (dearFree == null && !debts.some(d => d.b > .5 && d.rate >= DEAR)) dearFree = t;
    if (starter == null && reserve >= month1 - 1) starter = t;
    if (full == null && reserve >= 3 * m.ess - 1) full = t;
    if (fundAt == null && fund >= m.goal - 1) fundAt = t;
    if (clear == null && !debts.some(d => d.b > .5)) clear = t;
    if (clear != null && (mode === "min" || (full != null && fundAt != null))) break;
  }
  return { first, interest, clear, dearFree, starter, full, fundAt, order, mins: first.mins };
}
const inMonths = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d.toLocaleDateString("en-ZA", { month: "long", year: "numeric" }); };

/* ---------- bank statement (CSV) ---------- */
function readCsv(text) {
  text = text.replace(/^\uFEFF/, ""); const head = text.slice(0, 3000), sep = [";", "\t", ","].map(c => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0], rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(f.trim()); f = ""; } else if (c === "\n") { row.push(f.trim()); rows.push(row); row = []; f = ""; } else if (c !== "\r") f += c; }
  if (f || row.length) { row.push(f.trim()); rows.push(row); }
  return rows;
}
function csvMoney(s) { s = String(s || "").replace(/\s|R/gi, ""); if (!s) return 0; const neg = /^\(.*\)$|^-|-$|dr$/i.test(s); s = s.replace(/[^\d.,]/g, ""); if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); const n = Number(s.replace(/,/g, "")); return Number.isFinite(n) ? (neg ? -n : n) : NaN; }
function csvDate(s) {
  s = String(s || "").trim(); let m;
  if ((m = s.match(/^(\d{4})[-/. ]?(\d{2})[-/. ]?(\d{2})/))) return m[1] + "-" + m[2] + "-" + m[3];
  if ((m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})/))) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
  if ((m = s.match(/^(\d{1,2})[-/ ]([A-Za-z]{3})[a-z]*[-/ ](\d{2,4})/))) { const k = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase()); if (k >= 0) return (m[3].length === 2 ? "20" : "") + m[3] + "-" + String(k / 3 + 1).padStart(2, "0") + "-" + m[1].padStart(2, "0"); }
  return null;
}
function readStatement(text) {
  const rows = readCsv(text), find = (r, rx) => r.findIndex(x => rx.test(x)), h0 = rows.findIndex(r => find(r, /date/i) >= 0 && (find(r, /amount/i) >= 0 || find(r, /debit|money out/i) >= 0));
  if (h0 < 0) throw new Error("This file has no Date and Amount columns. Download the statement from your bank as CSV, not PDF.");
  const H = rows[h0], D = find(H, /date/i), A = find(H, /amount/i), O = find(H, /debit|money out/i), I = find(H, /credit|money in/i), T = H.findIndex((x, i) => i !== D && i !== A && i !== O && i !== I && /desc|detail|narr|reference|transaction|payee/i.test(x)), all = [];
  for (const r of rows.slice(h0 + 1)) {
    const k = csvDate(r[D]); if (!k) continue;
    const v = O >= 0 && I >= 0 ? Math.abs(csvMoney(r[I]) || 0) - Math.abs(csvMoney(r[O]) || 0) : csvMoney(r[A]); if (!v) continue;
    all.push({ k: k.slice(0, 7), day: +k.slice(8), v, t: (r[T] || "Other").replace(/[\d*#]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 32) || "Other" });
  }
  let keys = [...new Set(all.map(x => x.k))].sort(); if (!keys.length) throw new Error("No transactions could be read from this file.");
  // A half month at either end would distort the averages, so it is left out when a full month remains.
  const days = k => all.filter(x => x.k === k).map(x => x.day), whole = keys.filter((k, i) => !(i === 0 && Math.min(...days(k)) > 8) && !(i === keys.length - 1 && Math.max(...days(k)) < 22)); if (whole.length) keys = whole;
  const n = keys.length, by = Object.fromEntries(keys.map(k => [k, { in: 0, out: 0 }])), big = {};
  for (const x of all) { const b = by[x.k]; if (!b) continue; if (x.v > 0) b.in += x.v; else { b.out -= x.v; big[x.t] = (big[x.t] || 0) - x.v; } }
  return { months: n, from: keys[0], to: keys[n - 1], in: keys.reduce((a, k) => a + by[k].in, 0) / n, out: keys.reduce((a, k) => a + by[k].out, 0) / n, big: Object.entries(big).map(([t, v]) => [t, v / n]).sort((a, b) => b[1] - a[1]).slice(0, 6) };
}

/* ---------- My finances ---------- */
let moneyStep = "Plan", moneyImport = null;
function finances() {
  const m = { ...moneyNew(), ...store.get("money", {}) }, keep = () => store.set("money", m), filled = m.inc > 0;
  if (!filled && moneyStep !== "Figures") moneyStep = "Figures";
  const body = h("div"), draw = () => body.replaceChildren(...[chips(["Plan", "Figures", "Progress"], moneyStep, x => { moneyStep = x; draw(); }), (moneyStep === "Figures" ? figures() : moneyStep === "Progress" ? progress() : plan())].flat(9).filter(Boolean));
  const num = (label, obj, key, hint) => h("label", null, label, hint && h("span", { class: "soft", style: "display:block;font-size:14px" }, hint), h("input", { inputmode: "decimal", autocomplete: "off", value: obj[key] ? String(obj[key]) : "", placeholder: "0", onchange: e => { const v = e.target.value.trim() ? readNum(e.target.value) : 0; if (Number.isNaN(v) || v < 0) { e.target.value = obj[key] || ""; return; } obj[key] = v; keep(); } }));
  function figures() {
    const say = h("p", { role: "status" }), im = moneyImport;
    return [h("p", null, "Enter monthly amounts. Rough figures are fine to begin with. They are saved on this phone only."),
      h("details", { class: "card" }, h("summary", null, h("strong", null, "Upload a bank statement")), h("p", null, "Download two or three months from your bank's website or app as a CSV file, then choose it here. It is read on this phone and is not uploaded anywhere. PDF statements cannot be read."),
        h("input", { type: "file", accept: ".csv,text/csv,text/plain", "aria-label": "Bank statement file", onchange: async e => { const f = e.target.files[0]; if (!f) return; try { if (f.size > 8e6) throw new Error("This file is too large. Choose a shorter period."); moneyImport = readStatement(await f.text()); draw(); body.querySelector("details").open = true; } catch (x) { say.textContent = x.message; } } }), say,
        im && [h("p", null, h("strong", null, im.months + (im.months === 1 ? " month" : " months") + ", " + im.from + " to " + im.to)), h("div", { class: "split" }, "Money in, monthly average", h("b", null, rand(im.in))), h("div", { class: "split" }, "Money out, monthly average", h("b", null, rand(im.out))), h("h3", null, "Largest payments, monthly average"), im.big.map(([t, v]) => h("div", { class: "split" }, h("span", null, t), h("b", null, rand(v)))),
          h("p", { class: "soft" }, "Only full months are used when the file has them. Transfers between your own accounts and debt payments are included, so correct the figures below after you use them."), h("button", { class: "btn", type: "button", onclick: () => { m.inc = Math.round(im.in); m.ess = Math.max(0, Math.round(im.out - m.other - m.debts.reduce((a, d) => a + d.min, 0))); keep(); moneyImport = null; draw(); } }, "Use these averages")]),
      h("h2", null, "Each month"), h("div", { class: "card" }, num("Income after tax", m, "inc"), num("Essential costs", m, "ess", "Rent, food, transport, electricity, family. Leave debt payments out."), num("Other spending", m, "other", "Eating out, subscriptions, clothes, fun.")),
      h("h2", null, "What you have"), h("div", { class: "card" }, num("Emergency savings", m, "reserve"), num("Saved for your business", m, "fund"), num("Amount you want for your business", m, "goal")),
      h("h2", null, "What you owe"), m.debts.map((d, i) => h("div", { class: "card" }, h("label", null, "Name", h("input", { value: d.n, onchange: e => { d.n = e.target.value.trim() || "Debt " + (i + 1); keep(); } })), num("Amount still owed", d, "b"), num("Interest rate, % a year", d, "rate", "It is on your statement or credit agreement."), num("Minimum monthly payment", d, "min"), h("button", { class: "btn alt", type: "button", onclick: () => { if (!confirm("Remove " + d.n + "?")) return; m.debts.splice(i, 1); keep(); draw(); } }, "Remove"))),
      h("button", { class: "btn alt", type: "button", onclick: () => { m.debts.push({ n: "Debt " + (m.debts.length + 1), b: 0, rate: 0, min: 0 }); keep(); draw(); } }, "Add a debt"), h("button", { class: "btn wide", type: "button", onclick: () => { if (!m.inc) { alert("Enter your income first."); return; } moneyStep = "Plan"; render(); } }, "Show my plan")];
  }
  function plan() {
    const p = moneyPlan(m, m.mode), low = moneyPlan(m, "min"), owe = m.debts.reduce((a, d) => a + d.b, 0), bad = m.debts.filter(d => d.b > 0 && (!d.min || d.min <= d.b * d.rate / 1200)), noRate = m.debts.filter(d => d.b > 0 && !d.rate);
    const warn = [bad.length > 0 && h("div", { class: "card warn" }, h("strong", null, "Check these debts. "), bad.map(d => d.n).join(", ") + ": the minimum payment does not cover the interest, so the debt grows if you pay only that."), noRate.length > 0 && h("div", { class: "card warn" }, "Add an interest rate for " + noRate.map(d => d.n).join(", ") + ". Without it, the order below may be wrong.")];
    if (p.short) return [h("div", { class: "hero red" }, "You are short each month by", h("span", { class: "big" }, rand(p.short))), warn, h("h2", null, "First, close the gap"), h("ol", null, [m.other > 0 ? "Other spending is " + rand(m.other) + ". Cut it first, for a few months." : "Go through essential costs and ask what can be cheaper: transport, data, insurance, rent.", "Add income: overtime, selling things you do not use, or a small paid service from the start-up ideas.", "Phone each lender before you miss a payment. Ask for a lower instalment or a longer term.", "If you still cannot pay the minimums, speak to a registered debt counsellor. Check the registration with the National Credit Regulator.", "Do not take a new loan to pay the monthly gap."].map(x => h("li", null, x))), out("https://www.ncr.org.za/", null, "National Credit Regulator"), h("p", { class: "soft" }, "Investing and a business fund can wait until this number is zero.")];
    const f = p.first, spare = m.inc - m.ess - m.other - p.mins, to = Object.entries(f.debts).filter(x => x[1] >= 1), step = !(p.starter === 0) ? "Build a starter reserve" : p.dearFree !== 0 ? "Clear expensive debt" : p.full !== 0 ? "Build a full reserve" : "Grow";
    const line = (t, v, why) => h("div", { class: "row" }, h("span", { class: "split" }, h("span", null, t), h("b", null, rand(v))), why && h("span", { class: "soft" }, why));
    const saved = low.clear != null && p.clear != null ? low.interest - p.interest : null;
    const when = n => n == null ? "Not within 50 years" : n === 0 ? "Done" : inMonths(n);
    return [h("div", { class: "hero" }, h("span", { class: "top" }, "Free money each month", h("span", { class: "pill" }, step)), h("span", { class: "big" }, rand(spare)), owe ? "You owe " + rand(owe) + (p.clear ? ", debt-free by " + inMonths(p.clear) : "") : "No debt entered"), warn,
      spare < 1 && h("div", { class: "card warn" }, "Nothing is left after costs and minimum payments. Even R200 a month from other spending would start the plan."),
      h("h2", null, "How do you want to balance it?"), h("div", { class: "chips" }, Object.entries(MODES).map(([k, [t]]) => h("button", { type: "button", "aria-pressed": String(k === m.mode), onclick: () => { m.mode = k; keep(); draw(); } }, t))),
      h("p", { class: "soft" }, { debt: "All free money goes to expensive debt before anything else. Usually the cheapest choice.", balanced: "80% of free money goes to expensive debt and 20% to your business fund.", business: "60% goes to expensive debt and 40% to your business fund. You start sooner and pay more interest." }[m.mode]),
      h("h2", null, "This month"), h("div", { class: "list" }, p.mins > 0 && line("Minimum payments", p.mins, "Always first. Missing one adds fees and harms your credit record."), f.reserve >= 1 && line("Emergency savings", f.reserve, p.starter === 0 ? "Towards three months of essential costs." : "Up to one month of costs, so that a surprise does not become new debt."), to.map(([i, v]) => line("Extra on " + m.debts[i].n, v, m.debts[i].rate >= DEAR ? "The highest rate goes first. This earns you a certain " + m.debts[i].rate + "%." : "A cheaper debt, so it gets a smaller share.")), f.fund >= 1 && line("Business fund", f.fund, "Use it to test one idea at a time."), f.invest >= 1 && line("Long-term investing", f.invest, "Only after expensive debt is gone.")),
      h("h2", null, "The road ahead"), h("div", { class: "list" }, [["Starter reserve of one month", p.starter], ...p.order.map(o => [o.n + " paid off", o.t]), ["Reserve of three months", p.full], ["Business fund of " + rand(m.goal), p.fundAt]].sort((a, b) => (a[1] ?? 1e9) - (b[1] ?? 1e9)).map(([t, n]) => h("div", { class: "row split" }, h("span", null, t), h("b", null, when(n))))),
      owe > 0 && [h("h2", null, "Compare the choices"), h("div", { class: "card scroll" }, h("table", null, h("tr", null, ["Plan", "Debt-free", "Interest", "Business fund"].map(x => h("th", null, x))), [["min", "Minimums only"], ...Object.entries(MODES).map(([k, [t]]) => [k, t])].map(([k, t]) => { const x = moneyPlan(m, k); return h("tr", { class: k === m.mode ? "on" : "" }, h("td", null, t), h("td", null, x.clear == null ? "50+ years" : x.clear + " months"), h("td", null, x.clear == null ? "–" : rand(x.interest)), h("td", null, k === "min" || x.fundAt == null ? "–" : x.fundAt + " months")); }))), saved > 0 && h("p", null, "Your plan saves about " + rand(saved) + " in interest compared with paying only the minimums.")],
      h("h2", null, "Using it for the business"), h("ul", null, [p.dearFree !== 0 ? "Until expensive debt is gone, test ideas that need less than R5,000 and are paid for by customers." : "With expensive debt gone, a business test with proven demand can earn more than saving.", "Compare every opportunity with your dearest debt" + (owe ? ", " + Math.max(...m.debts.filter(d => d.b > 0).map(d => d.rate)) + "%" : "") + ". It should earn clearly more, because the saving is certain and the opportunity is not.", "Keep the reserve out of the business. It protects your home."].map(x => h("li", null, x))),
      h("p", null, h("a", { href: "#opportunities" }, "Opportunities"), " · ", h("a", { href: "#invest" }, "Investments"), " · ", h("a", { href: "#game/start" }, "Practise with the debt game")),
      h("details", { class: "card" }, h("summary", null, h("strong", null, "How this plan is worked out")), h("ul", null, ["Minimum payments come first, then one month of costs in reserve.", "Debts at " + DEAR + "% or more count as expensive. The highest rate is paid first, and each finished payment moves to the next debt.", "After that, half goes to the reserve until it covers three months. The rest is shared between the business fund, investing and cheaper debts.", "It assumes that income, costs and rates stay the same, with no new debt."].map(x => h("li", null, x)))),
      h("p", { class: "soft" }, "This is education based on simple rules and your own figures. It is not advice from a licensed financial adviser.")];
  }
  function progress() {
    const key = new Date().toISOString().slice(0, 7), owe = m.debts.reduce((a, d) => a + d.b, 0), net = m.reserve + m.fund - owe, last = m.hist[0];
    return [h("p", null, "Once a month, update your figures and save them here. The line that matters is the change, not the starting point."), h("div", { class: "hero" }, "Savings minus debt", h("span", { class: "big" }, rand(net)), last ? "Last saved: " + rand(last.net) + " in " + last.m : "Nothing saved yet"),
      h("button", { class: "btn", type: "button", onclick: () => { m.hist = [{ m: key, owe, save: m.reserve + m.fund, net }, ...m.hist.filter(x => x.m !== key)].slice(0, 360); keep(); draw(); } }, "Save this month"), m.hist.length > 0 && h("div", { class: "card scroll" }, h("table", null, h("tr", null, ["Month", "Debt", "Savings", "Change"].map(x => h("th", null, x))), m.hist.map((x, i) => h("tr", null, h("td", null, x.m), h("td", null, rand(x.owe)), h("td", null, rand(x.save)), h("td", null, m.hist[i + 1] ? rand(x.net - m.hist[i + 1].net) : "–"))))),
      h("button", { class: "btn alt", type: "button", onclick: () => { if (!confirm("Delete all the finance figures saved on this phone? This cannot be undone.")) return; store.set("money", null); moneyStep = "Figures"; render(); } }, "Delete my figures")];
  }
  draw();
  return [h("h1", null, "My finances"), h("p", { class: "soft" }, "Private: these figures stay on this phone. They are included in your backup text, so keep that safe."), body];
}

/* ---------- Investments ---------- */
const grow = (start, monthly, rate, years) => { const i = rate / 1200, n = years * 12; return i ? start * Math.pow(1 + i, n) + monthly * (Math.pow(1 + i, n) - 1) / i : start + monthly * n; };
let investTab = "News";
async function invest(id) {
  if (id) return openLesson(id, "invest");
  let news = null; try { news = await load("data/news.json"); } catch { /* the lessons still work */ }
  const body = h("div"), done = store.get("lessons", []), g = PRINCIPLES.find(x => x.invest), known = g.lessons.filter(l => done.includes(l.id)).length;
  const c = { start: 0, monthly: 1000, rate: 9, fee: 1, years: 20, inf: 5, ...store.get("calc", {}) };
  const calc = () => { const res = h("div"), show = () => { const paid = c.start + c.monthly * c.years * 12, end = grow(c.start, c.monthly, c.rate - c.fee, c.years), free = grow(c.start, c.monthly, c.rate, c.years);
      res.replaceChildren(h("div", { class: "hero" }, "After " + c.years + " years", h("span", { class: "big" }, rand(end)), "You paid in " + rand(paid)), h("div", { class: "list" }, [["Growth", end - paid], ["Cost of fees", free - end], ["Buying power in today's money", end / Math.pow(1 + c.inf / 100, c.years)]].map(([t, v]) => h("div", { class: "row split" }, h("span", null, t), h("b", null, rand(v)))))); };
    show(); const f = (t, k, max) => h("label", null, t, h("input", { inputmode: "decimal", value: String(c[k]), oninput: e => { const v = readNum(e.target.value || "0"); if (v >= 0 && v <= max) { c[k] = v; store.set("calc", c); show(); } } }));
    return [h("p", null, "See how time, return and fees change the result. The return is your guess. Real returns go up and down and can be negative."), h("div", { class: "card board" }, f("Start with (R)", "start", 1e9), f("Each month (R)", "monthly", 1e7), f("Years", "years", 60), f("Return, % a year", "rate", 40), f("Fees, % a year", "fee", 10), f("Inflation, % a year", "inf", 30)), res]; };
  const draw = () => { const items = news?.sections?.investing || [];
    body.replaceChildren(...[chips(["News", "Learn", "Growth calculator", "Practise"], investTab, x => { investTab = x; draw(); }), investTab === "News" ? [news && h("p", { class: "soft" }, "Updated " + ago(news.updated) + ". A story is information, not a recommendation to buy."), items.length ? h("div", { class: "list" }, items.map(i => out(i.url, { class: "row has-tile" }, tile("chart", "orange"), h("span", null, h("b", null, i.title), i.text && h("span", { class: "soft" }, i.text), h("span", { class: "soft" }, i.source + ", " + ago(i.date)))))) : h("p", null, "No investment stories loaded yet. Try again when you have signal.")]
      : investTab === "Learn" ? [h("p", null, "Fourteen short lessons, from the first rand to a written plan. Work from the top."), h("div", { class: "hero red" }, "Investing lessons learned", h("span", { class: "big" }, known + " of " + g.lessons.length), meter(known, g.lessons.length)), h("div", { class: "list" }, g.lessons.map(l => row("#invest/" + l.id, l.t, l.s, done.includes(l.id), tile("chart", "red"))))]
      : investTab === "Practise" ? [h("p", null, "Endless questions that use the same thinking as real investing."), h("div", { class: "list" }, [["debt", "Interest, investors and the order of repayment"], ["opp", "Compare two ideas and choose"], ["deal", "Is this purchase worth it?"]].map(([k, s]) => { const d = DRILLS.find(x => x.id === k); return row("#game/" + k, d.t, s, false, tile(...d.look)); }))] : calc()].flat(9).filter(Boolean)); };
  draw();
  return [h("h1", null, "Investments"), h("p", null, "News on where money is moving, and how investing works. ", h("a", { href: "#invest/inv-scams" }, "How to spot a scam")), body, h("p", { class: "soft" }, "Education only. This app does not recommend specific investments. For that, use a licensed adviser.")];
}

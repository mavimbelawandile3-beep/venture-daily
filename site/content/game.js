/* Money game: run a small business for 12 months. Rates are simplified for teaching. */
const G = { price: 10000, cost: 6000, fixed: 12000, instalment: 3000, cardRate: 0.02, loanRate: 0.01, saveRate: 0.006, machine: 30000, months: 12, cardLimit: 90000 };
const rand = n => (n < 0 ? "-R" : "R") + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+$)/g, ",");

const GAME_EVENTS = [
{ t: "Insurance", lesson: "risk", text: "A broker offers cover for your tools at R3,000 for the year. Nothing has ever been stolen.", opts: [
  ["Take the cover for R3,000", s => { s.cash -= 3000; s.insured = true; return "You paid a small, certain cost to remove a large, uncertain one. That is called transferring risk."; }],
  ["Decline and save the money", s => "You accepted the risk. That is fair only if you hold enough cash to replace the tools."]] },
{ t: "A big client wants 60 days to pay", lesson: "cash-flow", text: "They offer an extra order with R12,000 profit. You must buy R15,000 of materials now, and they pay at the end of next month at the earliest.", opts: [
  ["Accept, but ask for a 50% deposit", s => { s.cash -= 2000; s.owed += 12000; return "They agreed, for a R2,000 discount. The deposit covered most of the materials, so you earned R10,000 with little cash at risk."; }],
  ["Accept their terms", s => { s.cash -= 15000; s.owed += 27000; return "You will earn the full R12,000, but R15,000 of your cash is tied up until they pay. Profit is not cash."; }],
  ["Turn it down", s => "You protected your cash but gave up profit. Asking for a deposit might have given you both."]] },
{ t: "The delivery van", lesson: "funding", text: "A dealer offers a newer van on credit for R40,000 at 2% a month. Your current van works, but it is old and ugly.", opts: [
  ["Buy it on credit", s => { s.card += 40000; return "The van brings no extra sales, but it costs about R800 in interest every month. Borrow for things that earn more than they cost."; }],
  ["Service the old van for R3,000", s => { s.cash -= 3000; return "A cheap repair kept you moving. An asset should earn its place in the business."; }]] },
{ t: "A customer asks for 15% off", lesson: "pricing", text: "They say a competitor is cheaper. You make R4,000 on a R10,000 job.", opts: [
  ["Give 15% off to keep them", s => { s.cash -= 3000; return "On two jobs that cost you R3,000. A 15% discount removed 37.5% of your profit on each job."; }],
  ["Offer a smaller scope for less", s => { s.demand += 0.5; return "They took the smaller package and told a friend. You changed the scope and kept your margin."; }],
  ["Refuse", s => { s.demand -= 0.5; return "You kept your margin but lost some work. Trading usually beats a flat no."; }]] },
{ t: "A sure investment", lesson: "decisions", text: "A friend shows you a scheme that promises 30% a month, guaranteed. Several people you know have already been paid.", opts: [
  ["Put in R10,000", s => { s.cash -= 10000; return "The scheme collapsed and the money is gone. Early members are paid with the money of new ones. Guaranteed high returns are a warning sign."; }],
  ["Stay out", s => "Good. High return with no risk does not exist. If you cannot explain how it earns money, do not invest."]] },
{ t: "The tax money", lesson: "tax", text: "Your accountant says R8,000 should be put aside for tax. SARS will only ask for it later.", opts: [
  ["Put it aside now", s => { s.cash -= 8000; return "The tax is covered. That money was never yours, so it is safer out of your business account."; }],
  ["Deal with it later", s => { s.taxDue = 10400; return "You have more cash today, but the bill will arrive with penalties and interest in a few months."; }]] },
{ t: "A training course", lesson: "process", text: "A R6,000 course teaches your team to waste less material.", opts: [
  ["Pay for the course", s => { s.cost -= 300; s.cash -= 6000; return "Each job now costs R300 less, for as long as you trade. At five jobs a month, it pays back in four months."; }],
  ["Not now", s => "You saved R6,000 and keep the same cost per job. Compare the payback before you say no to training."]] },
{ t: "Slow payers", lesson: "cash-flow", text: "One customer is 30 days late with R10,000. You feel awkward about asking.", opts: [
  ["Phone them today and agree on a date", s => { s.cash += 9000; return "They paid R9,000 within the week, after a small dispute. Most late payers respond to a polite, early call."; }],
  ["Wait. They will pay", s => { s.cash += 4000; return "They ran into trouble and paid only R4,000. The older a debt gets, the less of it you collect."; }]] },
{ t: "The luxury office", lesson: "break-even", text: "A smart office is available for R5,000 more each month. Your customers never visit you.", opts: [
  ["Move in", s => { s.fixed += 5000; return "Your break-even rose by more than one job every month. Fixed costs stay even when sales fall."; }],
  ["Stay where you are", s => "Low fixed costs give you more time to survive a bad month."]] },
{ t: "A share in your company", lesson: "funding", text: "An investor offers R40,000 for 40% of your business.", opts: [
  ["Take the money", s => { s.cash += 40000; s.share = 0.6; return "You have cash with no repayments, but 40% of everything you build now belongs to someone else."; }],
  ["Say no and grow on profit", s => "You kept full ownership. That offer valued the whole business at only R100,000."]] },
{ t: "A regular contract", lesson: "unit-economics", text: "A school wants one job every month. It pays R9,000 instead of R10,000.", opts: [
  ["Accept", s => { s.demand += 1.5; s.cash -= 1000; return "Repeat work costs nothing to win again. A small discount can be worthwhile when it lowers your selling cost."; }],
  ["Hold out for the full price", s => "They found someone else. Compare the discount with what it costs to find a new customer each month."]] }
];
const THEFT = { t: "Break-in at the workshop", lesson: "risk", text: "Tools worth R20,000 were stolen last night.", opts: [
  ["Replace the tools", s => { const c = s.insured ? 2000 : 20000; s.cash -= c; return s.insured ? "Insurance paid for everything except the R2,000 excess. Your R3,000 premium saved you R18,000." : "You had no cover, so the full R20,000 came from your cash. This is why you need a reserve, insurance or both."; }]] };

function gameNew() {
  const order = GAME_EVENTS.map((_, i) => i).slice(1).sort(() => Math.random() - 0.5);
  order.unshift(0);           // insurance is always offered first
  order.splice(8, 0, -1);     // the break-in always comes in month 9
  return { month: 1, phase: "event", cash: 40000, card: 30000, loan: 60000, save: 0, owed: 25000, capacity: 5, demand: 5.5, cost: G.cost, fixed: G.fixed,
    machines: 0, share: 1, insured: false, taxDue: 0, order, log: [], msg: "" };
}
const gameWorth = s => (s.cash + s.owed + s.save + s.machines * 15000 - s.card - s.loan - s.taxDue) * s.share;
const GAME_MOVES = {
  card: { t: "Pay card debt", d: "Costs 2% a month", ok: s => s.card > 0 && s.cash > 0, go: s => { const a = Math.min(5000, s.card, s.cash); s.card -= a; s.cash -= a; return "Paid " + rand(a) + " off the card. You save 2% of that every month."; } },
  loan: { t: "Pay extra on the loan", d: "Costs 1% a month", ok: s => s.loan > 0 && s.cash > 0, go: s => { const a = Math.min(5000, s.loan, s.cash); s.loan -= a; s.cash -= a; return "Paid " + rand(a) + " off the loan. You save 1% of that every month."; } },
  save: { t: "Invest R5,000", d: "Earns 0.6% a month", ok: s => s.cash >= 5000, go: s => { s.save += 5000; s.cash -= 5000; return s.card > 0 ? "Invested R5,000 at 0.6% while your card costs 2%. You lose the difference." : "Invested R5,000. It grows slowly and you can take it back when you need it."; } },
  take: { t: "Withdraw R5,000", d: "From your investment", ok: s => s.save > 0, go: s => { const a = Math.min(5000, s.save); s.save -= a; s.cash += a; return "Moved " + rand(a) + " back to cash."; } },
  machine: { t: "Buy equipment", d: rand(G.machine) + ", 2 more jobs a month", ok: s => s.cash >= G.machine, go: s => { s.cash -= G.machine; s.capacity += 2; s.machines++; return s.demand >= s.capacity - 1 ? "You can now do " + s.capacity + " jobs a month." : "You can now do " + s.capacity + " jobs a month, but only " + Math.floor(s.demand) + " customers are asking. Equipment earns nothing without demand."; } },
  market: { t: "Market the business", d: "R5,000, 1 more job a month", ok: s => s.cash >= 5000 && s.demand < 12, go: s => { s.cash -= 5000; s.demand += 1; return s.demand > s.capacity + 1 ? "Demand rose, but you are already full. Add capacity before more marketing." : "Customers now want about " + Math.floor(s.demand) + " jobs a month."; } }
};
function gameEndMonth(s) {
  const jobs = Math.max(0, Math.min(s.capacity, Math.floor(s.demand))), sales = jobs * G.price, L = [];
  const got = s.owed + sales / 2;
  L.push([jobs + " jobs, cash received", got]); L.push(["Materials and labour", -jobs * s.cost]); L.push(["Rent and salaries", -s.fixed]);
  s.cash += got - jobs * s.cost - s.fixed; s.owed = sales / 2;
  if (s.loan > 0) { const due = Math.min(G.instalment, s.loan * (1 + G.loanRate)); s.loan = s.loan * (1 + G.loanRate) - due; s.cash -= due; L.push(["Loan instalment", -due]); }
  if (s.taxDue && s.month >= 10) { L.push(["Late tax with penalties", -s.taxDue]); s.cash -= s.taxDue; s.taxDue = 0; }
  const ci = s.card * G.cardRate, si = s.save * G.saveRate; s.card += ci; s.save += si;
  if (ci) L.push(["Card interest, added to the debt", -ci]);
  if (si) L.push(["Investment growth", si]);
  let tip;
  if (s.cash < 0) {
    const b = Math.ceil(-s.cash / 1000) * 1000; s.card += b + 1000; s.cash += b;
    tip = ["You ran out of cash, so " + rand(b) + " went onto the card with a R1,000 fee. Keep a reserve before you spend on growth.", "cash-flow"];
  } else if (s.card > 0 && s.save > 0) tip = ["Your investment earns 0.6% while your card costs 2%. Paying the card is like earning a certain 2%.", "funding"];
  else if (s.card > 0) tip = ["Pay the most expensive debt first, while keeping enough cash for a bad month.", "funding"];
  else if (Math.floor(s.demand) > s.capacity) tip = ["You turned work away. Capacity is your bottleneck, so equipment would earn more than saving.", "process"];
  else if (s.capacity > Math.floor(s.demand)) tip = ["You had spare capacity. Demand is your bottleneck, so marketing would earn more than equipment.", "process"];
  else if (s.cash + s.save < 3 * s.fixed) tip = ["Expensive debt is gone. Now build a reserve of three months of fixed costs: " + rand(3 * s.fixed) + ".", "cash-flow"];
  else tip = ["Your reserve is healthy. Extra cash can go into growth, then the cheaper loan.", "npv"];
  s.demand = Math.max(3, s.demand - 0.25);
  s.report = L; s.tip = tip; s.log.push(Math.round(gameWorth(s)));
  s.broke = s.card > G.cardLimit; s.month++;
  s.phase = s.broke || s.month > G.months ? "end" : "report";
}
const gameScore = s => [
  ["The business survived the year", !s.broke, "cash-flow"],
  ["Card debt is fully paid", s.card < 1, "funding"],
  ["Reserve covers three months of fixed costs (" + rand(3 * s.fixed) + ")", s.cash + s.save >= 3 * s.fixed, "risk"],
  ["You grew to seven jobs a month or more", Math.min(s.capacity, Math.floor(s.demand + 0.25)) >= 7, "process"],
  ["Your share of the business is worth R40,000 or more", gameWorth(s) >= 40000, "statements"]
];

const MOVE_LOOK = { card: ["card", "red"], loan: ["build", ""], save: ["chart", "orange"], take: ["down", "pink"], machine: ["sliders", ""], market: ["flag", "red"] };
let gameSay = "";
function game() {
  let s = store.get("game", null);
  const keep = () => store.set("game", s), again = () => { keep(); render(true); }, L = id => lessons.find(x => x.id === id);
  const learn = id => h("p", null, "Principle: ", h("a", { href: "#principles/" + id }, L(id).t));
  const start = () => { s = gameNew(); gameSay = ""; again(); scrollTo(0, 0); };
  const best = store.get("gameBest", 0);
  if (!s) return [h("h1", null, "Money game"), h("p", null, "You own a small workshop with R40,000 in cash and R90,000 of debt. You have 12 months."),
    h("ul", null, ["Each month brings one business decision.", "Then you choose what to do with your cash: pay debt, invest, grow or keep it.", "After each choice, you see the result and the principle behind it."].map(x => h("li", null, x))),
    h("p", null, "Aim for five goals: survive, clear the card, build a reserve, grow, and own something valuable."),
    h("button", { class: "btn", type: "button", onclick: start }, "Start the game"), best > 0 && h("p", { class: "soft" }, "Your best so far: " + best + " of 5 goals."),
    h("p", { class: "soft" }, "Interest rates and prices are simplified for learning. This is practice, not financial advice.")];
  const st = (n, v, bad) => h("div", null, h("span", { class: "soft" }, n), h("b", { class: bad ? "err" : "" }, v));
  const month = Math.min(G.months, s.phase === "event" || s.phase === "money" ? s.month : s.month - 1);
  const board = [h("div", { class: "hero" }, h("span", { class: "top" }, "Cash in the business", h("span", { class: "pill" }, "Worth " + rand(gameWorth(s)))), h("span", { class: "big" }, rand(s.cash)), "Month " + month + " of " + G.months, meter(month, G.months)),
    h("div", { class: "card board" }, st("Invested", rand(s.save)), st("Card debt, 2%", rand(s.card), s.card > 0), st("Loan, 1%", rand(s.loan)),
    st("Customers want", Math.floor(s.demand) + " jobs"), st("You can do", s.capacity + " jobs"), st("Owed to you", rand(s.owed)), st("Monthly fixed costs", rand(s.fixed)))];
  const quit = h("button", { class: "btn alt", type: "button", onclick: () => { if (confirm("Stop this game and start over?")) start(); } }, "Start over");
  if (s.phase === "end") {
    const sc = gameScore(s), n = sc.filter(x => x[1]).length;
    if (n > best) store.set("gameBest", n);
    return [h("h1", null, s.broke ? "The bank closed the business" : "Your year is complete"), h("p", null, s.broke ? "Card debt passed " + rand(G.cardLimit) + ", so nobody would lend you more." : "You reached " + n + " of 5 goals."), board,
      h("div", { class: "list" }, sc.map(([t, ok, l]) => h("a", { class: "row", href: "#principles/" + l }, h("b", null, (ok ? "✓ " : "✗ ") + t), !ok && h("span", { class: "soft" }, "Revise: " + L(l).t)))),
      h("button", { class: "btn", type: "button", onclick: start }, "Play again"), h("p", { class: "soft" }, "Try one different strategy each time and compare the results.")];
  }
  const head = [h("h1", null, "Month " + (s.phase === "report" ? s.month - 1 : s.month) + " of " + G.months), board];
  if (s.phase === "event") {
    const e = s.order[s.month - 1] < 0 ? THEFT : GAME_EVENTS[s.order[s.month - 1]];
    return [head, h("div", { class: "card lead" }, h("h3", null, e.t), h("p", null, e.text)),
      e.opts.map(([t, f]) => h("button", { class: "btn wide choice", type: "button", onclick: () => { gameSay = ""; s.msg = f(s); s.lesson = e.lesson; s.phase = "money"; again(); } }, t)), quit];
  }
  if (s.phase === "money") return [head,
    h("div", { class: "card lead" }, h("p", null, s.msg), learn(s.lesson)),
    s.cash < 0 && h("p", { class: "err" }, "Your cash is below zero. If this month's income does not cover it, the gap goes onto the card."),
    h("h2", null, "What will you do with your cash?"), h("p", { class: "soft" }, "Tap as many times as you like. Cash you keep is your safety for next month."),
    h("div", { class: "moves" }, Object.entries(GAME_MOVES).map(([k, m]) => h("button", { type: "button", disabled: !m.ok(s), onclick: () => { gameSay = m.go(s); again(); } }, tile(...MOVE_LOOK[k]), h("b", null, m.t), h("span", { class: "d" }, m.d)))),
    h("p", { role: "status" }, gameSay), h("button", { class: "btn wide", type: "button", onclick: () => { gameSay = ""; gameEndMonth(s); again(); scrollTo(0, 0); } }, "End the month"), quit];
  return [head, h("h2", null, "What happened"), h("div", { class: "list" }, s.report.map(([t, v]) => h("div", { class: "row split" }, h("span", null, t), h("b", null, rand(v))))),
    h("div", { class: "card lead" }, h("p", null, s.tip[0]), learn(s.tip[1])),
    h("button", { class: "btn wide", type: "button", onclick: () => { s.phase = "event"; again(); scrollTo(0, 0); } }, "Go to month " + s.month)];
}

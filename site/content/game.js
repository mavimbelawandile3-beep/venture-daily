/* Games. All of them continue for as long as you play. Rates and prices are simplified for teaching.
   1. Money game: run a workshop month after month, with a review every 12 months.
   2. Shop owner: choose price and stock every week.
   3. Debt to start-up: clear personal debt and save a start-up fund, level after level.
   4. Analysis games: endless questions from the models in cases.js. */
const G = { cardRate: 0.02, loanRate: 0.01, saveRate: 0.006, price: 10000, cost: 6000, fixed: 12000 };
/* Growth gets harder with size: a company ten times larger does not win ten times more work from one campaign. */
const step = s => Math.sqrt(s.k);
const step500 = n => Math.max(500, Math.round(n / 500) * 500);

/* ---------- 1. money game events. m(n) scales an amount to the size of the business. ---------- */
const GAME_EVENTS = [
m => ({ t: "Insurance", lesson: "risk", text: "A broker offers cover for your tools and stock at " + rand(m(3000)) + " for the year.", opts: [
  ["Take the cover for " + rand(m(3000)), s => { s.cash -= m(3000); s.insured = true; return "You paid a small, certain cost to remove a large, uncertain one. That is called transferring risk."; }],
  ["Decline and save the money", s => { s.insured = false; return "You accepted the risk. That is fair only if you hold enough cash to replace the tools."; }]] }),
m => ({ t: "A big client wants 60 days to pay", lesson: "cash-flow", text: "They offer an extra order with " + rand(m(12000)) + " profit. You must buy " + rand(m(15000)) + " of materials now, and they pay at the end of next month at the earliest.", opts: [
  ["Accept, but ask for a 50% deposit", s => { s.cash -= m(2000); s.owed += m(12000); return "They agreed, for a " + rand(m(2000)) + " discount. The deposit covered most of the materials, so you earned " + rand(m(12000) - m(2000)) + " with little cash at risk."; }],
  ["Accept their terms", s => { s.cash -= m(15000); s.owed += m(27000); return "You will earn the full profit, but " + rand(m(15000)) + " of your cash is tied up until they pay. Profit is not cash."; }],
  ["Turn it down", s => "You protected your cash but gave up profit. Asking for a deposit might have given you both."]] }),
m => ({ t: "The delivery van", lesson: "funding", text: "A dealer offers a newer van on credit for " + rand(m(40000)) + " at 2% a month. Your current van works, but it is old and ugly.", opts: [
  ["Buy it on credit", s => { s.card += m(40000); return "The van brings no extra sales, but it costs about " + rand(m(40000) * .02) + " in interest every month. Borrow for things that earn more than they cost."; }],
  ["Service the old van for " + rand(m(3000)), s => { s.cash -= m(3000); return "A cheap repair kept you moving. An asset should earn its place in the business."; }]] }),
m => ({ t: "A customer asks for 15% off", lesson: "pricing", text: "They say a competitor is cheaper. The order is worth " + rand(m(20000)) + " and your profit on it is " + rand(m(8000)) + ".", opts: [
  ["Give 15% off to keep them", s => { s.cash -= m(3000); return "That cost you " + rand(m(3000)) + ". A 15% discount removed 37.5% of your profit on the order."; }],
  ["Offer a smaller scope for less", s => { s.demand += .5 * step(s); return "They took the smaller package and told a friend. You changed the scope and kept your margin."; }],
  ["Refuse", s => { s.demand -= .5 * step(s); return "You kept your margin but lost some work. Trading usually beats a flat no."; }]] }),
m => ({ t: "A sure investment", lesson: "decisions", text: "A friend shows you a scheme that promises 30% a month, guaranteed. Several people you know have already been paid.", opts: [
  ["Put in " + rand(m(10000)), s => { s.cash -= m(10000); return "The scheme collapsed and the money is gone. Early members are paid with the money of new ones. Guaranteed high returns are a warning sign."; }],
  ["Stay out", s => "Good. High return with no risk does not exist. If you cannot explain how it earns money, do not invest."]] }),
m => ({ t: "The VAT money", lesson: "tax", text: "Customers paid you " + rand(m(8000)) + " in VAT. SARS will only ask for it later.", opts: [
  ["Put it aside now", s => { s.cash -= m(8000); return "The tax is covered. That money was never yours, so it is safer out of your business account."; }],
  ["Deal with it later", s => { s.taxDue += Math.round(m(8000) * 1.3); s.taxAt = s.total + 4; return "You have more cash today, but the bill will arrive with penalties and interest in a few months."; }]] }),
m => ({ t: "A training course", lesson: "process", text: "A " + rand(m(6000)) + " course teaches your team to waste less material.", opts: [
  ["Pay for the course", s => { s.cost *= .97; s.cash -= m(6000); return "Each job now costs 3% less, for as long as you trade. Small savings on every job add up."; }],
  ["Not now", s => "You saved the fee and keep the same cost per job. Compare the payback before you say no to training."]] }),
m => ({ t: "Slow payers", lesson: "cash-flow", text: "One customer is 30 days late with " + rand(m(10000)) + ". You feel awkward about asking.", opts: [
  ["Phone them today and agree on a date", s => { s.cash += m(9000); return "They paid " + rand(m(9000)) + " within the week, after a small dispute. Most late payers respond to a polite, early call."; }],
  ["Wait. They will pay", s => { s.cash += m(4000); return "They ran into trouble and paid only " + rand(m(4000)) + ". The older a debt gets, the less of it you collect."; }]] }),
m => ({ t: "The luxury office", lesson: "break-even", text: "A smart office is available for " + rand(m(4000)) + " more each month. Your customers never visit you.", opts: [
  ["Move in", s => { s.fixed += m(4000); return "Your break-even rose for every month from now on. Fixed costs stay even when sales fall."; }],
  ["Stay where you are", s => "Low fixed costs give you more time to survive a bad month."]] }),
m => ({ t: "A share in your company", lesson: "funding", text: "An investor offers " + rand(m(40000)) + " for 20% of what you own.", opts: [
  ["Take the money", s => { s.cash += m(40000); s.share *= .8; return "You have cash with no repayments, but a fifth of everything you build now belongs to someone else."; }],
  ["Say no and grow on profit", s => "You kept your ownership. That offer valued your share at only " + rand(m(40000) * 5) + "."]] }),
m => ({ t: "A regular contract", lesson: "unit-economics", text: "A school wants repeat work every month, at 10% below your normal price.", opts: [
  ["Accept", s => { s.demand += 1.2 * step(s); s.cash -= m(1000); return "Repeat work costs nothing to win again. A small discount can be worthwhile when it lowers your selling cost."; }],
  ["Hold out for the full price", s => "They found someone else. Compare the discount with what it costs to find a new customer each month."]] }),
m => ({ t: "Your best worker gets another offer", lesson: "hiring", text: "They would stay for " + rand(m(1500)) + " more a month. Replacing them would take weeks.", opts: [
  ["Agree, and link it to clear targets", s => { s.fixed += m(1500); s.demand += .5 * step(s); return "They stayed and customers noticed the quality. Pay should follow value, and the target makes that visible."; }],
  ["Let them go", s => { s.cash -= m(9000); return "Recruiting, training and mistakes cost " + rand(m(9000)) + ". Losing good people is a hidden cost."; }],
  ["Promise something later", s => { s.demand -= .8 * step(s); return "They left anyway, and told others why. A vague promise costs trust."; }]] }),
m => ({ t: "Steel and fuel prices rise", lesson: "pricing", text: "Your cost per job goes up by 4%. Your price has not changed for a while.", opts: [
  ["Raise the price by 4% and explain why", s => { s.cost *= 1.04; s.price *= 1.04; s.demand -= .3 * step(s); return "A few customers complained and nearly all stayed. Your margin per job is protected."; }],
  ["Absorb it", s => { s.cost *= 1.04; return "No customer complained, but every job now earns less. Small increases that you absorb add up over the years."; }]] }),
m => ({ t: "Power cuts are back", lesson: "risk", text: "Outages stop work for hours. A battery and inverter costs " + rand(m(12000)) + ".", opts: [
  ["Buy the backup", s => { s.cash -= m(12000); s.power = true; s.demand += .5 * step(s); return "You kept delivering while others stopped, and won a customer from a rival."; }],
  ["Do without", s => { if (s.power) return "Your earlier backup system carried you through."; s.cash -= m(7000); return "Lost hours and late jobs cost " + rand(m(7000)) + " this month."; }]] }),
m => ({ t: "A phone call about a tender", lesson: "ethics", text: "An official says your bid scored highest, and asks for " + rand(m(5000)) + " for a “consultant” to avoid delays.", opts: [
  ["Pay it", s => { s.cash -= m(35000); return "An audit found the payment. Legal costs and the cancelled contract cost " + rand(m(30000)) + " more. It was a bribe, whatever it was called."; }],
  ["Refuse and write down what was said", s => { s.demand += .3 * step(s); return "The award was slow, but your record protected you. Clean businesses can sleep, borrow and grow."; }]] }),
m => ({ t: "A mistake nobody noticed", lesson: "ethics", text: "Your team fitted a weaker part than you quoted. The client has not seen it. Fixing it costs " + rand(m(4000)) + ".", opts: [
  ["Tell the client and fix it", s => { s.cash -= m(4000); s.demand += 1 * step(s); return "The client was surprised and grateful, and sent you new work. Honesty is cheaper than a failure."; }],
  ["Say nothing", s => { s.cash -= m(11000); s.demand -= .5 * step(s); return "It failed a month later. The repair, the refund and the lost reputation cost far more."; }]] }),
m => ({ t: "A bulk discount", lesson: "decisions", text: "A supplier offers " + rand(m(18000)) + " of materials for " + rand(m(15000)) + ". You would use them over the next three months.", opts: [
  ["Buy", s => { s.cash -= m(15000); s.owed += m(18000); return "You saved " + rand(m(18000) - m(15000)) + ", but the cash is locked away for a while. That is fine only if you can still pay your bills."; }],
  ["Buy one third", s => { s.cash -= m(5000); s.owed += m(5500); return "You took a smaller saving and kept your cash free."; }],
  ["Decline", s => "You kept your cash. A discount is worth it only when you need the stock and can afford to wait."]] }),
m => ({ t: "One client is half your work", lesson: "five-forces", text: "They love your work and want even more of your time.", opts: [
  ["Give them everything", s => { s.demand += (Math.random() < .5 ? 1.5 : -2.5) * step(s); return "Next month depends on one person's decision. Check what customers want now: it can go either way."; }],
  ["Serve them well and find two others for " + rand(m(4000)), s => { s.cash -= m(4000); s.demand += .8 * step(s); return "Your income is safer because no single client can stop your business."; }]] }),
m => ({ t: "Sell online?", lesson: "test-demand", text: "An agency wants " + rand(m(20000)) + " for a complete online shop. A simple test page costs " + rand(m(2000)) + ".", opts: [
  ["Build the full shop", s => { s.cash -= m(20000); s.demand += .7 * step(s); return "It brought some orders, but you paid a lot before knowing what customers wanted."; }],
  ["Run the test page first", s => { s.cash -= m(2000); s.demand += .5 * step(s); return "You learned which services people ask for, at a tenth of the cost. Test before you build."; }],
  ["Ignore it", s => "Nothing lost today. Keep an eye on where your customers look for help."]] }),
m => ({ t: "A slow economy", lesson: "pestle", text: "Interest rates went up and customers are delaying projects.", opts: [
  ["Cut waste and phone past customers", s => { s.demand -= .4 * step(s); s.fixed -= m(500); return "Work dipped only a little. Old customers are the cheapest place to find new work."; }],
  ["Carry on as normal", s => { s.demand -= 1.3 * step(s); return "Work fell sharply before you reacted. Watch outside changes, not only your own books."; }],
  ["Slash your prices", s => { s.price *= .95; s.demand -= .3 * step(s); return "You stayed busy with less profit on every job. Prices are easy to cut and hard to raise."; }]] }),
m => ({ t: "Everything depends on you", lesson: "process", text: "You approve every quote and solve every problem. You were sick for a week and work stopped.", opts: [
  ["Write down the main processes and train someone", s => { s.cash -= m(3000); s.capacity += Math.max(1, Math.round(.5 * step(s))); return "The team now handles routine work without you, so you can do more jobs."; }],
  ["Work longer hours", s => { s.capacity = Math.max(3, s.capacity - Math.max(1, Math.round(.3 * step(s)))); return "You got tired and made mistakes. A business that needs you every hour cannot grow."; }]] }),
m => ({ t: "A competitor is for sale", lesson: "negotiation", text: "The owner is retiring and asks " + rand(m(30000)) + " for the customer list, tools and phone number.", opts: [
  ["Pay the asking price", s => { s.cash -= m(30000); s.demand += 1.5 * step(s); s.capacity += Math.max(1, Math.round(step(s))); return "You gained work and equipment, but never found out how low the price could go."; }],
  ["Offer part now and part from future sales", s => { s.cash -= m(12000); s.taxDue += m(12000); s.taxAt = s.total + 6; s.demand += 1.5 * step(s); s.capacity += Math.max(1, Math.round(step(s))); return "The owner cared about a safe handover more than speed. You paid less, and later."; }],
  ["Pass", s => "Fine, if your cash is thin. A good deal at the wrong time can still sink you."]] })
];
const THEFT = m => ({ t: "Break-in at the workshop", lesson: "risk", text: "Tools worth " + rand(m(20000)) + " were stolen last night.", opts: [
  ["Replace the tools", s => { const c = s.insured ? m(2000) : m(20000); s.cash -= c; return s.insured ? "Insurance paid for everything except the " + rand(m(2000)) + " excess." : "You had no cover, so the full " + rand(c) + " came from your cash. This is why you need a reserve, insurance or both."; }]] });

const cardLimit = s => 90000 * s.k;
function pickEvent(s) {
  const size = .85 + Math.random() * .4;
  if (s.month === 1) s.ev = { i: 0, size: 1 };
  else if (s.total > 5 && s.lastTheft < s.total - 9 && Math.random() < .12) { s.ev = { i: -1, size }; s.lastTheft = s.total; }
  else { const left = GAME_EVENTS.map((_, i) => i).slice(1).filter(i => !s.seen.includes(i)); const i = left[Math.floor(Math.random() * left.length)]; s.ev = { i, size }; s.seen = [...s.seen, i].slice(-12); }
}
const eventOf = s => (s.ev.i < 0 ? THEFT : GAME_EVENTS[s.ev.i] || GAME_EVENTS[1])(n => step500(n * s.k * s.ev.size));
function gameNew() {
  const s = { v: 2, year: 1, month: 1, total: 1, k: 1, phase: "event", cash: 40000, card: 30000, loan: 60000, save: 0, owed: 25000, capacity: 5, demand: 5.5, price: G.price, cost: G.cost, fixed: G.fixed,
    machines: 0, assets: 0, share: 1, insured: false, power: false, taxDue: 0, taxAt: 0, profit: 0, seen: [], lastTheft: 0, start: 0, msg: "", stars: 0 };
  s.start = Math.round(gameWorth(s)); pickEvent(s); return s;
}
/* A game started in the first version of the app carries on instead of being lost. */
function gameUpgrade(s) {
  if (!s || s.v === 2) return s;
  if (s.phase === "end" && s.broke) return null;
  const n = { ...gameNew(), ...s, v: 2, year: 1, k: 1, price: G.price, seen: [], lastTheft: 0, profit: 0, stars: 0, power: false, taxDue: s.taxDue || 0, taxAt: 12, assets: (s.machines || 0) * 15000, start: -65000 };
  n.month = Math.min(12, s.month || 1); n.total = n.month;
  if (s.phase === "end") n.phase = "year"; else if (s.phase !== "report" || !s.report) n.phase = "event";
  if (n.phase === "event") pickEvent(n);
  return n;
}
const gameWorth = s => (s.cash + s.owed + s.save + s.assets - s.card - s.loan - s.taxDue) * s.share;
const sizeName = w => w >= 5e6 ? "National company" : w >= 2e6 ? "Regional company" : w >= 7e5 ? "Growing company" : w >= 2e5 ? "Solid workshop" : w >= 0 ? "Small workshop" : "In debt";
const unit5 = s => 5000 * s.k;
const GAME_MOVES = {
  card: { t: "Pay card debt", d: () => "Costs 2% a month", ok: s => s.card > 0 && s.cash > 0, go: s => { const a = Math.min(unit5(s), s.card, s.cash); s.card -= a; s.cash -= a; return "Paid " + rand(a) + " off the card. You save 2% of that every month."; } },
  loan: { t: "Pay extra on the loan", d: () => "Costs 1% a month", ok: s => s.loan > 0 && s.cash > 0, go: s => { const a = Math.min(unit5(s), s.loan, s.cash); s.loan -= a; s.cash -= a; return "Paid " + rand(a) + " off the loan. You save 1% of that every month."; } },
  save: { t: "Invest", d: s => rand(unit5(s)) + ", earns 0.6% a month", ok: s => s.cash >= unit5(s), go: s => { const a = unit5(s); s.save += a; s.cash -= a; return s.card > 0 ? "Invested " + rand(a) + " at 0.6% while your card costs 2%. You lose the difference." : "Invested " + rand(a) + ". It grows slowly and you can take it back when you need it."; } },
  take: { t: "Withdraw", d: s => rand(unit5(s)) + " from your investment", ok: s => s.save > 0, go: s => { const a = Math.min(unit5(s), s.save); s.save -= a; s.cash += a; return "Moved " + rand(a) + " back to cash."; } },
  machine: { t: "Buy equipment", d: s => rand(30000 * s.k) + ", " + Math.round(2 * step(s)) + " more jobs a month", ok: s => s.cash >= 30000 * s.k, go: s => { const a = 30000 * s.k, j = Math.round(2 * step(s)); s.cash -= a; s.capacity += j; s.machines++; s.assets += a / 2; s.fixed += 1200 * s.k; return s.demand >= s.capacity - 1 ? "You can now do " + s.capacity + " jobs a month. Upkeep adds " + rand(1200 * s.k) + " to fixed costs." : "You can now do " + s.capacity + " jobs a month, but only " + Math.floor(s.demand) + " customers are asking. Equipment earns nothing without demand."; } },
  market: { t: "Market the business", d: s => rand(unit5(s)) + ", about " + r1(step(s)) + " more jobs a month", ok: s => s.cash >= unit5(s), go: s => { s.cash -= unit5(s); s.demand += step(s) / (1 + (s.pushes || 0) * .35); s.pushes = (s.pushes || 0) + 1; return s.demand > s.capacity + 1 ? "Demand rose, but you are already full. Add capacity before more marketing." : "Customers now want about " + Math.floor(s.demand) + " jobs a month. Repeating it in the same month brings less each time."; } },
  borrow: { t: "Take a growth loan", d: s => rand(20000 * s.k) + " at 1% a month", ok: s => s.loan + 20000 * s.k <= 80000 * s.k, go: s => { s.loan += 20000 * s.k; s.cash += 20000 * s.k; return "Borrowed " + rand(20000 * s.k) + ". This makes sense only if you use it for something that earns more than 1% a month."; } }
};
function gameEndMonth(s) {
  const jobs = Math.max(0, Math.min(s.capacity, Math.floor(s.demand))), sales = jobs * s.price, L = [], got = s.owed + sales / 2;
  L.push([jobs + " jobs, cash received", got], ["Materials and labour", -jobs * s.cost], ["Rent, salaries and upkeep", -s.fixed]);
  s.cash += got - jobs * s.cost - s.fixed; s.owed = sales / 2; s.profit += sales - jobs * s.cost - s.fixed;
  if (s.loan > 0) { const due = Math.min(Math.max(3000, s.loan * .05), s.loan * (1 + G.loanRate)); s.profit -= s.loan * G.loanRate; s.loan = s.loan * (1 + G.loanRate) - due; if (s.loan < 1) s.loan = 0; s.cash -= due; L.push(["Loan instalment", -due]); }
  if (s.taxDue && s.total >= s.taxAt) { L.push(["Amounts you postponed are now due", -s.taxDue]); s.cash -= s.taxDue; s.taxDue = 0; }
  const ci = s.card * G.cardRate, si = s.save * G.saveRate; s.card += ci; s.save += si; s.profit += si - ci;
  if (ci) L.push(["Card interest, added to the debt", -ci]);
  if (si) L.push(["Investment growth", si]);
  let tip;
  if (s.cash < 0) {
    const b = Math.ceil(-s.cash / 1000) * 1000, fee = 1000 * s.k; s.card += b + fee; s.cash += b;
    tip = ["You ran out of cash, so " + rand(b) + " went onto the card with a " + rand(fee) + " fee. Keep a reserve before you spend on growth.", "cash-flow"];
  } else if (s.card > 0 && s.save > 0) tip = ["Your investment earns 0.6% while your card costs 2%. Paying the card is like earning a certain 2%.", "funding"];
  else if (s.card > 0) tip = ["Pay the most expensive debt first, while keeping enough cash for a bad month.", "funding"];
  else if (Math.floor(s.demand) > s.capacity) tip = ["You turned work away. Capacity is your bottleneck, so equipment would earn more than saving.", "process"];
  else if (s.capacity > Math.floor(s.demand)) tip = ["You had spare capacity. Demand is your bottleneck, so marketing would earn more than equipment.", "process"];
  else if (s.cash + s.save < 3 * s.fixed) tip = ["Expensive debt is gone. Now build a reserve of three months of fixed costs: " + rand(3 * s.fixed) + ".", "cash-flow"];
  else tip = ["Your reserve is healthy. Extra cash can go into growth, then the cheaper loan.", "npv"];
  s.jobs = jobs; s.pushes = 0; s.demand = Math.max(3, s.demand * .955);
  s.report = L; s.tip = tip; s.broke = s.card > cardLimit(s);
  s.phase = s.broke ? "end" : "report";
}
const yearGoals = s => [
  ["Card debt is fully paid", s.card < 1, "funding"],
  ["Reserve covers three months of fixed costs (" + rand(3 * s.fixed) + ")", s.cash + s.save >= 3 * s.fixed, "risk"],
  ["The year made a profit", s.profit > 0, "statements"],
  ["You grew to " + Math.round(7 * s.k) + " jobs a month or more", s.jobs >= Math.round(7 * s.k), "process"],
  ["You own more than a year ago (" + rand(s.start) + ")", gameWorth(s) > s.start, "npv"]
];
function nextYear(s, raise) {
  s.stars += yearGoals(s).filter(g => g[1]).length;
  const tax = Math.max(0, s.profit * .27); s.cash -= tax;
  s.price *= 1 + raise; s.demand *= raise === 0 ? 1.03 : raise < .08 ? .98 : .9;
  s.cost *= 1.05; s.fixed *= 1.06; s.year++; s.month = 1; s.total++; s.profit = 0; s.insured = false; s.assets *= .85;
  s.k = Math.max(1, Math.round(s.capacity / 5) / 1); s.start = Math.round(gameWorth(s)); pickEvent(s); s.phase = "event";
}

/* ---------- 2. shop owner ---------- */
const WEEKS = [["A normal week", 1], ["Month-end payday. People buy more", 1.4], ["Rain is forecast. Fewer people will walk past", .7], ["School holidays. Families are away", .8], ["A festival in the area", 1.6], ["The week before payday. Money is tight", .75], ["A new competitor is giving opening discounts", .8], ["A local radio host mentioned your shop", 1.3]];
const shopNew = () => { const s = { v: 1, week: 1, cash: 20000, shops: 1, base: 200, cost: 40, ref: 70, rent: 3500, stock: 0, order: 180, price: 70, hist: [], phase: "plan", best: 20000 }; s.wk = Math.floor(Math.random() * 2); return s; };
function shopWeek(s, luck = .85 + Math.random() * .3) {
  const want = Math.round(s.base * s.shops * WEEKS[s.wk][1] * luck * Math.pow(s.ref / s.price, 1.8)), have = s.stock + s.order, sold = Math.min(want, have), left = have - sold, spoil = Math.round(left * .3);
  const buy = s.order * s.cost, rent = s.rent * s.shops, before = s.cash;
  s.cash += sold * s.price - buy - rent; s.stock = left - spoil;
  const missed = want - sold, share = missed / Math.max(1, want);
  s.base = Math.max(80, s.base * (share > .15 ? .97 : s.base < 400 ? 1.006 : 1));
  s.last = { want, sold, missed, spoil, sales: sold * s.price, buy, rent, change: s.cash - before, price: s.price };
  s.hist = [{ w: s.week, price: s.price, want, sold, change: Math.round(s.cash - before) }, ...s.hist].slice(0, 6);
  s.tip = share > .15 ? ["You ran out. " + missed + " customers left without buying, which cost about " + rand(missed * (s.price - s.cost)) + " of profit and some goodwill.", "process"]
    : spoil > have * .12 ? ["Too much stock. " + spoil + " units spoiled, which cost " + rand(spoil * s.cost) + ". Order closer to what you expect to sell.", "cash-flow"]
    : s.price - s.cost < 18 ? ["You were busy, but each sale earned only " + rand(s.price - s.cost) + ". Try a slightly higher price and compare the profit.", "pricing"]
    : s.cash < before ? ["Sales did not cover rent and stock this week. Work out your break-even: rent ÷ (price − cost) = " + Math.ceil(rent / (s.price - s.cost)) + " units.", "break-even"]
    : ["A profitable week. Break-even was " + Math.ceil(rent / (s.price - s.cost)) + " units and you sold " + sold + ".", "break-even"];
  s.best = Math.max(s.best, Math.round(s.cash)); s.week++; s.wk = Math.floor(Math.random() * WEEKS.length);
  if (s.week % 13 === 0) { s.cost = Math.round(s.cost * 1.05); s.rent = Math.round(s.rent * 1.04); s.ref = Math.round(s.ref * 1.05); s.news = "Prices rose: each unit now costs you " + rand(s.cost) + " and rent is " + rand(s.rent) + " a shop. Customers expect prices to rise a little too."; } else s.news = "";
  s.phase = s.cash < -5000 ? "end" : "report";
}

/* ---------- 3. debt to start-up ---------- */
function debtNew(level) {
  const r = dice(level * 97 + Math.floor(Math.random() * 1e6)), inc = r.n(14, 20) * 1000 + level * 1500, live = near(inc * r.n(58, 66) / 100, 500);
  const pool = r.mix([["Store account", 24], ["Credit card", 21], ["Personal loan", 17], ["Vehicle loan", 12], ["Study loan", 10], ["Payday loan", 36]]).slice(0, Math.min(5, 2 + Math.ceil(level / 2)));
  const d = pool.map(([n, rate]) => { const b = r.n(3, 9) * 1000 + level * 1000; return { n, rate, b, min: near(b * .04, 50) + 100 }; });
  const s = { v: 1, level, month: 1, inc, live, debts: d, reserve: 0, fund: 0, side: 0, goal: 15000 + level * 5000, paid: 0, free: 0, phase: "month", say: "", ev: "" };
  debtPay(s, r); return s;
}
const debtTotal = s => s.debts.reduce((a, d) => a + d.b, 0);
const LIFE = [["Your phone screen cracked.", -900], ["A tyre burst.", -1600], ["A relative needs help.", -1200], ["You worked overtime.", 1500], ["The electricity bill was high.", -700], ["You sold things you no longer use.", 1100], ["A tooth needs treatment.", -1900], ["Nothing unusual happened.", 0], ["A quiet month.", 0], ["School costs.", -1400]];
function debtPay(s, r = Math) {
  let free = s.inc + s.side - s.live; const mins = s.debts.reduce((a, d) => a + Math.min(d.min, d.b), 0);
  for (const d of s.debts) d.b = Math.max(0, d.b - d.min);
  free -= mins; const [t, a] = LIFE[Math.floor((r.f ? r.f() : Math.random()) * LIFE.length)]; let note = t;
  if (a > 0) { free += a; note += " You have " + rand(a) + " extra."; }
  if (a < 0) { const c = -a, from = Math.min(s.reserve, c); s.reserve -= from; note += " It cost " + rand(c) + (from ? ", and your reserve paid " + rand(from) + "." : "."); free -= c - from; }
  if (free < 0) { const d = s.debts.reduce((x, y) => y.rate > x.rate ? y : x); d.b += -free; note += " You were short, so " + rand(-free) + " went onto the " + d.n.toLowerCase() + " at " + d.rate + "%. A reserve prevents this."; free = 0; }
  s.free = Math.round(free); s.ev = note;
}
function debtNext(s) {
  let i = 0; for (const d of s.debts) { const x = d.b * d.rate / 1200; d.b += x; i += x; }
  s.paid += i; s.reserve += s.free; s.free = 0; s.month++; s.reserve = Math.round(s.reserve);
  if (debtTotal(s) < 1 && s.fund >= s.goal && s.reserve >= s.live) { s.phase = "end"; return; }
  debtPay(s);
}

/* ---------- 4. analysis games ---------- */
const DRILLS = [
  { id: "even", t: "Break-even detective", d: "How much must you sell before you earn a profit?", m: ["breakeven", "discount"], look: ["chart", "red"] },
  { id: "opp", t: "Opportunity analyst", d: "Compare two ideas and choose which to test", m: ["opportunity", "channels"], look: ["bulb", ""] },
  { id: "deal", t: "Deal or no deal", d: "Tenders, machines, staff and bulk offers", m: ["tender", "npv", "hire", "stock"], look: ["brief", "orange"] },
  { id: "cash", t: "Cash-flow rescue", d: "Find the gap before the bank balance does", m: ["growthcash", "runway", "statement"], look: ["coin", "red"] },
  { id: "debt", t: "Debt or invest", d: "Interest, investors and the order of repayment", m: ["debts", "payorinvest", "investor"], look: ["card", "pink"] },
  { id: "unit", t: "One customer at a time", d: "What does each order or customer really earn?", m: ["delivery", "subscription", "bottleneck"], look: ["user", "orange"] },
  { id: "mix", t: "Mixed challenge", d: "Every topic, in any order", m: MODEL_KEYS, look: ["pad", ""] }
];
function drillQuestion(d, st) {
  const r = dice(st.seed), c = MODELS[r.pick(d.m)](r), max = st.lv >= 4 ? c.qs.length : Math.min(c.qs.length, st.lv);
  const k = r.n(0, st.lv >= 2 ? max : max - 1);           // the last value asks for the decision instead of a number
  return { c, q: k >= max ? null : c.qs[k], k };
}
function drillGame(id) {
  const d = DRILLS.find(x => x.id === id), all = store.get("drills", {}), st = all[id] ||= { lv: 1, streak: 0, best: 0, n: 0, ok: 0, seed: Math.floor(Math.random() * 1e9), run: 0 };
  const keep = () => store.set("drills", all), res = h("div", { role: "status" });
  const answer = (ok, given) => {
    st.n++; if (ok) { st.ok++; st.streak++; st.run++; } else { st.streak = 0; st.run = Math.max(-2, (st.run || 0) - 1); }
    st.best = Math.max(st.best, st.streak); st.done = { ok, given };
    if (st.run >= 3 && st.lv < 5) { st.lv++; st.run = 0; st.done.up = 1; } else if (st.run <= -2 && st.lv > 1) { st.lv--; st.run = 0; }
    keep(); render(true);
  };
  const next = () => { delete st.done; delete st.q; st.seed = Math.floor(Math.random() * 1e9); keep(); render(); scrollTo(0, 0); };
  // Level changes after an answer must not change the question on screen, so the shown level is stored with it.
  if (!st.done || !st.q) st.q = { lv: st.lv };
  const shown = drillQuestion(d, { ...st, lv: st.q.lv }), C = shown.c, Q = shown.q;
  const head = [back("#game", "Games"), h("h1", null, d.t), h("div", { class: "hero" }, h("span", { class: "top" }, "Correct in a row", h("span", { class: "pill" }, "Level " + st.lv + " of 5")), h("span", { class: "big" }, String(st.streak)), "Best " + st.best + ". Answered " + st.n + ", " + (st.n ? Math.round(100 * st.ok / st.n) : 0) + "% correct"),
    h("div", { class: "card" }, h("h3", null, C.t), C.brief.map(x => h("p", null, x)))];
  if (st.done) {
    const right = Q ? showNum(Q) : C.pick.opts[C.pick.right];
    return [...head, h("div", { class: "card lead" }, h("h3", null, st.done.ok ? "✓ Correct" : "✗ Not this time"), h("p", null, Q ? Q.q : C.pick.q), !st.done.ok && h("p", null, "You answered " + st.done.given + ". The answer is " + right + "."), h("p", null, Q ? Q.how + "." : C.pick.why),
      h("p", null, "Principle: ", h("a", { href: "#principles/" + C.links[0] }, lessons.find(x => x.id === C.links[0]).t)), st.done.up && h("p", null, h("strong", null, "Level up. You are now on level " + st.lv + "."))),
      h("button", { class: "btn wide", type: "button", onclick: next }, "Next question")];
  }
  keep();
  if (!Q) return [...head, h("h2", null, C.pick.q), C.pick.opts.map((o, i) => h("button", { class: "btn wide choice", type: "button", onclick: () => answer(i === C.pick.right, "“" + o + "”") }, o))];
  const inp = h("input", { inputmode: "text", autocomplete: "off", placeholder: Q.unit === "R" ? "e.g. R12,500" : "Your answer" });
  const go = () => { if (Number.isNaN(readNum(inp.value))) { res.textContent = "Type a number, such as 1250 or -300."; return; } answer(isRight(Q, inp.value), inp.value.trim()); };
  return [...head, h("form", { onsubmit: e => { e.preventDefault(); go(); } }, h("label", null, h("strong", null, Q.q + (Q.unit === "R" || !Q.unit ? "" : " (" + Q.unit + ")")), inp), res, h("button", { class: "btn wide", type: "submit" }, "Check my answer")), h("p", { class: "soft" }, "Use your phone's calculator. Small rounding differences are accepted. There is no time limit.")];
}

/* ---------- screens ---------- */
const MOVE_LOOK = { card: ["card", "red"], loan: ["build", ""], save: ["chart", "orange"], take: ["down", "pink"], machine: ["sliders", ""], market: ["flag", "red"], borrow: ["plus", "pink"] };
let gameSay = "";
const learnLink = id => h("p", null, "Principle: ", h("a", { href: "#principles/" + id }, lessons.find(x => x.id === id).t));
const stat = (n, v, bad) => h("div", null, h("span", { class: "soft" }, n), h("b", { class: bad ? "err" : "" }, v));
function game(id) {
  if (id === "money") return moneyGame();
  if (id === "shop") return shopGame();
  if (id === "start") return debtGame();
  if (DRILLS.some(d => d.id === id)) return drillGame(id);
  if (id) return null;
  const m = gameUpgrade(store.get("game", null)), s = store.get("shop", null), d = store.get("debtgame", null), a = store.get("drills", {}), n = Object.values(a).reduce((x, y) => x + y.n, 0), ok = Object.values(a).reduce((x, y) => x + y.ok, 0);
  return [h("h1", null, "Money games"), h("p", null, "None of these games ends. Your progress is saved, so you can stop at any time and carry on later."),
    h("div", { class: "hero" }, h("span", { class: "top" }, "Questions answered", h("span", { class: "pill" }, "Best year: " + store.get("gameBest", 0) + " of 5 goals")), h("span", { class: "big" }, String(n)), n ? Math.round(100 * ok / n) + "% correct" : "Start with any game below"),
    h("h2", null, "Run it yourself"), h("div", { class: "list" },
      row("#game/money", "The workshop", m ? "Year " + m.year + ", month " + m.month + ". Worth " + rand(gameWorth(m)) : "Pay debt, invest or grow? Build a company year after year", false, tile("build", "")),
      row("#game/shop", "Shop owner", s ? "Week " + s.week + ". Cash " + rand(s.cash) : "Set the price and order stock every week", false, tile("cart", "red")),
      row("#game/start", "Debt to start-up", d ? "Level " + d.level + ", month " + d.month : "Clear personal debt and save a start-up fund", false, tile("coin", "orange"))),
    h("h2", null, "Analyse it"), h("div", { class: "list" }, DRILLS.map(x => row("#game/" + x.id, x.t, a[x.id]?.n ? "Level " + a[x.id].lv + ", best run " + a[x.id].best : x.d, false, tile(...x.look)))),
    h("p", { class: "soft" }, "Interest rates and prices are simplified for learning. This is practice, not financial advice.")];
}
function moneyGame() {
  let s = gameUpgrade(store.get("game", null));
  const again = () => { store.set("game", s); render(true); }, top = () => { again(); scrollTo(0, 0); }, start = () => { s = gameNew(); gameSay = ""; top(); }, bk = back("#game", "Games");
  if (!s) return [bk, h("h1", null, "The workshop"), h("p", null, "You own a small workshop with R40,000 in cash and R90,000 of debt. There is no last month: keep building for as long as you like."),
    h("ul", null, ["Each month brings one business decision.", "Then you choose what to do with your cash: pay debt, invest, borrow, grow or keep it.", "Every 12 months you get a review with five goals, pay tax and set your new price.", "As you grow, the decisions and amounts grow too. The game stops only if card debt passes your limit."].map(x => h("li", null, x))),
    h("button", { class: "btn", type: "button", onclick: start }, "Start the game")];
  const w = gameWorth(s);
  const board = [h("div", { class: "hero" }, h("span", { class: "top" }, "Cash in the business", h("span", { class: "pill" }, sizeName(w))), h("span", { class: "big" }, rand(s.cash)), "Your share is worth " + rand(w), meter(s.month, 12)),
    h("div", { class: "card board" }, stat("Invested", rand(s.save)), stat("Card debt, 2%", rand(s.card), s.card > 0), stat("Loan, 1%", rand(s.loan)), stat("Card limit", rand(cardLimit(s))),
      stat("Customers want", Math.floor(s.demand) + " jobs"), stat("You can do", s.capacity + " jobs"), stat("Profit per job", rand(s.price - s.cost)), stat("Fixed costs", rand(s.fixed)), stat("Owed to you", rand(s.owed)), s.taxDue > 0 && stat("Postponed bills", rand(s.taxDue), true))];
  const quit = h("button", { class: "btn alt", type: "button", onclick: () => { if (confirm("Stop this game and start over?")) start(); } }, "Start over");
  if (s.phase === "end") return [bk, h("h1", null, "The bank closed the business"), h("p", null, "Card debt passed " + rand(cardLimit(s)) + ", so nobody would lend you more. You lasted " + s.total + " months and earned " + s.stars + " goals."), board,
    h("div", { class: "card lead" }, h("p", null, s.tip[0]), learnLink(s.tip[1])), h("button", { class: "btn", type: "button", onclick: start }, "Play again")];
  if (s.phase === "year") {
    const g = yearGoals(s), n = g.filter(x => x[1]).length, tax = Math.max(0, s.profit * .27); if (n > store.get("gameBest", 0)) store.set("gameBest", n);
    const go = v => () => { nextYear(s, v); gameSay = ""; top(); };
    return [bk, h("h1", null, "Year " + s.year + " review"), h("p", null, "You reached " + n + " of 5 goals. Profit for the year was " + rand(s.profit) + ", so company tax at 27% is " + rand(tax) + "."), board,
      h("div", { class: "list" }, g.map(([t, ok, l]) => h("a", { class: "row", href: "#principles/" + l }, h("b", null, (ok ? "✓ " : "✗ ") + t), !ok && h("span", { class: "soft" }, "Revise: " + lessons.find(x => x.id === l).t)))),
      h("h2", null, "Set your price for next year"), h("p", null, "Your costs will rise by about 5%. You charge " + rand(s.price) + " a job now."),
      [["Keep the price", 0], ["Raise it by 6%", .06], ["Raise it by 12%", .12]].map(([t, v]) => h("button", { class: "btn wide choice", type: "button", onclick: go(v) }, t)), quit];
  }
  const head = [bk, h("h1", null, "Year " + s.year + ", month " + s.month), board];
  if (s.phase === "event") { const e = eventOf(s);
    return [head, h("div", { class: "card lead" }, h("h3", null, e.t), h("p", null, e.text)), e.opts.map(([t, f]) => h("button", { class: "btn wide choice", type: "button", onclick: () => { gameSay = ""; s.msg = f(s); s.lesson = e.lesson; s.phase = "money"; again(); } }, t)), quit]; }
  if (s.phase === "money") return [head, h("div", { class: "card lead" }, h("p", null, s.msg), learnLink(s.lesson)),
    s.cash < 0 && h("p", { class: "err" }, "Your cash is below zero. If this month's income does not cover it, the gap goes onto the card."),
    h("h2", null, "What will you do with your cash?"), h("p", { class: "soft" }, "Tap as many times as you like. Cash you keep is your safety for next month."),
    h("div", { class: "moves" }, Object.entries(GAME_MOVES).map(([k, m]) => h("button", { type: "button", disabled: !m.ok(s), onclick: () => { gameSay = m.go(s); again(); } }, tile(...MOVE_LOOK[k]), h("b", null, m.t), h("span", { class: "d" }, m.d(s))))),
    h("p", { role: "status" }, gameSay), h("button", { class: "btn wide", type: "button", onclick: () => { gameSay = ""; gameEndMonth(s); top(); } }, "End the month"), quit];
  return [head, h("h2", null, "What happened"), h("div", { class: "list" }, s.report.map(([t, v]) => h("div", { class: "row split" }, h("span", null, t), h("b", null, rand(v))))), h("div", { class: "card lead" }, h("p", null, s.tip[0]), learnLink(s.tip[1])),
    h("button", { class: "btn wide", type: "button", onclick: () => { if (s.month >= 12) s.phase = "year"; else { s.month++; s.total++; pickEvent(s); s.phase = "event"; } top(); } }, s.month >= 12 ? "See your year review" : "Go to month " + (s.month + 1))];
}
function stepper(label, value, dec, inc, dDis, iDis) {
  return h("div", { class: "card stepper" }, h("span", null, label, h("b", null, value)), h("button", { class: "round", type: "button", "aria-label": "Less: " + label, disabled: dDis, onclick: dec }, "−"), h("button", { class: "round", type: "button", "aria-label": "More: " + label, disabled: iDis, onclick: inc }, "+"));
}
function shopGame() {
  let s = store.get("shop", null); const again = () => { store.set("shop", s); render(true); }, start = () => { s = shopNew(); again(); scrollTo(0, 0); }, bk = back("#game", "Games");
  if (!s) return [bk, h("h1", null, "Shop owner"), h("p", null, "You sell one popular product. Every week you choose the price and how much stock to order. The game goes on for as long as your cash does."),
    h("ul", null, ["A higher price earns more per sale but sells less.", "Too little stock loses customers. Of the stock you do not sell, 30% spoils.", "Read the week's news, look at your past weeks and find the pattern.", "With enough cash you can open more shops."].map(x => h("li", null, x))), h("button", { class: "btn", type: "button", onclick: start }, "Open the shop")];
  const open = 60000 * s.shops, board = [h("div", { class: "hero" }, h("span", { class: "top" }, "Cash", h("span", { class: "pill" }, s.shops + (s.shops === 1 ? " shop" : " shops"))), h("span", { class: "big" }, rand(s.cash)), "Best so far " + rand(s.best))];
  const hist = s.hist.length > 0 && [h("h2", null, "Your last weeks"), h("div", { class: "card scroll" }, h("table", null, h("tr", null, ["Week", "Price", "Wanted", "Sold", "Cash"].map(x => h("th", null, x))), s.hist.map(x => h("tr", null, [x.w, rand(x.price), x.want, x.sold, rand(x.change)].map(y => h("td", null, String(y)))))))];
  if (s.phase === "end") return [bk, h("h1", null, "The shop has closed"), h("p", null, "You ran out of cash after " + (s.week - 1) + " weeks."), board, h("div", { class: "card lead" }, h("p", null, s.tip[0]), learnLink(s.tip[1])), hist, h("button", { class: "btn", type: "button", onclick: start }, "Try again")];
  if (s.phase === "report") { const L = s.last;
    return [bk, h("h1", null, "Week " + (s.week - 1) + " result"), board, h("div", { class: "list" }, [["Customers who wanted it", L.want], ["Sold", L.sold], ["Sales", rand(L.sales)], ["Stock bought", rand(-L.buy)], ["Rent and wages", rand(-L.rent)], ["Change in cash", rand(L.change)], ["Stock carried over", s.stock + " units"]].map(([t, v]) => h("div", { class: "row split" }, h("span", null, t), h("b", null, String(v))))),
      h("div", { class: "card lead" }, h("p", null, s.tip[0]), learnLink(s.tip[1])), s.news && h("div", { class: "card warn" }, s.news), h("button", { class: "btn wide", type: "button", onclick: () => { s.phase = "plan"; again(); scrollTo(0, 0); } }, "Plan week " + s.week)]; }
  const big = 10 * s.shops, need = Math.ceil(s.rent * s.shops / Math.max(1, s.price - s.cost));
  return [bk, h("h1", null, "Week " + s.week), board, h("div", { class: "card lead" }, h("h3", null, "This week"), h("p", null, WEEKS[s.wk][0] + ".")),
    stepper("Price for each unit", rand(s.price), () => { s.price -= 2; again(); }, () => { s.price += 2; again(); }, s.price <= s.cost + 2, s.price >= s.ref * 2),
    stepper("Stock to order", s.order + " units", () => { s.order = Math.max(0, s.order - big); again(); }, () => { s.order += big; again(); }, s.order <= 0, s.order * s.cost > Math.max(s.cash, 0) + 2000),
    h("div", { class: "card board" }, stat("Cost of each unit", rand(s.cost)), stat("Profit on each sale", rand(s.price - s.cost)), stat("Rent and wages", rand(s.rent * s.shops)), stat("Break-even sales", need + " units"), stat("Already in stock", s.stock + " units"), stat("This order costs", rand(s.order * s.cost))),
    h("button", { class: "btn wide", type: "button", onclick: () => { shopWeek(s); again(); scrollTo(0, 0); } }, "Open for the week"),
    h("button", { class: "btn wide alt", type: "button", disabled: s.cash < open * 1.5, onclick: () => { if (!confirm("Open another shop for " + rand(open) + "? Rent and demand will both rise.")) return; s.cash -= open; s.shops++; s.order = Math.round(s.order * s.shops / (s.shops - 1) / 10) * 10; again(); } }, "Open another shop for " + rand(open)), s.cash < open * 1.5 && h("p", { class: "soft" }, "Available once you have " + rand(open * 1.5) + " in cash, so that a reserve is left."), hist,
    h("button", { class: "btn alt", type: "button", onclick: () => { if (confirm("Close this shop and start over?")) start(); } }, "Start over")];
}
function debtGame() {
  let s = store.get("debtgame", null); const again = () => { store.set("debtgame", s); render(true); }, start = l => { s = debtNew(l); gameSay = ""; again(); scrollTo(0, 0); }, bk = back("#game", "Games");
  if (!s) return [bk, h("h1", null, "Debt to start-up"), h("p", null, "You earn a salary, you owe money, and you want to start a business. Each level is harder than the last, and there is always a next one."),
    h("ul", null, ["Each month your salary pays for living costs and minimum payments.", "You decide what to do with the rest: debt, reserve, start-up fund or a side business.", "Finish a level by clearing all debt, holding one month of living costs in reserve and filling the start-up fund."].map(x => h("li", null, x))), h("button", { class: "btn", type: "button", onclick: () => start(1) }, "Start level 1")];
  const tot = debtTotal(s), hi = s.debts.filter(d => d.b > 0).sort((a, b) => b.rate - a.rate)[0];
  const board = [h("div", { class: "hero" }, h("span", { class: "top" }, "Free money this month", h("span", { class: "pill" }, "Level " + s.level + ", month " + s.month)), h("span", { class: "big" }, rand(s.free)), "Debt left " + rand(tot)),
    h("div", { class: "card board" }, stat("Salary", rand(s.inc)), stat("Side income", rand(s.side)), stat("Living costs", rand(s.live)), stat("Interest paid so far", rand(s.paid)), stat("Reserve, goal " + rand(s.live), rand(s.reserve)), stat("Fund, goal " + rand(s.goal), rand(s.fund)))];
  if (s.phase === "end") { const b = store.get("debtbest", {}), better = !b[s.level] || s.month < b[s.level]; if (better) { b[s.level] = s.month; store.set("debtbest", b); }
    return [bk, h("h1", null, "Level " + s.level + " complete"), h("p", null, "Debt-free, protected and ready to start in " + s.month + " months. Interest cost you " + rand(s.paid) + "."), h("p", null, "Your best for this level is " + b[s.level] + " months. Paying the highest rate first usually costs the least interest, and an early side income shortens everything."), learnLink("funding"),
      h("button", { class: "btn", type: "button", onclick: () => start(s.level + 1) }, "Go to level " + (s.level + 1)), h("button", { class: "btn alt", type: "button", onclick: () => start(s.level) }, "Play this level again")]; }
  const put = (a, f, say) => () => { const x = Math.min(1000, s.free, a); if (x <= 0) return; s.free -= x; f(x); gameSay = say(x); again(); }, sideCost = 3000;
  return [bk, h("h1", null, "Month " + s.month), board, h("div", { class: "card lead" }, h("p", null, s.ev)), h("h2", null, "Where should the free money go?"), h("p", { class: "soft" }, "Each tap moves up to R1,000. Anything left goes into your reserve."),
    h("div", { class: "moves" }, s.debts.map(d => h("button", { type: "button", disabled: d.b < 1 || s.free <= 0, onclick: put(d.b, x => { d.b -= x; if (d.b < 1) d.b = 0; }, x => "Paid " + rand(x) + " off the " + d.n.toLowerCase() + ", which saves " + rand(x * d.rate / 100) + " a year." + (hi && hi !== d && hi.rate > d.rate ? " The " + hi.n.toLowerCase() + " costs more, at " + hi.rate + "%." : "")) }, tile("card", d.rate >= 20 ? "red" : "pink"), h("b", null, d.n + ", " + d.rate + "%"), h("span", { class: "d" }, d.b < 1 ? "Paid in full" : rand(d.b) + " left"))),
      h("button", { type: "button", disabled: s.free <= 0, onclick: put(1e9, x => { s.fund += x; }, x => "Added " + rand(x) + " to the start-up fund." + (hi && hi.rate > 15 ? " Meanwhile the " + hi.n.toLowerCase() + " costs " + hi.rate + "%." : "")) }, tile("flag", ""), h("b", null, "Start-up fund"), h("span", { class: "d" }, rand(Math.max(0, s.goal - s.fund)) + " to go")),
      h("button", { type: "button", disabled: s.free + s.reserve < sideCost || s.side >= 4800, onclick: () => { const a = Math.min(s.free, sideCost); s.free -= a; s.reserve -= sideCost - a; s.side += 600; gameSay = "You spent " + rand(sideCost) + " on a small side business that adds about R600 a month. It pays back in five months."; again(); } }, tile("bulb", "orange"), h("b", null, "Grow a side business"), h("span", { class: "d" }, "R3,000, adds R600 a month"))),
    h("p", { role: "status" }, gameSay), h("button", { class: "btn wide", type: "button", onclick: () => { gameSay = ""; debtNext(s); again(); scrollTo(0, 0); } }, "End the month"), h("button", { class: "btn alt", type: "button", onclick: () => { if (confirm("Start this level again?")) start(s.level); } }, "Restart level")];
}

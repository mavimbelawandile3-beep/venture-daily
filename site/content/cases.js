/* Endless business cases. Each model below builds a new case from a number (the seed), so the same number
   always gives the same case. The analysis games and the Business problems tab both use these models.
   Case fields: qs = calculations (easy to hard), pick = the decision, rubric = [point, words that show it]. */
const rand = n => (Math.round(n) < 0 ? "-R" : "R") + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+$)/g, ",");
function dice(seed) {
  let a = (seed * 2654435761) >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f();
  return { f, n: (lo, hi, step = 1) => lo + step * Math.floor(f() * (Math.floor((hi - lo) / step + 1e-9) + 1)), pick: l => l[Math.floor(f() * l.length)],
    mix: l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; },
    until(make) { for (let i = 0; i < 500; i++) { const x = make(); if (x) return x; } throw new Error("No valid case found"); } };
}
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
const near = (x, step) => Math.round(x / step) * step;
const ENG = "Engineering & construction", TECH = "Software & technology", TRADE = "Trade, retail & services", LEAD = "Leadership";
/* what is sold, unit name, sector, price range, variable cost share */
const GOODS = [["steel gates", "gate", ENG, 2400, 5200, 100], ["roof inspections", "inspection", ENG, 900, 2200, 50], ["concrete blocks by the pallet", "pallet", ENG, 600, 1100, 20], ["house plans", "set of plans", ENG, 5000, 12000, 250],
  ["website packages", "website", TECH, 3500, 9000, 250], ["laptop repairs", "repair", TECH, 450, 1200, 25], ["spreadsheet tools", "tool", TECH, 800, 2400, 50],
  ["school uniforms", "uniform", TRADE, 280, 620, 10], ["catered lunches", "lunch", TRADE, 70, 140, 5], ["sneakers", "pair", TRADE, 550, 1300, 25], ["furniture sets", "set", TRADE, 3200, 7800, 100], ["car services", "service", TRADE, 900, 2400, 50]];
const low = n => /^(Google|Facebook)/.test(n) ? n : n.toLowerCase();
const PLACES = ["Soweto", "Polokwane", "Durban", "Gqeberha", "Mbombela", "Bloemfontein", "Khayelitsha", "Rustenburg", "Tembisa", "East London", "Kimberley", "Pietermaritzburg"];

const MODELS = {
breakeven(r) {
  const [what, unit, sector, lo, hi, st] = r.pick(GOODS), p = r.n(lo, hi, st), v = near(p * r.n(45, 70) / 100, 5), c = p - v;
  const be0 = r.n(20, 90), f = near(be0 * c, 500), be = Math.ceil(f / c), kind = r.n(0, 2);
  const u = kind === 0 ? Math.floor(be * r.n(75, 92) / 100) : kind === 1 ? Math.ceil(be * r.n(105, 115) / 100) : Math.ceil(be * r.n(145, 190) / 100), T = near(f * r.n(30, 60) / 100, 1000);
  const safe = r1((u - be) / u * 100);
  return { t: "How safe are the sales of " + what + "?", sector, links: ["break-even", "statements", "pricing"], brief: ["A business in " + r.pick(PLACES) + " sells " + what + " at " + rand(p) + " each. Every " + unit + " costs " + rand(v) + " to make and deliver. Fixed costs are " + rand(f) + " a month, and it sells " + u + " a month.", "The owner wants to know how safe the business is, and what it takes to earn " + rand(T) + " a month."],
    qs: [{ q: "Contribution from one " + unit, unit: "R", a: c, how: rand(p) + " − " + rand(v) + " = " + rand(c) }, { q: "Break-even sales a month, in whole units", unit: "units", a: be, tol: 1, how: rand(f) + " ÷ " + rand(c) + " = " + r1(f / c) + ", so " + be + " units" },
      { q: "Profit or loss a month now (use a minus sign for a loss)", unit: "R", a: u * c - f, how: u + " × " + rand(c) + " − " + rand(f) + " = " + rand(u * c - f) }, { q: "Units needed to earn " + rand(T) + " a month", unit: "units", a: Math.ceil((f + T) / c), tol: 1, how: "(" + rand(f) + " + " + rand(T) + ") ÷ " + rand(c) + " = " + Math.ceil((f + T) / c) + " units" }],
    pick: { q: "How would you describe the position?", opts: ["Loss-making: sales are below break-even", "Fragile: sales are above break-even by less than 20% of sales", "Healthy: sales could fall by more than 20% before a loss"], right: kind, why: "Margin of safety is (sales − break-even) ÷ sales, which is " + safe + "% here." },
    rubric: [["You looked at fixed costs, such as sharing space or renegotiating rent", "fixed|rent|overhead|shar(e|ing) "], ["You looked at price or the cost of each unit, not only volume", "price|margin|supplier|cost per|material|contribution"], ["You named a way to win more sales", "market|custom|sales|referr|advert|contract"], ["You set a number to watch or a date to review", "week|month|track|target|measure|review"]] };
},
discount(r) {
  return r.until(() => {
    const [what, unit, sector, lo, hi, st] = r.pick(GOODS), p = r.n(lo, hi, st), v = near(p * r.n(50, 72) / 100, 5), u = r.n(40, 240, 10), cut = r.pick([5, 8, 10, 12, 15]);
    const p1 = r2(p * (1 - cut / 100)), c0 = p - v, c1 = r2(p1 - v), need = Math.ceil(u * c0 / c1), extra = (u * c0 / c1 / u - 1) * 100, X = r.pick([10, 15, 20, 30, 40, 50, 60, 80]);
    if (c1 < p * 0.08 || Math.abs(X - extra) < 6 || extra > 150) return null;
    const ok = X > extra;
    return { t: "Should you cut the price of " + what + "?", sector, links: ["pricing", "break-even", "negotiation"], brief: ["You sell " + u + " " + what + " a month at " + rand(p) + ". Each " + unit + " costs you " + rand(v) + ". A competitor has opened nearby, and your partner wants to cut the price by " + cut + "%.", "From a small trial, your best estimate is that the cut would raise the number sold by " + X + "%."],
      qs: [{ q: "Contribution from one " + unit + " now", unit: "R", a: c0, how: rand(p) + " − " + rand(v) + " = " + rand(c0) }, { q: "Contribution after the cut", unit: "R", a: c1, tol: 1.5, how: "New price " + rand(p1) + " − " + rand(v) + " = " + rand(c1) },
        { q: "Units a month needed to earn the same total contribution", unit: "units", a: need, tol: Math.max(2, need * .02), how: u + " × " + rand(c0) + " ÷ " + rand(c1) + " = about " + need }, { q: "Extra volume needed, as a percentage", unit: "%", a: r1(extra), tol: 1.5, how: need + " is about " + r1(extra) + "% more than " + u }],
      pick: { q: "What do you do?", opts: ["Cut the price", "Hold the price and compete in another way"], right: ok ? 0 : 1, why: "The cut needs about " + r1(extra) + "% more volume, and you expect " + X + "%. " + (ok ? "It pays, as long as you have the capacity and the competitor does not cut again." : "You would work harder and earn less.") },
      rubric: [["You offered value other than a lower price", "service|quality|bundle|deliver|guarantee|faster|warranty|value|package"], ["You thought about how the competitor will react", "competitor|rival|price war|respond|match"], ["You checked whether you can handle more volume", "capacity|staff|time|stock|handle|cash"], ["You suggested a small test with a pass mark", "test|trial|pilot|week|month"]] };
  });
},
growthcash(r) {
  const S = r.n(120, 600, 20) * 1000, share = r.n(60, 80, 5), g = r.pick([25, 40, 50, 60, 75]), m = r.pick([1, 2, 3]), ex = S * g / 100, cost = ex * share / 100, need = cost * m, enough = r.f() < .4;
  const B = near(need * (enough ? r.n(170, 230) : r.n(25, 60)) / 100, 1000), short = Math.max(0, need - B), sector = r.pick([ENG, TRADE, ENG]);
  return { t: "A big order that " + (enough ? "you may be able to fund" : "could empty the bank"), sector, links: ["cash-flow", "negotiation", "statements"], brief: ["A " + (sector === ENG ? "fabrication workshop" : "wholesaler") + " in " + r.pick(PLACES) + " sells " + rand(S) + " a month. The cost of sales is " + share + "% of sales and is paid straight away. Customers pay " + m * 30 + " days after delivery.", "A new customer would raise sales by " + g + "% on the same terms. There is " + rand(B) + " in the bank."],
    qs: [{ q: "Extra sales a month", unit: "R", a: ex, how: rand(S) + " × " + g + "% = " + rand(ex) }, { q: "Extra cost of sales a month", unit: "R", a: cost, how: rand(ex) + " × " + share + "% = " + rand(cost) }, { q: "Cash tied up before the first payment arrives", unit: "R", a: need, how: rand(cost) + " × " + m + (m === 1 ? " month" : " months") + " = " + rand(need) }, { q: "Shortfall after using all the cash in the bank (0 if none)", unit: "R", a: short, how: short ? rand(need) + " − " + rand(B) + " = " + rand(short) : rand(B) + " covers " + rand(need) + ", so there is no shortfall" }],
    pick: { q: "What do you recommend?", opts: ["Accept on the current terms", "Accept only with a deposit, faster payment or supplier credit", "Refuse, because growth is always risky"], right: enough ? 0 : 1, why: enough ? "The bank balance covers the gap and leaves " + rand(B - need) + ". A deposit would still be worth asking for." : "The work is profitable, but wages would stop before the customer pays. Changing the terms fixes the cause." },
    rubric: [["You separated profit from cash", "cash|profit"], ["You proposed a deposit, shorter terms or supplier credit", "deposit|upfront|terms|30 day|credit|invoice"], ["You saw the risk of relying on one customer or of late payment", "late|rely|depend|one customer|default|risk"], ["You suggested phasing the work or setting a limit", "phase|stage|limit|start small|gradual|part"]] };
},
runway(r) {
  return r.until(() => {
    const cost = r.n(60, 180, 5) * 1000, inc = near(cost * r.n(45, 75) / 100, 1000), burn = cost - inc, C = near(burn * r.n(30, 75) / 10, 1000), cut = near(burn * r.n(20, 45) / 100, 1000), debt = near(burn * r.n(80, 190) / 100, 1000), mk = near(burn * r.n(40, 90) / 100, 1000), s = near(burn * r.n(25, 60) / 100, 1000);
    const m = [C / (burn - cut), (C + debt) / burn, (C - mk) / (burn - s)], best = m.indexOf(Math.max(...m)), srt = [...m].sort((a, b) => b - a);
    if (srt[0] - srt[1] < .5) return null;
    return { t: "How long can the start-up last?", sector: TECH, links: ["cash-flow", "funding", "decisions"], brief: ["A software start-up has " + rand(C) + " in the bank. It spends " + rand(cost) + " a month and receives " + rand(inc) + " a month.", "Three ideas are on the table. A: cut costs by " + rand(cut) + " a month. B: collect overdue invoices of " + rand(debt) + ", once. C: spend " + rand(mk) + " now on a campaign that adds " + rand(s) + " a month."],
      qs: [{ q: "Cash burned each month", unit: "R", a: burn, how: rand(cost) + " − " + rand(inc) + " = " + rand(burn) }, { q: "Runway now, in months", unit: "months", a: r1(C / burn), tol: .15, how: rand(C) + " ÷ " + rand(burn) + " = " + r1(C / burn) }, { q: "Runway with idea A, in months", unit: "months", a: r1(m[0]), tol: .2, how: rand(C) + " ÷ " + rand(burn - cut) + " = " + r1(m[0]) }, { q: "Runway with idea C, in months", unit: "months", a: r1(m[2]), tol: .2, how: "(" + rand(C) + " − " + rand(mk) + ") ÷ (" + rand(burn) + " − " + rand(s) + ") = " + r1(m[2]) }],
      pick: { q: "Which single idea adds the most time?", opts: ["A: cut costs", "B: collect overdue invoices", "C: run the campaign"], right: best, why: "Runway becomes " + r1(m[0]) + " months with A, " + r1(m[1]) + " with B and " + r1(m[2]) + " with C." },
      rubric: [["You combined ideas instead of choosing only one", "both|combine|all three|also|as well|together"], ["You compared how certain each idea is", "certain|risk|uncertain|guarantee|sure|might|may"], ["You said when to start raising money or selling more", "raise|fund|investor|before|month"], ["You planned to talk honestly to the team or customers", "team|staff|tell|honest|customer|communicat"]] };
  });
},
tender(r) {
  return r.until(() => {
    const K = r.n(400, 2400, 50) * 1000, B = near(K * r.n(114, 125) / 100, 1000), V = near(K * r.n(101, 116) / 100, 1000), p1 = r.pick([20, 25, 30, 40]), i1 = near(K * r.n(4, 9) / 100, 1000), p2 = r.pick([30, 40, 50]), i2 = near(K * r.n(2, 6) / 100, 1000), risk = (p1 * i1 + p2 * i2) / 100, left = V - K - risk, pc = left / V * 100;
    if (V >= B || (pc > 2 && pc < 6)) return null;
    const ok = pc >= 6, job = r.pick(["school hall roof", "pedestrian bridge", "clinic extension", "stormwater repair", "steel walkway", "retaining wall"]);
    return { t: "The bid for a " + job, sector: ENG, links: ["tenders", "risk", "decisions"], brief: ["Your estimated cost for a " + job + " is " + rand(K) + " and you planned to bid " + rand(B) + ". Published results show that similar jobs have been won at about " + rand(V) + ".", "Two risks are not in your estimate: a " + p1 + "% chance of delay costing " + rand(i1) + ", and a " + p2 + "% chance that materials rise by " + rand(i2) + "."],
      qs: [{ q: "Margin in rand at your planned price", unit: "R", a: B - K, how: rand(B) + " − " + rand(K) + " = " + rand(B - K) }, { q: "Margin at your planned price, as a percentage of the price", unit: "%", a: r1((B - K) / B * 100), tol: .3, how: rand(B - K) + " ÷ " + rand(B) + " = " + r1((B - K) / B * 100) + "%" }, { q: "Expected cost of the two risks", unit: "R", a: risk, how: p1 + "% × " + rand(i1) + " + " + p2 + "% × " + rand(i2) + " = " + rand(risk) }, { q: "Expected profit at " + rand(V) + " after the risks", unit: "R", a: left, how: rand(V) + " − " + rand(K) + " − " + rand(risk) + " = " + rand(left) }],
      pick: { q: "Your minimum is 6% expected profit after risk. What do you do?", opts: ["Lower the bid to about " + rand(V), "Keep a higher price and accept that you may lose"], right: ok ? 0 : 1, why: "At the lower price, expected profit after risk is " + r1(pc) + "% of the price. " + (ok ? "That clears your minimum." : "That is below your minimum, so winning would hurt you.") },
      rubric: [["You set a walk-away price with a reason", "walk|minimum|lowest|below|limit"], ["You reduced a risk instead of only pricing it", "fixed quote|quote|supplier|programme|plan|insur|subcontract|reduce"], ["You thought about cash: retention, payment time or funding", "cash|retention|payment|fund|pay"], ["You checked compliance documents, not only price", "document|complian|cidb|tax|csd|requirement|experience"]] };
  });
},
npv(r) {
  return r.until(() => {
    const I = r.n(40, 300, 10) * 1000, n = r.n(3, 6), rate = r.pick([12, 15, 18, 20]), af = Math.round((1 - Math.pow(1 + rate / 100, -n)) / (rate / 100) * 1000) / 1000, a = near(I / af * r.n(80, 135) / 100, 1000), pv = a * af, N = pv - I;
    if (Math.abs(N) < I * .06) return null;
    const thing = r.pick([["a laser cutter", ENG], ["a delivery bakkie", TRADE], ["a plotter and scanner", ENG], ["a cold room", TRADE], ["a server and software upgrade", TECH], ["a block-making machine", ENG]]);
    return { t: "Is " + thing[0] + " worth buying?", sector: thing[1], links: ["npv", "business-case", "decisions"], brief: ["You can buy " + thing[0] + " for " + rand(I) + ". It should add " + rand(a) + " of net cash a year for " + n + " years and then be worth nothing.", "Your required return is " + rate + "% a year. The present value of R1 a year for " + n + " years at " + rate + "% is " + af + "."],
      qs: [{ q: "Payback period, in years", unit: "years", a: r1(I / a), tol: .15, how: rand(I) + " ÷ " + rand(a) + " = " + r1(I / a) }, { q: "Total cash received over its life", unit: "R", a: a * n, how: rand(a) + " × " + n + " = " + rand(a * n) }, { q: "Present value of that cash", unit: "R", a: pv, how: rand(a) + " × " + af + " = " + rand(pv) }, { q: "Net present value (use a minus sign if negative)", unit: "R", a: N, tol: Math.max(I * .005, Math.abs(N) * .02), how: rand(pv) + " − " + rand(I) + " = " + rand(N) }],
      pick: { q: "On these numbers, what do you recommend?", opts: ["Buy it", "Do not buy it at this price"], right: N > 0 ? 0 : 1, why: "NPV is " + rand(N) + ", so the purchase earns " + (N > 0 ? "more" : "less") + " than your required " + rate + "%." },
      rubric: [["You questioned the forecast, or tested a lower one", "forecast|estimate|assum|lower|if sales|demand|sensitiv"], ["You offered a cheaper way first, such as renting or outsourcing", "rent|hire|outsourc|lease|second-hand|used|negotiat"], ["You checked the effect on cash in the bank", "cash|bank|reserve|afford|loan"], ["You included running costs or resale value", "maintenance|running|power|fuel|training|resale|operator|insur"]] };
  });
},
subscription(r) {
  return r.until(() => {
    const p = r.n(150, 900, 50), gm = r.pick([60, 70, 75, 80, 85]), ch = r.pick([2, 2.5, 4, 5, 8, 10]), gp = p * gm / 100, life = 100 / ch, ltv = gp * life, cac = near(ltv / (r.n(12, 60) / 10), 50), k = ltv / cac;
    if (k > 2.6 && k < 3.4) return null;
    const what = r.pick(["a payroll app", "a planning tool for contractors", "an online tutoring service", "a booking system for salons", "a stock app for spaza shops"]);
    return { t: "Is " + what + " ready to grow?", sector: TECH, links: ["unit-economics", "marketing", "test-demand"], brief: ["A start-up sells " + what + " for " + rand(p) + " a month at a " + gm + "% gross margin. Each month " + ch + "% of customers leave. Winning a customer costs " + rand(cac) + ".", "The founder wants to double the advertising budget."],
      qs: [{ q: "Gross profit from one customer each month", unit: "R", a: gp, how: rand(p) + " × " + gm + "% = " + rand(gp) }, { q: "Average customer lifetime, in months", unit: "months", a: r1(life), tol: .3, how: "1 ÷ " + ch + "% = " + r1(life) }, { q: "Lifetime value of one customer", unit: "R", a: ltv, how: rand(gp) + " × " + r1(life) + " = " + rand(ltv) }, { q: "Lifetime value divided by the cost of winning a customer", unit: "times", a: r1(k), tol: .15, how: rand(ltv) + " ÷ " + rand(cac) + " = " + r1(k) }],
      pick: { q: "What should the founder do first?", opts: ["Spend more on advertising", "Fix churn, price or acquisition cost before spending more"], right: k >= 3 ? 0 : 1, why: "The ratio is " + r1(k) + ". A common rule of thumb is at least 3. " + (k >= 3 ? "Each customer pays back well, so growth adds value." : "Growth would add customers who barely pay for themselves.") },
      rubric: [["You looked for the reason customers leave", "why|leave|churn|exit|ask|interview|feedback"], ["You suggested a cheaper way to win customers", "referr|partner|word of mouth|content|associat|cheaper|organic"], ["You tested price or annual plans", "price|annual|yearly|plan|upsell|tier"], ["You watched the cash needed before customers pay back", "payback|cash|months to|recover"]] };
  });
},
delivery(r) {
  return r.until(() => {
    const O = r.n(150, 600, 10), cm = r.n(10, 25), drv = r.n(18, 45), fee = 2, sup = r.n(2, 8), com = O * cm / 100, c = r2(com - drv - O * fee / 100 - sup), N = r.n(800, 6000, 100), F = r.n(20, 90, 5) * 1000, D = r.n(12, 30);
    if (Math.abs(c) < 3 || c > 30 || c + D < 6) return null;
    const be = Math.ceil(F / (c + D)), good = r.pick(["grocery", "medicine", "hot food", "hardware", "pet food"]);
    return { t: "The " + good + " delivery service", sector: TECH, links: ["unit-economics", "break-even", "test-demand"], brief: ["A " + good + " delivery service earns " + cm + "% commission on an average order of " + rand(O) + ". For each order it pays the driver " + rand(drv) + ", card fees of " + fee + "% and " + rand(sup) + " for support. It handles " + N.toLocaleString("en-US") + " orders a month and has fixed costs of " + rand(F) + ".", "An adviser says it should advertise, because scale will solve everything."],
      qs: [{ q: "Commission from one order", unit: "R", a: com, tol: .6, how: rand(O) + " × " + cm + "% = R" + r2(com) }, { q: "Contribution from one order (use a minus sign for a loss)", unit: "R", a: c, tol: .6, how: "R" + r2(com) + " − " + drv + " − " + r2(O * fee / 100) + " − " + sup + " = " + (c < 0 ? "-R" : "R") + Math.abs(c) }, { q: "Profit or loss this month", unit: "R", a: N * c - F, tol: Math.max(N * .06, Math.abs(N * c - F) * .02), how: N + " × " + c + " − " + rand(F) + " = " + rand(N * c - F) }, { q: "Orders needed to break even if a R" + D + " delivery fee is added", unit: "orders", a: be, tol: Math.max(3, be * .03), how: rand(F) + " ÷ (" + c + " + " + D + ") = " + be }],
      pick: { q: "Is the adviser right?", opts: ["Yes. More orders move it towards profit", "No. Every extra order adds to the loss"], right: c > 0 ? 0 : 1, why: c > 0 ? "Each order adds R" + c + ", so volume helps, provided that the advertising costs less than it brings in." : "Each order loses R" + Math.abs(c) + ". Fix the order first, then grow." },
      rubric: [["You improved the single order: fee, basket size or driver cost", "fee|basket|minimum|batch|driver|larger order|per order"], ["You considered that customers may leave if a fee is added", "customer|leave|lose|demand|sensitive"], ["You proposed a test in one area, with a pass mark", "test|trial|pilot|one area|week"], ["You compared the cost of advertising with what it brings", "advert|acquisition|marketing|cost per"]] };
  });
},
bottleneck(r) {
  return r.until(() => {
    const steps = r.pick([["Cutting", "Assembly", "Painting", "Packing"], ["Design", "Welding", "Coating", "Delivery"], ["Preparing", "Cooking", "Plating", "Serving"], ["Testing", "Repair", "Checking", "Billing"]]), cap = steps.map(() => r.n(6, 30)), mn = Math.min(...cap), i = cap.indexOf(mn), srt = [...cap].sort((a, b) => a - b), dem = mn + r.n(2, 9), add = r.n(3, 10), con = r.n(60, 700, 10), days = 21, after = Math.min(dem, mn + add, srt[1]), gain = (after - mn) * con * days;
    if (srt[1] <= mn + 1 || after <= mn) return null;
    const cost = near(gain * r.n(15, 90) / 10, 1000), wrong = r.pick(steps.filter((_, k) => k !== i));
    return { t: "Where is the hold-up?", sector: TRADE, links: ["process", "business-case", "npv"], brief: ["Work passes through four steps. Daily capacity is " + steps.map((s, k) => s.toLowerCase() + " " + cap[k]).join(", ") + ". Customers want " + dem + " a day. Each finished unit contributes " + rand(con) + ", and you work " + days + " days a month.", "The manager wants to spend " + rand(cost) + " on " + wrong.toLowerCase() + ". For the same money you could add " + add + " a day to any one step."],
      qs: [{ q: "Units finished each day now", unit: "units", a: mn, tol: 0, how: "The slowest step sets the pace: " + steps[i].toLowerCase() + " at " + mn }, { q: "Units a day after improving the slowest step", unit: "units", a: after, tol: 0, how: "The lowest of the improved step (" + (mn + add) + "), the next slowest step (" + srt[1] + ") and demand (" + dem + ") is " + after }, { q: "Extra contribution each month", unit: "R", a: gain, how: (after - mn) + " × " + rand(con) + " × " + days + " = " + rand(gain) }, { q: "Payback, in months", unit: "months", a: r1(cost / gain), tol: .15, how: rand(cost) + " ÷ " + rand(gain) + " = " + r1(cost / gain) }],
      pick: { q: "Where should the money go?", opts: steps, right: i, why: steps[i] + " can do only " + mn + " a day. Improving any other step just builds a pile in front of it." },
      rubric: [["You tried low-cost fixes first, such as shifts, breaks or preparation", "shift|overtime|break|prepar|schedul|train|free|cheap|outsourc"], ["You named what will limit output next", "next|demand|then|becomes"], ["You checked that customers will buy the extra units", "demand|customer|sell|order"], ["You explained the reasoning to the manager respectfully", "manager|explain|show|discuss|together"]] };
  });
},
hire(r) {
  return r.until(() => {
    const W = r.n(9, 28) * 1000, J = r.n(400, 1600, 50), m = near(J * r.n(10, 40) / 100, 10), be = Math.ceil(W / (J - m)), n = Math.round(be * r.n(50, 170) / 100);
    if (Math.abs(n / be - 1) < .15 || n < 5) return null;
    const k = r.pick([["installations", ENG], ["drawings", ENG], ["deliveries", TRADE], ["bookkeeping files", TRADE], ["support tickets", TECH]]), out = n * J, inn = W + n * m;
    return { t: "Employ someone or outsource " + k[0] + "?", sector: k[1], links: ["hiring", "break-even", "risk"], brief: ["You need about " + n + " " + k[0] + " done each month. A freelancer charges " + rand(J) + " each. An employee would cost " + rand(W) + " a month in total, plus " + rand(m) + " of materials for each one, and has time for all of them.", "Work has been steady for four months."],
      qs: [{ q: "Monthly cost of outsourcing", unit: "R", a: out, how: n + " × " + rand(J) + " = " + rand(out) }, { q: "Monthly cost of employing", unit: "R", a: inn, how: rand(W) + " + " + n + " × " + rand(m) + " = " + rand(inn) }, { q: "Number a month at which both cost the same (round up)", unit: k[0], a: be, tol: 1, how: rand(W) + " ÷ (" + rand(J) + " − " + rand(m) + ") = " + be }],
      pick: { q: "On cost alone, which is better at today's volume?", opts: ["Employ", "Outsource"], right: inn < out ? 0 : 1, why: "Employing costs " + rand(inn) + " and outsourcing costs " + rand(out) + ". The switch point is " + be + " a month." },
      rubric: [["You saw that a salary is fixed even when work drops", "fixed|drop|quiet|slow|commit|falls"], ["You considered quality, control or skills", "quality|control|skill|train|knowledge|reliab"], ["You used a trial, a contract period or part-time work", "trial|probation|part-time|contract|temporary|month"], ["You included legal duties such as UIF, leave or fair dismissal", "uif|leave|labour|contract|legal|paye|dismiss"]] };
  });
},
debts(r) {
  return r.until(() => {
    const names = r.mix(["Credit card", "Store account", "Equipment loan", "Bank overdraft", "Vehicle loan"]).slice(0, 3), bal = names.map(() => r.n(12, 90) * 1000), rt = r.mix([9, 11, 13, 16, 19, 22, 25]).slice(0, 3), X = r.n(5, 12) * 1000, hi = rt.indexOf(Math.max(...rt)), lo = rt.indexOf(Math.min(...rt));
    if (bal[hi] <= X || bal[hi] === Math.max(...bal)) return null;
    const mi = names.reduce((a, _, i) => a + bal[i] * rt[i] / 1200, 0);
    return { t: "Which debt goes first?", sector: r.pick([TRADE, ENG]), links: ["funding", "cash-flow", "decisions"], brief: ["A small business owes: " + names.map((n, i) => n.toLowerCase() + " " + rand(bal[i]) + " at " + rt[i] + "% a year").join("; ") + ". All minimum payments are up to date.", "It has a safe reserve and " + rand(X) + " of spare cash. A savings account pays 7% a year."],
      qs: [{ q: "Interest this month on the " + names[0].toLowerCase(), unit: "R", a: bal[0] * rt[0] / 1200, how: rand(bal[0]) + " × " + rt[0] + "% ÷ 12 = " + rand(bal[0] * rt[0] / 1200) }, { q: "Interest this month on all three debts", unit: "R", a: mi, how: "Add balance × rate ÷ 12 for each debt = " + rand(mi) }, { q: "Interest saved in a year by paying " + rand(X) + " off the most expensive debt", unit: "R", a: X * rt[hi] / 100, how: rand(X) + " × " + rt[hi] + "% = " + rand(X * rt[hi] / 100) }, { q: "How much more is that than the savings account would earn?", unit: "R", a: X * (rt[hi] - 7) / 100, how: rand(X) + " × (" + rt[hi] + "% − 7%) = " + rand(X * (rt[hi] - 7) / 100) }],
      pick: { q: "Where should the spare cash go?", opts: [...names.map(n => "Pay the " + n.toLowerCase()), "Put it in savings"], right: hi, why: "The " + names[hi].toLowerCase() + " costs " + rt[hi] + "%, the highest rate. The size of a debt does not decide its cost. The rate does." },
      rubric: [["You kept paying the minimum on the other debts", "minimum|other debts|keep paying|up to date"], ["You kept a cash reserve", "reserve|emergency|buffer|cash"], ["You planned to roll each payment into the next debt", "next|roll|then|after"], ["You stopped the cause of the debt, not only the balance", "cause|stop|spend|budget|avoid|cut"]] };
  });
},
payorinvest(r) {
  const X = r.n(10, 80, 5) * 1000, d = r.pick([10, 12, 14, 18, 21, 24]), e = r.pick([6, 7, 8, 16, 20, 28].filter(x => Math.abs(x - d) >= 3)), res = r.f() < .35 ? 0 : r.pick([3, 4]), right = res === 0 ? 2 : e > d ? 1 : 0;
  const what = r.pick(["a second set of tools", "a market stall", "better packaging", "a solar kit that cuts the power bill", "stock for a proven product"]);
  return { t: "Pay the debt or invest?", sector: r.pick([TRADE, ENG, TECH]), links: ["funding", "npv", "risk"], brief: ["A business has " + rand(X) + " of spare cash and a loan at " + d + "% a year. It could pay down the loan, or invest in " + what + ", which should return " + e + "% a year after costs. Both are for one year.", res ? "It also has a separate reserve worth " + res + " months of costs." : "It has no reserve. This cash is all it has, and it equals about one month of costs."],
    qs: [{ q: "Interest saved in a year by paying the loan", unit: "R", a: X * d / 100, how: rand(X) + " × " + d + "% = " + rand(X * d / 100) }, { q: "Return in a year from the investment", unit: "R", a: X * e / 100, how: rand(X) + " × " + e + "% = " + rand(X * e / 100) }, { q: "Difference between the two", unit: "R", a: X * Math.abs(d - e) / 100, how: rand(X * Math.max(d, e) / 100) + " − " + rand(X * Math.min(d, e) / 100) + " = " + rand(X * Math.abs(d - e) / 100) }],
    pick: { q: "What do you do first?", opts: ["Pay down the loan", "Make the investment", "Hold the cash as a reserve"], right, why: res === 0 ? "With no reserve, one bad month forces you to borrow at a worse rate. Safety comes first, then the better return." : (right ? "The investment should earn " + e + "% against a cost of " + d + "%. Remember that the saving is certain and the return is not." : "Paying the loan is a certain " + d + "%, which beats an uncertain " + e + "%.") },
    rubric: [["You compared a certain saving with an uncertain return", "certain|risk|uncertain|guarantee|sure"], ["You checked the reserve before deciding", "reserve|emergency|buffer|month"], ["You considered splitting the money or starting small", "split|half|part|both|small"], ["You asked for evidence behind the expected return", "evidence|test|proof|forecast|assum|estimate|proven"]] };
},
investor(r) {
  return r.until(() => {
    const M = r.n(100, 900, 50) * 1000, q = r.pick([10, 15, 20, 25, 30, 40]), rate = r.pick([12, 14, 16, 18]), P = r.n(80, 1500, 20) * 1000, share = P * q / 100, int = M * rate / 100;
    if (Math.abs(share - int) < .25 * Math.max(share, int)) return null;
    return { t: "Take an investor or a loan?", sector: r.pick([TECH, TRADE, ENG]), links: ["funding", "negotiation", "business-case"], brief: ["You need " + rand(M) + " to expand. An investor offers it for " + q + "% of the company. A lender offers the same amount at " + rate + "% a year, paying interest only in the first year.", "After the expansion you expect a yearly profit of " + rand(P) + " before funding costs, if it goes to plan. All profit is paid out."],
      qs: [{ q: "Value the investor is placing on the whole company, after the investment", unit: "R", a: M / q * 100, how: rand(M) + " ÷ " + q + "% = " + rand(M / q * 100) }, { q: "Investor's share of a year's profit", unit: "R", a: share, how: rand(P) + " × " + q + "% = " + rand(share) }, { q: "Interest on the loan for a year", unit: "R", a: int, how: rand(M) + " × " + rate + "% = " + rand(int) }, { q: "Profit left for you after interest", unit: "R", a: P - int, how: rand(P) + " − " + rand(int) + " = " + rand(P - int) }],
      pick: { q: "If the plan works, which costs you less in that year?", opts: ["The investor", "The loan"], right: share < int ? 0 : 1, why: "The investor costs " + rand(share) + " and the loan costs " + rand(int) + ". The loan must also be repaid, even if the plan fails. The investor shares the loss, but owns part of every future year." },
      rubric: [["You saw that a loan must be repaid even if sales disappoint", "repay|must pay|even if|disappoint|fail"], ["You considered control and decisions, not only money", "control|decision|vote|say|ownership"], ["You considered what the investor brings besides cash", "experience|network|contact|advice|skill|mentor"], ["You questioned the valuation, or planned to negotiate", "valu|negotiat|counter|offer"]] };
  });
},
stock(r) {
  const s = r.n(40, 300, 10), c = r.n(40, 400, 10), months = r.pick([2.5, 3, 4, 5]), units = Math.round(s * months), d = r.pick([3, 4, 11, 14]), order = s * 6 * c, pay = order * (1 - d / 100), enough = r.f() < .6, cash = near(pay * (enough ? 2.2 : .8), 1000), ok = d > 6 && enough;
  return { t: "A bulk discount from the supplier", sector: TRADE, links: ["cash-flow", "process", "decisions"], brief: ["A shop sells " + s + " units a month of one product, which costs " + rand(c) + " each. It is holding " + units + " units. There is " + rand(cash) + " in the bank.", "The supplier offers " + d + "% off if the shop buys six months of stock at once. Holding stock costs 1% of its value a month in space, damage and tied-up money."],
    qs: [{ q: "Value of the stock on hand", unit: "R", a: units * c, how: units + " × " + rand(c) + " = " + rand(units * c) }, { q: "Months of sales on hand", unit: "months", a: r1(units / s), tol: .1, how: units + " ÷ " + s + " = " + r1(units / s) }, { q: "Cash released by cutting stock to one month", unit: "R", a: (units - s) * c, how: "(" + units + " − " + s + ") × " + rand(c) + " = " + rand((units - s) * c) }, { q: "Price of the six-month order after the discount", unit: "R", a: pay, how: s * 6 + " × " + rand(c) + " − " + d + "% = " + rand(pay) }],
    pick: { q: "Do you take the offer?", opts: ["Yes, buy six months of stock", "No, or ask for the discount with smaller deliveries"], right: ok ? 0 : 1, why: !enough ? "The order costs more than all the cash in the bank, so the discount could stop the business." : ok ? "The discount of " + d + "% is well above the holding cost, which is about 3% because on average you hold half the order for six months. The cash is available too." : "The " + d + "% saving barely covers the holding cost of about 3%, and it ties up cash." },
    rubric: [["You compared the discount with the cost of holding stock", "holding|storage|tied|space|cost of"], ["You considered that the product might stop selling or expire", "expire|damage|obsolete|stop selling|slow|demand|fashion"], ["You negotiated smaller deliveries or later payment", "negotiat|deliver|instal|terms|split|smaller"], ["You protected cash for wages and rent", "cash|reserve|wage|rent"]] };
},
channels(r) {
  return r.until(() => {
    const nm = r.mix(["Facebook adverts", "Flyers", "Market stall", "Referral rewards", "Google adverts", "Radio slot"]).slice(0, 3), sp = nm.map(() => r.n(15, 90, 5) * 100), cu = nm.map(() => r.n(4, 40)), gp = nm.map(() => r.n(200, 900, 50)), roi = nm.map((_, i) => cu[i] * gp[i] / sp[i]), b = roi.indexOf(Math.max(...roi)), srt = [...roi].sort((x, y) => y - x);
    const cac = nm.map((_, i) => sp[i] / cu[i]); if (srt[0] < srt[1] * 1.25 || srt[0] < 1.2 || srt[0] > 8) return null;
    return { t: "Where should the marketing money go?", sector: TRADE, links: ["marketing", "unit-economics", "test-demand"], brief: ["Last month a small business tested three ways to find customers. " + nm.map((n, i) => n + ": " + rand(sp[i]) + " spent, " + cu[i] + " new customers, each worth " + rand(gp[i]) + " of contribution").join(". ") + ".", "Next month's budget is " + rand(sp.reduce((a, x) => a + x, 0)) + "."],
      qs: [{ q: "Cost of winning one customer through " + low(nm[0]), unit: "R", a: cac[0], tol: Math.max(1, cac[0] * .02), how: rand(sp[0]) + " ÷ " + cu[0] + " = " + rand(cac[0]) }, { q: "Total contribution from " + low(nm[1]), unit: "R", a: cu[1] * gp[1], how: cu[1] + " × " + rand(gp[1]) + " = " + rand(cu[1] * gp[1]) }, { q: "Contribution earned for each R1 spent on " + low(nm[b]), unit: "R", a: r2(roi[b]), tol: .06, how: rand(cu[b] * gp[b]) + " ÷ " + rand(sp[b]) + " = R" + r2(roi[b]) }],
      pick: { q: "Which one gets more money next month?", opts: nm, right: b, why: "For each R1 spent: " + nm.map((n, i) => low(n) + " returned R" + r2(roi[i])).join(", ") + "." },
      rubric: [["You raised spending in steps and kept measuring", "step|gradual|increase|measure|track|again"], ["You noted that one month is a small sample", "one month|small|sample|luck|season|more data"], ["You compared customer value, not only the number of customers", "value|worth|contribution|quality|repeat"], ["You stopped or fixed the weakest one", "stop|drop|weak|fix|improve|cut"]] };
  });
},
opportunity(r) {
  return r.until(() => {
    const L = r.mix([["Mobile car wash", TRADE], ["Drone roof surveys", ENG], ["School lunch supply", TRADE], ["3D drawing service", ENG], ["Phone repair kiosk", TECH], ["Paving crew", ENG], ["Online bookkeeping", TECH], ["Water tank cleaning", TRADE]]).slice(0, 2), cap = r.n(4, 10) * 10000;
    const o = L.map(() => ({ s: r.n(15, 120, 5) * 1000, u: r.n(8, 60), c: r.n(150, 900, 50), f: r.n(2, 12) * 1000 })), pr = o.map(x => x.u * x.c - x.f), pb = o.map((x, i) => x.s / pr[i]);
    if (pr.some(p => p < 1500 || p > 30000) || pb.some(p => p > 40)) return null;
    const can = o.map(x => x.s <= cap), right = !can[0] && !can[1] ? 2 : !can[1] ? 0 : !can[0] ? 1 : pb[0] < pb[1] ? 0 : 1;
    if (can[0] && can[1] && Math.abs(pb[0] - pb[1]) < 1.5) return null;
    const line = i => L[i][0] + " needs " + rand(o[i].s) + " to start. You expect " + o[i].u + " jobs a month at " + rand(o[i].c) + " contribution each, with fixed costs of " + rand(o[i].f) + " a month.";
    return { t: L[0][0] + " or " + L[1][0].toLowerCase() + "?", sector: L[0][1], links: ["opportunity-score", "break-even", "business-case"], brief: [line(0), line(1), "You have " + rand(cap) + " in savings and do not want to borrow."],
      qs: [{ q: "Monthly profit from " + L[0][0].toLowerCase(), unit: "R", a: pr[0], how: o[0].u + " × " + rand(o[0].c) + " − " + rand(o[0].f) + " = " + rand(pr[0]) }, { q: "Monthly profit from " + L[1][0].toLowerCase(), unit: "R", a: pr[1], how: o[1].u + " × " + rand(o[1].c) + " − " + rand(o[1].f) + " = " + rand(pr[1]) }, { q: "Break-even jobs a month for " + L[0][0].toLowerCase(), unit: "jobs", a: Math.ceil(o[0].f / o[0].c), tol: 1, how: rand(o[0].f) + " ÷ " + rand(o[0].c) + " = " + Math.ceil(o[0].f / o[0].c) }, { q: "Payback for " + L[1][0].toLowerCase() + ", in months", unit: "months", a: r1(pb[1]), tol: .2, how: rand(o[1].s) + " ÷ " + rand(pr[1]) + " = " + r1(pb[1]) }],
      pick: { q: "Which would you test first?", opts: [L[0][0], L[1][0], "Neither at this size: both cost more than your savings"], right, why: right === 2 ? "Both need more than " + rand(cap) + ". Look for a smaller version, such as hiring the equipment first." : (can[0] && can[1] ? "Both are affordable, and payback is " + r1(pb[0]) + " months against " + r1(pb[1]) + "." : "Only this one fits within your savings of " + rand(cap) + ".") },
      rubric: [["You planned a cheap test before spending the full amount", "test|trial|pilot|pre-sell|rent|hire first|small"], ["You questioned the expected number of jobs", "assum|estimate|expect|demand|realistic|how many"], ["You considered your own skills, contacts or advantage", "skill|experience|contact|advantage|know|licen"], ["You kept some savings in reserve", "reserve|buffer|keep|savings|emergency"]] };
  });
},
statement(r) {
  const S = r.n(12, 60) * 100000, bad = r.n(0, 3), gm = bad === 1 ? r.n(18, 25) : r.n(38, 48), oh = bad === 3 ? gm - r.n(1, 5) : r.n(10, 17), dd = bad === 0 ? r.n(75, 110) : r.n(18, 32), sd = bad === 2 ? r.n(95, 150) : r.n(18, 36);
  const cogs = S * (100 - gm) / 100, O = S * oh / 100, deb = near(S * dd / 365, 1000), sto = near(cogs * sd / 365, 1000), np = S - cogs - O, opts = ["Customers pay too slowly", "Gross margin is too low", "Too much money sits in stock", "Overheads are too high"];
  return { t: "Read the statements: what is wrong?", sector: TRADE, links: ["statements", "cash-flow", "kpis"], brief: ["Yearly figures. Sales " + rand(S) + ". Cost of sales " + rand(cogs) + ". Overheads " + rand(O) + ". Customers owe " + rand(deb) + ". Stock is " + rand(sto) + ".", "Similar businesses have a gross margin of at least 35%, overheads up to 20% of sales, customers who pay within 35 days and up to 40 days of stock."],
    qs: [{ q: "Gross margin", unit: "%", a: gm, tol: .5, how: "(" + rand(S) + " − " + rand(cogs) + ") ÷ " + rand(S) + " = " + gm + "%" }, { q: "Profit after overheads", unit: "R", a: np, how: rand(S) + " − " + rand(cogs) + " − " + rand(O) + " = " + rand(np) }, { q: "Days customers take to pay", unit: "days", a: r1(deb / S * 365), tol: 1.2, how: rand(deb) + " ÷ " + rand(S) + " × 365 = " + r1(deb / S * 365) }, { q: "Days of stock", unit: "days", a: r1(sto / cogs * 365), tol: 1.5, how: rand(sto) + " ÷ " + rand(cogs) + " × 365 = " + r1(sto / cogs * 365) }],
    pick: { q: "Which problem would you fix first?", opts, right: bad, why: "Against the norms: gross margin " + gm + "%, overheads " + oh + "% of sales, customers " + r1(deb / S * 365) + " days, stock " + r1(sto / cogs * 365) + " days. Only one is far outside." },
    rubric: [["You proposed a specific action for the main problem", "phone|invoice|price|supplier|sell|clear|renegotiat|reduce|deposit|terms"], ["You estimated what the fix is worth in rand", "r ?\\d"], ["You compared with a norm or an earlier year", "norm|similar|last year|industry|compare|average"], ["You asked for more information before deciding", "ask|check|find out|which customer|which product|information|detail"]] };
},
people(r) {
  const n = r.pick(["Thabo", "Lerato", "Naledi", "Johan", "Aisha", "Sizwe", "Priya", "Kagiso", "Megan", "Bongani"]), left = r.n(1, 4), sal = r.n(9, 26) * 1000, mth = r.pick([2, 3, 4]), team = r.n(5, 14), saves = r.n(3, 9) * 1000;
  const x = r.pick([["skips the safety checks to finish sooner", "Two near misses were reported this month", "safety"], ["mocks colleagues who ask questions", "People have stopped raising problems", "respect"], ["promises customers dates that the team cannot meet", "Overtime has doubled and customers complain", "promises"], ["hides mistakes until the last day", "One client found an error before you did", "honesty"], ["arrives late on most days", "Others start work without the information they need", "reliability"]]);
  const cost = left * sal * mth, right = 1;
  return { t: "The strong performer with a problem", sector: LEAD, links: ["leading", "hiring", "ethics"], brief: ["You lead a team of " + team + ". " + n + " is the most productive person and saves you about " + rand(saves) + " a month in overtime, but " + x[0] + ". " + x[1] + ".", left + (left === 1 ? " good person has" : " good people have") + " resigned this year and mentioned it. Each earned " + rand(sal) + " a month. Replacing one costs about " + mth + " months of salary in recruitment and lost work."],
    qs: [{ q: "Cost of the resignations", unit: "R", a: cost, how: left + " × " + mth + " × " + rand(sal) + " = " + rand(cost) }, { q: "Overtime saved in a year by " + n, unit: "R", a: saves * 12, how: rand(saves) + " × 12 = " + rand(saves * 12) }, { q: "Saving minus the cost of resignations (use a minus sign if negative)", unit: "R", a: saves * 12 - cost, how: rand(saves * 12) + " − " + rand(cost) + " = " + rand(saves * 12 - cost) }],
    pick: { q: "What is the best first step?", opts: ["Wait until the busy period is over", "Speak in private this week, with specific examples", "Send the whole team an email about standards", "Dismiss " + n + " today"], right, why: "A prompt, private and specific talk is fair and gives a chance to change. Waiting teaches the team that " + x[2] + " is optional. A group email avoids the person, and dismissal without a fair process is unlawful." },
    rubric: [["You described behaviour and its effect, not personality", "behav|example|effect|when you|impact|specific|noticed"], ["You planned to listen first", "listen|ask|their side|why|hear|understand"], ["You agreed on a clear standard and a review date", "standard|review|week|date|expect|agree"], ["You planned for the case where nothing changes", "warning|process|document|if nothing|disciplin|consequence"]] };
}
};
const MODEL_KEYS = Object.keys(MODELS);
/* Case number -> model. Every block of cases uses each model once, in a new order. */
function makeCase(no) {
  const size = MODEL_KEYS.length, block = Math.floor((no - 1) / size), key = dice(block + 7001).mix(MODEL_KEYS)[(no - 1) % size];
  const c = MODELS[key](dice(no * 31 + 5));
  if (key === "people") { const best = c.pick.opts[c.pick.right]; c.pick.opts = dice(no + 99).mix(c.pick.opts); c.pick.right = c.pick.opts.indexOf(best); }   // the best answer must not always sit in the same place
  return { ...c, id: "case-" + no, no, key };
}
const showNum = q => q.unit === "R" ? (Number.isInteger(r2(q.a)) || Math.abs(q.a) >= 1000 ? rand(q.a) : (q.a < 0 ? "-R" : "R") + Math.abs(r2(q.a))) : q.unit === "%" ? r1(q.a) + "%" : r1(q.a) + " " + q.unit;
/* Accepts R1,250 / 1 250 / 1250,50 / -300 / 1.2 million / 45k */
function readNum(s) {
  let t = String(s).toLowerCase().replace(/[−–]/g, "-").replace(/r|%|\s/g, ""), k = 1;
  if (/million|mil|m$/.test(t)) k = 1e6; else if (/k$|thousand/.test(t)) k = 1e3;
  t = t.replace(/[a-z]/g, "").replace(/,(?=\d{3}(\D|$))/g, "").replace(",", ".");
  return /^-?\d*\.?\d+$/.test(t) ? Number(t) * k : NaN;
}
const isRight = (q, s) => Math.abs(readNum(s) - q.a) <= (q.tol ?? Math.max(1, Math.abs(q.a) * .02)) + 1e-9;

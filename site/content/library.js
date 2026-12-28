const VIDEOS = [
{ name: "Finding and testing ideas", items: [
{ id: "Th8JoIan4dg", title: "How to Get and Evaluate Startup Ideas", by: "Y Combinator", len: "32:22" },
{ id: "z1iF1c8w5Lg", title: "How To Talk To Users", by: "Y Combinator", len: "17:31" },
{ id: "_FBivfgOvuE", title: "How to Get Your First 10 Customers", by: "Y Combinator", len: "13:47" },
{ id: "Stc0beAxavY", title: "Clay Christensen: The Jobs to be Done Theory", by: "HubSpot Marketing", len: "7:10" },
{ id: "bNpx7gpSqbY", title: "The single biggest reason why start-ups succeed", by: "Bill Gross, TED", len: "6:41" }] },
{ name: "Business analysis and strategy", items: [
{ id: "I_6AVRGLXGA", title: "How to Perform a SWOT Analysis", by: "OnStrategy", len: "7:03" },
{ id: "mR9eICQJLXA", title: "Starbucks SWOT Analysis", by: "365 Financial Analyst", len: "3:36" },
{ id: "mYF2_FBCvXw", title: "The Five Competitive Forces That Shape Strategy", by: "Harvard Business Review", len: "13:12" },
{ id: "QoAOzMTLP5s", title: "Business Model Canvas Explained", by: "Strategyzer", len: "2:20" },
{ id: "UQP5MmCAQ3Y", title: "How to Write a Business Case", by: "ProjectManager", len: "5:06" }] },
{ name: "Finance", items: [
{ id: "Fi1wkUczuyk", title: "Financial statements: all the basics", by: "Accounting Stuff", len: "9:06" },
{ id: "9kKlZQGEOto", title: "How businesses manage money: cash flow explained", by: "Practical Wisdom", len: "12:05" },
{ id: "r8BIz5I-aDc", title: "Break even analysis", by: "The Finance Storyteller", len: "3:35" },
{ id: "oWZbWzAyHAE", title: "Startup Business Models and Pricing", by: "Y Combinator", len: "32:44" }] },
{ name: "Risk, leadership and negotiation", items: [
{ id: "kXkVV7PFWgE", title: "Risk Management Basics", by: "Grow with Google", len: "29:44" },
{ id: "qp0HIF3SfI4", title: "How Great Leaders Inspire Action", by: "Simon Sinek, TED", len: "18:35" },
{ id: "aUYSDEYdmzw", title: "What it takes to be a great leader", by: "Roselinde Torres, TED", len: "9:20" },
{ id: "MXFpOWDAhvM", title: "Negotiation: Getting What You Want", by: "Stanford Graduate School of Business", len: "24:35" }] },
{ name: "Starting in South Africa", items: [
{ id: "DpXucifoElI", title: "Company Registration on BizPortal", by: "BizPortal", len: "3:41" },
{ id: "XaA5xVeoeKw", title: "Applying the Register of Contractors in Construction Procurement", by: "cidb South Africa", len: "6:18" },
{ id: "gNfCeDjE9xI", title: "Be patient to start small while thinking big", by: "Vusi Thembekwayo, SABC News", len: "13:32" },
{ id: "TQZ6QtmM8tU", title: "How I Built a Business Empire with Only R2000", by: "The Conversation Capital", len: "53:10" }] }
];

const FUNDING = [
{ t: "NYDA Grant Programme", what: "Grants for youth-owned businesses, with a lifetime maximum of R200,000 for most applicants. It includes business management training and a pitch.", who: "South African citizens and residents aged 18 to 35. Business turnover up to R750,000 a year.", note: "NYDA says to apply at least 3 months before you turn 35. Some guides say 9 months, so do not leave it late. Checked on the NYDA site, December 2026.", url: "https://www.nyda.gov.za/Products-Services/NYDA-Grant-Programme.html" },
{ t: "SEDFA Youth Challenge Fund", what: "A mix of grant and loan for youth-owned businesses. Guides report up to R2 million for start-ups. SEDFA replaced SEDA and SEFA.", who: "Owners aged 18 to 35, registered with CIPC and active in the business.", note: "The loan part must be repaid. In December 2026 it was unclear whether it was taking applications, so ask SEDFA first.", url: "https://www.onesedfa.org.za/en-za/funding/youth-fund" },
{ t: "SAB Foundation Tholoana Enterprise Programme", what: "An 18-month programme with mentoring and business support. Applications open once a year. The last intake was reported as September to October.", who: "Businesses at least 51% black-owned that have traded for two years or more.", note: "Closed in December 2026. You can ask to be told when it opens. A good target for your third year.", url: "https://www.sabfoundation.co.za/tholoana-enterprise-programme" },
{ t: "Technology Innovation Agency", what: "Government support for developing new technology into products.", who: "Technology innovators. Many calls run through universities and partners.", note: "No open call was confirmed in December 2026. Check the site for current ones.", url: "https://www.tia.org.za/" },
{ t: "Industrial Development Corporation", what: "Finance for industrial businesses, usually at a larger scale than a first start-up.", who: "Companies with a strong plan in manufacturing and other industrial sectors.", note: "Worth knowing for later growth.", url: "https://www.idc.co.za/" }
];

const IDEAS = [
{ t: "Tender and compliance support for small contractors", sector: "Engineering & construction", cost: "R10,000 to R25,000", why: "Many small contractors lose bids because of missing documents. You check requirements, assemble the bid and track expiry dates.", test: "Offer three contractors a fixed-price bid check this month.", risk: "Clients who pay only if they win. Charge for the work, not the result." },
{ t: "Drawing, detailing and 3D modelling service", sector: "Engineering & construction", cost: "R20,000 to R60,000", why: "Small engineering firms and fabricators have peaks they cannot staff. You need a good computer, licensed software and a quality checklist.", test: "Ask ten firms who handles their overflow and what it costs them.", risk: "Liability for design. Keep to drafting unless a registered professional signs, and respect your employer's contract." },
{ t: "Solar and battery site assessments", sector: "Engineering & construction", cost: "R15,000 to R50,000", why: "Installers need roof checks, load studies and layouts before they quote.", test: "Offer five paid assessments to two installers.", risk: "Roof and electrical work need qualified, registered people." },
{ t: "Small templates and automation tools", sector: "Software & technology", cost: "R10,000 to R40,000", why: "Industries still run on spreadsheets. A tool that saves an hour a day for one trade can be sold many times.", test: "Automate one task for one paying client before you build a product.", risk: "Building for months without a customer. Support time also adds up." },
{ t: "Digital setup for local businesses", sector: "Software & technology", cost: "R10,000 to R20,000", why: "Many shops need a business profile on Google Maps, WhatsApp ordering, card payments and a simple website.", test: "Set up two shops on your street at a fixed price and measure new enquiries.", risk: "Once-off jobs. Add a monthly support plan." },
{ t: "AI assistance for small firms", sector: "Software & technology", cost: "R10,000 to R30,000", why: "Owners hear about AI but lack time to apply it to quotes, reports and customer replies.", test: "Run one paid half-day workshop for a business association.", risk: "Mistakes and private data. Keep a human check and follow POPIA." },
{ t: "Paving, waterproofing or painting crew", sector: "Engineering & construction", cost: "R40,000 to R100,000", why: "Demand is steady, equipment is modest and customers can pay a deposit for materials.", test: "Quote on ten homes. Win three before buying equipment, and hire tools at first.", risk: "Quality and underpricing. Use written scopes and staged payments." },
{ t: "Specialist cleaning", sector: "Trade & services", cost: "R20,000 to R60,000", why: "Solar panels, water tanks, sites after building work and offices all need repeat cleaning.", test: "Sign two monthly contracts with rented equipment.", risk: "Easy to copy. Win on reliability and contracts." },
{ t: "Safety wear and site consumables supply", sector: "Trade & services", cost: "R30,000 to R100,000", why: "Contractors reorder gloves, boots and fixings all the time and value quick delivery.", test: "Take orders from five sites first, then buy the stock.", risk: "Cash tied up in stock and late payers. Start with cash on delivery." },
{ t: "Skills workshops and tutoring", sector: "Trade & services", cost: "R10,000 to R25,000", why: "If you know Excel, design software, maths or bookkeeping, small groups will pay to learn.", test: "Pre-sell eight seats for one Saturday class.", risk: "Your hours limit income. Record the material and train others." }
];

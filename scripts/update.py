"""Daily refresh: news and opportunities. Every two weeks: new stories and videos -> site/data/. Standard library only.

A source that fails is skipped and the previous items are kept, so one bad feed never empties the app.
"""
import concurrent.futures as cf
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "site" / "data"
NOW = datetime.now(timezone.utc)
UA = {"User-Agent": "Mozilla/5.0 (compatible; VentureDaily/1.0; personal feed reader)"}


def gnews(q):
    return "https://news.google.com/rss/search?q=" + urllib.parse.quote(q) + "&hl=en-ZA&gl=ZA&ceid=ZA:en"


POLITICS = re.compile(r"\b(parliament\w*|president\w*|minister\w*|cabinet|ANC|EFF|MK Party|MKP|IFP|ActionSA|coalition\w*|elections?|electoral|IEC|"
                      r"municipal\w*|mayor\w*|premier|government|GNU|policy|politic\w*|DA leader|DA (?:says|wants|slams)|state capture|commission|legislation|bill|court)\b", re.I)
WORLD = re.compile(r"\b(president\w*|prime minister|PM|minister\w*|Trump|Putin|Xi|elections?|vote[srd]?|voting|parliament\w*|congress|senate|government\w*|war|strikes?|attack\w*|sanctions?|"
                   r"UN|EU|NATO|BRICS|G20|talks|troops|ceasefire|military|missiles?|leaders?|treaty|tariffs?|protest\w*|coup|borders?|diplomat\w*|summit|policy|court|opposition|nuclear|rebels?|peace)\b")
SA_WORDS = re.compile(r"\b(South Africa\w*|SA|ANC|DA|EFF|MK Party|GNU|IFP|ActionSA|Ramaphosa|Gauteng|Cape Town|Johannesburg|Tshwane|Durban|KZN|Western Cape)\b")
INVEST = re.compile(r"\b(invest\w*|JSE|ETFs?|unit trusts?|shares?|stocks?|bonds?|dividends?|REITs?|portfolio\w*|retirement|tax-free savings|interest rates?|yields?|gold price|rand|markets?|listing|IPO|private equity)\b", re.I)
# Search results for "invest" are full of other countries, share tips and adverts. Keep South African subjects or newspapers.
LOCAL = re.compile(r"\b(JSE|Johannesburg|Reserve Bank|SARB|Eskom|Transnet|Satrix|Sygnia|Allan Gray|EasyEquities|tax-free savings|retail savings bonds?|the rand)\b", re.I)
LOCAL_PRESS = re.compile(r"Business Day|BusinessLIVE|Business Live|Daily Investor|IOL|News24|Moneyweb|BusinessTech|Daily Maverick|Citizen|TimesLIVE|Sowetan|Engineering News|Mining Weekly|Bizcommunity|SAnews|MyBroadband|Currency News|Financial Mail|EWN|Eyewitness|Property24|JSE", re.I)
TIPS = re.compile(r"price prediction|price target|stock (?:has|jumped|soars|surges)|crash|advertis|sports?|darling|worth buying|stock picks|think twice|how to (?:trade|buy)|momentum shift|stocks? to (?:buy|watch)|Zacks", re.I)
# (name, url, filter or None)
NEWS = {
    "saBusiness": [("BusinessTech", "https://businesstech.co.za/news/feed/", None), ("Moneyweb", "https://www.moneyweb.co.za/feed/", None),
                   ("Engineering News", "https://www.engineeringnews.co.za/page/home/feed", None), ("TechCentral", "https://techcentral.co.za/feed/", None)],
    "saPolitics": [("Daily Maverick", "https://www.dailymaverick.co.za/dmrss/", POLITICS), ("SAnews", "https://www.sanews.gov.za/south-africa-news-stories.xml", POLITICS),
                   ("Google News", gnews("South Africa (parliament OR cabinet OR minister OR ANC OR \"Democratic Alliance\" OR coalition) when:2d"), POLITICS)],
    "worldBusiness": [("BBC", "https://feeds.bbci.co.uk/news/business/rss.xml", None), ("The Guardian", "https://www.theguardian.com/business/rss", None),
                      ("CNBC", "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10001147", None)],
    "worldPolitics": [("BBC", "https://feeds.bbci.co.uk/news/world/rss.xml", WORLD), ("Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml", WORLD),
                      ("The Guardian", "https://www.theguardian.com/world/rss", WORLD)],
    "investing": [("Google News", gnews("South Africa (JSE OR ETF OR \"unit trust\" OR \"tax-free savings\" OR \"retail savings bonds\" OR REIT) (invest OR investors OR investment) when:5d"), INVEST),
                  ("Google News", gnews("South Africa investment opportunity (infrastructure OR property OR energy OR \"private equity\" OR listing) when:7d"), INVEST),
                  ("Moneyweb", "https://www.moneyweb.co.za/feed/", INVEST), ("BusinessTech", "https://businesstech.co.za/news/feed/", INVEST), ("CNBC", "https://www.cnbc.com/id/15839069/device/rss/rss.html", INVEST)],
}
SPORT = re.compile(r"\b(cricket|rugby|football|soccer|springbok\w*|proteas|bafana|premier league|world cup|afcon|test match|wicket\w*|striker|motorsport|spinners?)\b", re.I)

BUSINESS = re.compile(r"\b(entrepreneur\w*|start-?ups?|small business\w*|SMMEs?|SMEs?|founders?|accelerator|incubat\w*|seed fund\w*|pitch\w*|NYDA|SEDFA|business(?:es)? (?:fund\w*|owners?|grants?)|venture\w*)\b", re.I)
OPEN = re.compile(r"\b(appl(?:y|ications?)|fund(?:s|ing|ed)?|grants?|call for|calls?|competition|challenge|award|prize|programme|program|accelerator|incubat\w*|opportunit\w*|deadline|closes?|win|support\w*|loans?)\b", re.I)
# "Grant" in South African news usually means social grants, and aggregators are full of study offers.
NOISE = re.compile(r"\b(SASSA|SRD|R350|R370|social grants?|child support|old age|pension\w*|scholarships?|fellowships?|internships?|bursar\w*|learnerships?|NSFAS|BIPOC|graduates?|graduated|raises|raised|falls?|fell|squeeze|funding rounds|"
                   r"selects|selected|picked|stalled|what happens next|Lagos|NIMASA|best African)\b|₦", re.I)
# Portal entries that are notices about finished tenders, not chances to bid.
NOTICE = re.compile(r"regret letter|notification of award|publication of|bids received|cancell?ation|tender validity|notice of award|list of bidders", re.I)
ELSEWHERE = re.compile(r"\b(Nigeria\w*|Kenya\w*|Ghana\w*|Uganda\w*|Tanzania\w*|Ethiopia\w*|Rwanda\w*|Egypt\w*|Morocc\w*|Zambia\w*|Zimbabwe\w*|Malawi\w*|Cameroon\w*|Senegal\w*|India\w*|Pakistan\w*|West Africa\w*|East Africa\w*|U\.?S\.?|UK|Canad\w*)\b")
HOME = re.compile(r"\b(South Africa\w*|SA|Africa\w*|global\w*|worldwide|international\w*|NYDA|SEDFA|Gauteng|Western Cape|KwaZulu-Natal|KZN|Limpopo|Mpumalanga|Eastern Cape|Free State|North West|Northern Cape)\b")
FUNDING = [
    ("Google News", gnews("South Africa (entrepreneurs OR startups OR SMMEs) (funding OR applications OR programme) when:14d"), False),
    ("Google News", gnews("South Africa youth business (NYDA OR SEDFA OR \"youth fund\" OR accelerator OR incubator) when:21d"), False),
    ("SME South Africa", "https://smesouthafrica.co.za/feed/", False),
    ("Disrupt Africa", "https://disruptafrica.com/feed/", True),
    ("Opportunities For Africans", "https://www.opportunitiesforafricans.com/feed/", True),
    ("Opportunity Desk", "https://opportunitydesk.org/feed/", True),
]
SECTORS = [
    ("Engineering & construction", re.compile(r"\b(construct\w*|civil|structur\w*|engineer\w*|build(?:ing|ings)?|roads?|bridges?|sewer\w*|water|roof\w*|paving|refurbish\w*|renovat\w*|electrical|solar|PV|plumb\w*|fenc\w*|land survey\w*|contractors?|welding|steel|electrif\w*|borehole|reservoir|houses|high mast)\b", re.I)),
    ("Software & technology", re.compile(r"\b(software|ICT|website|web|data cent(?:re|er)|database|cyber\w*|cloud|digital|computers?|laptops?|internet|storage facility|metadata)\b", re.I)),
]
CHANNELS = [("Y Combinator", "UCcefcZRL2oaA_uBNeo5UOWg"), ("Harvard Business Review", "UCWo4IA01TXzBeGJJKWHOG9g"), ("Stanford Graduate School of Business", "UCGwuxdEeCf0TIA2RbPOj-8g"),
            ("Entrepreneurs Chat Podcast (SA)", "UCYo0j8cFLWX600sCslKdbQg"), ("The Conversation Capital (SA)", "UCTvKvD5mBHIJO_pHZBAThFQ"), ("cidb South Africa", "UCUCAbdPhQ3na5apwlnjCSfA"),
            ("The Finance Storyteller", "UCQQJnyU8fALcOqqpyyIN4sg"), ("Accounting Stuff", "UCYJLdSmyKoXCbnd-pklMn5Q"), ("Strategyzer", "UCPVreN9tVxFY2RgWeENShpg"), ("London Business School", "UCRPKXKBG8n6r6vIXoxsD2pQ"),
            ("INSEAD", "UC9aeQQ-NqjHS3nfiod2PMSA"), ("Tony Elumelu Foundation", "UCnBv-I57230nVkBW_aF-TTA"), ("ProjectManager", "UCUr0u2WqDWBdxrHnM1nRZiA"), ("Modern MBA", "UCbzVRTkX3bzNZuBd9In4XyA"),
            ("How I Built This", "UCpgddymxIIzX914mF6BnzzQ"), ("Noah Kagan", "UCF2v8v8te3_u4xhIQ8tGy1g"), ("CNBC Make It", "UCH5_L3ytGbBziX0CLuYdQ1Q"), ("Company Man", "UCb4xHi3i7upzKMaLrauVFtg")]
TIKTOK = [("Alex Hormozi", "ahormozi"), ("Harvard Business Review", "harvardbusinessreview"), ("Forbes", "forbes"), ("Entrepreneur", "entrepreneur"), ("Inc.", "inc"), ("Gary Vaynerchuk", "garyvee")]
TEACHES = re.compile(r"\b(business\w*|money|costs?|revenue|brand\w*|advertis\w*|econom\w*|millions?|scal(?:e|ing)|grow\w*|contracts?|tenders?|budget\w*|debt\w*|retail\w*|start-?ups?|strateg\w*|entrepreneur\w*|founders?|custom\w+|pric\w+|profit\w*|cash|financ\w*|account\w*|market\w*|sell\w*|sales|lead\w*|manage\w*|team\w*|hir\w+|negotiat\w*|risk\w*|invest\w*|compan\w+|construction|contractor\w*|econom\w*|decision\w*|productiv\w*|project\w*)\b", re.I)
PROMO = re.compile(r"\b(DM|sale|% ?off|giveaway|link in bio|live ?stream|trailer|black friday|cyber monday|webinar|bootcamp|highlights?|now live|project management software|cost management software|ProjectManager|social short|interview \d+|alcohol|gender based|screen|register now|election|trump|gaza|israel|iran|war|astronaut\w*|dating|holiday\w*)\b", re.I)

# Stories come from Wikipedia, which allows reuse with credit. These lists are used first; categories follow, so the supply does not run out.
WON = ["Whitey Basson", "Adrian Gore", "Aliko Dangote", "Madam C. J. Walker", "Koos Bekker", "Sol Kerzner", "Soichiro Honda", "Bethlehem Tilahun Alemu", "Mark Shuttleworth", "Sam Walton", "Tony Elumelu", "Ingvar Kamprad", "Anton Rupert", "Mo Ibrahim", "Anita Roddick",
       "Chung Ju-yung", "Stephen Saad", "Reginald Lewis", "Dhirubhai Ambani", "Folorunso Alakija", "Colonel Sanders", "Allan Gray (investor)", "Konosuke Matsushita", "James Mwangi (accountant)", "Howard Schultz", "Phil Knight", "Basetsana Kumalo", "Jamsetji Tata", "Ole Kirk Christiansen",
       "Manu Chandaria", "Estée Lauder (businesswoman)", "Mike Adenuga", "Richard Branson", "Akio Morita", "Oprah Winfrey", "Ashish Thakkar", "Milton S. Hershey", "Amancio Ortega", "Jack Ma", "Andrew Carnegie", "Daymond John", "Li Ka-shing", "Bridgette Radebe", "N. R. Narayana Murthy",
       "Henry Ford", "Taddy Blecher", "Berry Gordy", "Azim Premji", "George Eastman", "John H. Johnson", "Zhang Ruimin", "Coco Chanel", "Chris Kirubi", "James Cash Penney", "Kiichiro Toyoda", "Levi Strauss", "Robert F. Smith (investor)", "Walt Disney", "Rapelang Rabana", "Jeff Bezos"]
LOST = ["1time", "Enron scandal", "Blockbuster (retailer)", "Barings Bank", "Woolworths Group", "Nakumatt", "Webvan", "Lehman Brothers", "Saambou Bank", "Better Place (company)", "Swissair", "Edcon", "DeLorean Motor Company", "Thomas Cook Group", "Satyam scandal", "Polaroid Corporation",
        "Stuttafords", "Pets.com", "Nortel", "Northern Rock", "Juicero", "Wirecard", "Circuit City", "Abraaj Group", "Commodore International", "BHS", "Mirror Trading International", "WorldCom", "Kingfisher Airlines", "Borders Group", "Solyndra", "Toys \"R\" Us", "HIH Insurance", "Greensill Capital",
        "RadioShack", "Boo.com", "Olympus scandal", "Pan Am", "Fyre Festival", "Long-Term Capital Management", "Jawbone (company)", "Velvet Sky (airline)", "Ansett Australia", "Kozmo.com", "One.Tel", "Evergrande Group", "MF Global", "Hanjin Shipping", "Bed Bath & Beyond", "Fisker Automotive"]
WON_CATS = ["South African company founders", "Nigerian company founders", "South African chief executives", "British company founders", "Indian company founders", "American company founders", "Kenyan businesspeople", "American technology company founders", "Women company founders", "Businesspeople in construction"]
LOST_CATS = ["Companies that have filed for Chapter 7 bankruptcy", "Dot-com bubble", "Defunct airlines of South Africa", "Defunct retail companies of the United Kingdom", "Defunct online companies of the United States"]
SKIP_PART = re.compile(r"^(personal life|references|see also|external links|awards|death|notes|bibliography|further reading|philanthropy|filmography|quotes|family|honou?rs|fleet|destinations|sources|legacy|in popular culture|politic\w*|discography|publications|works|citations|products|logos?|slogans?|gallery|wealth|net worth)\b", re.I)
WON_SKIP = re.compile(r"^(recognition|awards?|education|television|film|marriage|activism|other|controvers\w*|criticism|views|hobbies|sports?|charit\w*|later life|media|documentar\w*|tributes?|adult|children|non-?fiction|fiction|books?|influence|controvers\w*)\b", re.I)
TRADING = re.compile(r"\b(sales|sold|stores?|factor(?:y|ies)|compan\w+|business\w*|products?|customers?|market\w*|acqui\w+|invest\w*|found(?:ed|er)|shares?|profits?|loans?|brand\w*|manufactur\w*)\b", re.I)
VOTES = re.compile(r"\b(election|re-?election|campaign|president|administration|donat\w+|democrat\w*|republican\w*)\b", re.I)
LOSS = re.compile(r"bankrupt|collaps|liquidat|insolv|administration|ceased|defunct|shut down|closed|fraud|scandal|failed|failure", re.I)
TROUBLE = re.compile(r"\b(convicted|sentenced|imprison\w*|fraud\w*|money laundering|murder\w*|bankrupt\w*|sexual\w*|corruption|arrested|embezzl\w*|politician|slave\w*|sanction\w*|indicted)\b", re.I)
TRADE_WORDS = re.compile(r"\b(found(?:ed|er)|compan\w+|business\w*|started|launched|entrepreneur\w*)\b", re.I)


def fetch(url, timeout=25):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read(8_000_000)


def clean(s, n=None):
    s = html.unescape(html.unescape(s or ""))
    s = re.sub(r"\s+", " ", re.sub(r"<[^>]*>", " ", s)).strip()
    if n and len(s) > n:
        s = s[:n].rsplit(" ", 1)[0].rstrip(",.;: ") + "…"
    return s


def when(s):
    s = (s or "").strip()
    try:
        if s.isdigit():
            d = datetime.fromtimestamp(int(s), timezone.utc)
        elif re.match(r"\d{4}-\d\d-\d\d", s):
            d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        else:
            d = parsedate_to_datetime(s)
        d = d if d.tzinfo else d.replace(tzinfo=timezone.utc)
        return min(d.astimezone(timezone.utc), NOW)
    except (ValueError, TypeError, OverflowError):
        return None


def iso(d):
    return d.strftime("%Y-%m-%dT%H:%M:%SZ")


def feed(source, url):
    raw = fetch(url)
    if b"<!ENTITY" in raw:
        raise ValueError("feed declares entities")
    items = []
    for el in ET.fromstring(raw.strip()).iter():
        if el.tag.rsplit("}", 1)[-1] not in ("item", "entry"):
            continue
        f = {}
        for c in el:
            f.setdefault(c.tag.rsplit("}", 1)[-1], (c.text or "") or c.get("href", ""))
        title, link, d = clean(f.get("title")), (f.get("link") or "").strip(), when(f.get("pubDate") or f.get("published") or f.get("updated") or f.get("date"))
        link = re.sub(r"^http://", "https://", link)
        if not title or not link.startswith("https://") or not d:
            continue
        src, text = source, ""
        if source == "Google News":
            src = clean(f.get("source")) or source
            title = title.removesuffix(" - " + src)
        else:
            text = clean(f.get("description") or f.get("summary"), 150)
        items.append({"title": title, "url": link, "source": src, "date": iso(d), "text": text, "video": f.get("videoId")})
    return items


def try_feed(job):
    try:
        r = feed(*job)
        print(f"ok   {len(r):3}  {job[0]}")
        return r
    except Exception as e:  # one broken source must not stop the rest
        print(f"FAIL {job[0]}: {type(e).__name__} {e}")
        return []


def norm(t):
    return re.sub(r"[^a-z0-9]", "", t.lower())[:70]


def dedupe(items):
    seen, out = set(), []
    for i in items:
        k = norm(i["title"])
        if k and k not in seen:
            seen.add(k)
            out.append(i)
    return out


def previous(name, default):
    try:
        return json.loads((DATA / name).read_text("utf-8"))
    except (OSError, ValueError):
        return default


def news(pool):
    old = previous("news.json", {"sections": {}})["sections"]
    jobs = [(sec, src, url, flt) for sec, fs in NEWS.items() for src, url, flt in fs]
    results = list(pool.map(try_feed, [(j[1], j[2]) for j in jobs]))
    out, got = {}, 0
    for sec in NEWS:
        items = []
        for (where, s, _, flt), r in zip(jobs, results):
            if where != sec:
                continue
            got += len(r)
            r = [{k: v for k, v in i.items() if k != "video"} for i in r if not SPORT.search(i["title"]) and (not flt or flt.search(i["title"]))
                 and (s != "Google News" or SA_WORDS.search(i["title"]) or sec == "investing" and (LOCAL.search(i["title"]) or LOCAL_PRESS.search(i["source"])))
                 and not (sec == "investing" and (TIPS.search(i["title"]) or s == "Google News" and ELSEWHERE.search(i["title"])))]
            items += sorted(r, key=lambda i: i["date"], reverse=True)[:14]
        items = dedupe(items + old.get(sec, []))
        cut = iso(NOW - timedelta(days=10 if sec == "investing" else 3))
        fresh = sorted((i for i in items if i["date"] >= cut), key=lambda i: i["date"], reverse=True)
        out[sec] = fresh[:40] or old.get(sec, [])[:10]
    return {"updated": iso(NOW), "sections": out} if got else None


def sentence(s):
    s = clean(s, 190)
    if sum(c.isupper() for c in s) > 0.6 * max(1, sum(c.isalpha() for c in s)):
        s = s.capitalize()
    return s


def tender_day(day, deadline):
    """All readable tenders published on one day. The portal hangs or fails on some pages, so skip those."""
    found, bad, page = [], 0, 0
    while bad < 3 and page < 30 and time.monotonic() < deadline:
        page += 1
        q = urllib.parse.urlencode({"PageNumber": page, "PageSize": 5, "dateFrom": day, "dateTo": day})
        try:
            got = json.loads(fetch("https://ocds-api.etenders.gov.za/api/OCDSReleases?" + q, 10))["releases"]
        except Exception:
            bad += 1
            continue
        if not got:
            break
        found += got
    print(f"tenders {day}: {len(found)} read, {bad} pages failed")
    return found


def tenders(old):
    # Newest days first within a fixed time. Later runs fill in what this one missed.
    days = [(NOW - timedelta(days=n)).date() for n in range(6 if old else 14)]
    days = [d.isoformat() for d in days if d.weekday() < 5]
    deadline = time.monotonic() + 45
    with cf.ThreadPoolExecutor(3) as small:
        found = [r for day in small.map(lambda d: tender_day(d, deadline), days) for r in day]
    out = []
    for r in found:
        t = r.get("tender") or {}
        end = (t.get("tenderPeriod") or {}).get("endDate") or ""
        desc = sentence(t.get("description"))
        if not desc or not re.match(r"\d{4}-", end):
            continue
        docs = [d.get("url", "") for d in t.get("documents") or []]
        url = next((u for u in docs if u.startswith("https://www.etenders.gov.za/")), "https://www.etenders.gov.za/Home/opportunities?id=1")
        out.append({"id": "t" + str(t.get("id")), "title": desc, "url": url.replace(" ", "%20"), "ref": clean(t.get("title"), 40),
                    "source": clean((t.get("procuringEntity") or {}).get("name"), 70) or "Government", "closes": end, "date": r["date"]})
    return out


def merge(new, old, key):
    """Keep the first date we saw each item, so 'New this week' is honest."""
    first = {key(i): i["first"] for i in old}
    seen, out = set(), []
    for i in new + old:
        k = key(i)
        if k in seen:
            continue
        seen.add(k)
        out.append({**i, "first": first.get(k, iso(NOW))})
    return out


def opportunities(pool):
    old = previous("opportunities.json", {"funding": [], "tenders": []})
    found = []
    for (src, _, strict), r in zip(FUNDING, pool.map(try_feed, [(s, u) for s, u, _ in FUNDING])):
        for i in r:
            t = i["title"]
            home = re.search(r"South Africa", t) or HOME.search(t) if strict else True
            if BUSINESS.search(t) and OPEN.search(t) and not NOISE.search(t) and home and (re.search(r"South Africa", t) or not ELSEWHERE.search(t)):
                found.append({k: i[k] for k in ("title", "url", "source", "date")})
    cut = iso(NOW - timedelta(days=30))
    fund = [i for i in merge(sorted(found, key=lambda i: i["date"], reverse=True), old["funding"], lambda i: norm(i["title"])) if i["date"] >= cut and not NOISE.search(i["title"])]
    # An older article found today is not "new this week".
    for i in fund:
        i["first"] = min(i["first"], i["date"])
    fund.sort(key=lambda i: i["date"], reverse=True)
    tend = merge(tenders(old["tenders"]), old["tenders"], lambda i: i["id"])
    for i in tend:
        i["first"] = min(i["first"], i["date"])
        i["sector"] = next((n for n, rx in SECTORS if rx.search(i["title"])), "Trade & services")
    unique = {(norm(i["title"]), i["source"], i["closes"]): i for i in tend if i["closes"] > iso(NOW) and not NOTICE.search(i["title"])}
    tend = sorted(unique.values(), key=lambda i: i["closes"])
    if not fund and not tend:
        return None
    return {"updated": iso(NOW), "funding": fund[:60], "tenders": tend[:200]}


def fortnight():
    """Counts two-week periods from Monday 28 December 2026. The app uses the same count."""
    days = int((NOW.timestamp() + 7200) // 86400)
    return ((days - 4) // 7 - 2973) // 2 + 1


def tiktok(job):
    """Newest videos from a creator's public embed page, which TikTok offers for use on other sites."""
    name, user = job
    try:
        page = fetch("https://www.tiktok.com/embed/@" + user).decode("utf-8", "replace")
        out = []
        # The page also holds the creator's own number, so take only a number that is followed by a description.
        for m in re.finditer(r'"id":"(\d{17,20})","desc":"((?:[^"\\]|\\.)*)"', page):
            text = clean(json.loads('"' + m[2] + '"'))
            title = clean(re.sub(r"[#@]\S+", "", text), 90)
            if len(title) > 15 and not PROMO.search(text) and TEACHES.search(title) and m[1] not in [o["id"] for o in out]:
                out.append({"id": m[1], "title": title, "by": name, "user": user, "k": "tt"})
        print(f"ok   {len(out):3}  TikTok {user}")
        return out
    except Exception as e:
        print(f"FAIL TikTok {user}: {type(e).__name__} {e}")
        return []


def videos(pool):
    old = previous("videos.json", {}).get("batches", [])
    no = fortnight()
    if old and old[0]["n"] >= no:
        return None                                              # this fortnight's set is already there
    used = {v["id"] for b in old for v in b["items"]} | set(re.findall(r'id: "([\w-]{11})"', (DATA.parent / "content" / "library.js").read_text("utf-8")))
    per = []
    for r in pool.map(try_feed, [(n, "https://www.youtube.com/feeds/videos.xml?channel_id=" + c) for n, c in CHANNELS]):
        ok = [i for i in r if re.fullmatch(r"[\w-]{11}", i["video"] or "") and "/shorts/" not in i["url"] and i["video"] not in used and TEACHES.search(i["title"]) and not PROMO.search(i["title"]) and "#" not in i["title"]]
        per.append([{"id": i["video"], "title": i["title"], "by": i["source"], "date": i["date"]} for i in ok])
    # One from each channel in turn, starting at a different channel every time and always including South African ones.
    k = no % len(per)
    home = [p for p, (n, _) in zip(per, CHANNELS) if "SA" in n or "South Africa" in n]
    turn = [p for p in home if p][:2] + [p for p in per[k:] + per[:k] if p not in home]
    picks = dedupe([p[d] for d in range(3) for p in turn if len(p) > d])[:10]
    short = [[v for v in r if v["id"] not in used] for r in pool.map(tiktok, TIKTOK)]
    clips = dedupe([r[d] for d in range(4) for r in short if len(r) > d])[:8]
    if len(picks) < 5:
        print("Too few new videos, trying again at the next run")
        return None
    return {"batches": [{"n": no, "date": iso(NOW)[:10], "items": picks + clips}] + old}


def wiki(**q):
    q = {**q, "format": "json", "formatversion": 2, "maxlag": 5}
    for wait in (0, 3, 8):
        time.sleep(wait or .3)
        try:
            r = json.loads(fetch("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(q)))
            if "error" not in r:
                return r.get("query", {})
        except Exception as e:
            print("wiki", type(e).__name__, e)
    raise ConnectionError("Wikipedia did not answer")              # an outage must not mark a story as unsuitable


def shorten(text, n):
    """Whole sentences up to about n characters."""
    if len(text) <= n:
        return text
    cut = text[:n]
    end = max(cut.rfind(". "), cut.rfind(".” "), cut.rfind('." '))
    return cut[:end + 1].strip() if end > n * .3 else ""


def story(title, won):
    q = wiki(action="query", prop="extracts|description|info|pageprops", explaintext=1, exsectionformat="wiki", redirects=1, inprop="url", titles=title)
    page = (q.get("pages") or [{}])[0]
    text = re.sub(r"\{\\displaystyle[^\n]*|\[\d+\]", "", page.get("extract") or "")
    if len(text) < 2200 or "disambiguation" in page.get("pageprops", {}):
        return None
    parts = re.split(r"^==+ *(.*?) *==+ *$", text, flags=re.M)
    intro, secs = parts[0], list(zip(parts[1::2], parts[2::2]))
    if won and (TROUBLE.search(intro) or not TRADE_WORDS.search(intro)) or not won and not LOSS.search(text):
        return None
    if won and len(TROUBLE.findall(text)) > 3:
        return None
    out, total = [], 0

    def add(head, body, limit):
        nonlocal total
        ps = []
        for p in (x.strip() for x in body.split("\n")):
            p = re.sub(r"\s+", " ", re.sub(r"\s*\((?:listen|pronounced)[^)]*\)", "", p))
            p = re.sub(r"\(\s*[;,]\s*", "(", p)
            if len(p) < 60 or limit < 150 or p[-1] not in '.!?"”\'' or re.search(r"\b(hobbies|married)\b", p):
                continue
            p = shorten(p, limit)
            if p:
                ps.append(p)
                limit -= len(p)
        if ps:
            out.append([head, ps])
            total += sum(map(len, ps))

    add("", intro, 900)
    good = [(h, b) for h, b in secs if not SKIP_PART.match(h) and not (won and WON_SKIP.match(h)) and len(b.strip()) > 150]
    good = [(h, b) for h, b in good if "ISBN" not in b and not re.search(r"\bBush\b", h) and (not won or re.match(r"(early|background|biograph)", h, re.I) or len(TRADING.findall(b)) >= 3 and len(TRADING.findall(b)) > len(VOTES.findall(b)))]
    if not won:                                                   # make sure that the part about the failure is included
        def weight(x):
            return len(LOSS.findall(x[1])) + 8 * bool(LOSS.search(x[0]) or re.search(r"decline|downfall|demise|crisis|controvers|criticism|closure|problems|aftermath", x[0], re.I))
        good.sort(key=weight, reverse=True)
        keep = good[:4]
        good = [x for x in secs if x in keep]
    for h, b in good:
        if total > 4200:
            break
        if not won:                                               # start a long section where the trouble starts
            ps = [x for x in b.split("\n") if len(x) > 60]
            first = next((i for i, x in enumerate(ps) if LOSS.search(x)), 0)
            b = "\n".join(ps[max(0, first - 1):])
        add(clean(h), b, 1000)
    told = " ".join(p for h, ps in out for p in ps)
    if total < 1500 or not won and len(LOSS.findall(told)) < 3:
        return None
    return {"k": "won" if won else "lost", "t": re.sub(r" \(.*\)$", "", page["title"]), "page": page["title"], "s": clean(page.get("description") or ("Founder" if won else "Company that failed"), 90), "url": page["fullurl"], "secs": out}


def candidates(won, used, no):
    listed = [t for t in (WON if won else LOST) if t not in used]
    yield from listed
    cats = WON_CATS if won else [f"Companies that filed for Chapter 11 bankruptcy in {y}" for y in range(NOW.year, 2008, -1)] + LOST_CATS
    for n in range(8):
        cat = cats[(no + n) % len(cats)]
        letter = "ABCDEFGHJKLMNPRSTVW"[(no * 7 + n * 5) % 19]     # start somewhere else each time
        got = wiki(action="query", list="categorymembers", cmtitle="Category:" + cat, cmlimit=60, cmnamespace=0, cmstartsortkeyprefix=letter).get("categorymembers", [])
        yield from (x["title"] for x in got if x["title"] not in used and not x["title"].startswith("List of"))


def stories():
    index = previous("stories/index.json", {"batches": []})
    no = fortnight()
    if index["batches"] and index["batches"][0]["n"] >= no:
        return
    used = {i["page"] for b in index["batches"] for i in b["items"]} | set(index.get("skip", []))
    sets, skip, deadline = [], list(index.get("skip", [])), time.monotonic() + 150
    for won in (True, False):
        found = []
        for title in candidates(won, used, no):
            if len(found) == 4 or time.monotonic() > deadline:
                break
            s = story(title, won)
            if s and s["page"] not in used:
                found.append(s)
                used.add(s["page"])
                if s["page"] != title:
                    skip.append(title)
            elif s is None:
                skip.append(title)
            used.add(title)
        sets.append(found)
    items = [s for pair in zip(*sets) for s in pair]
    if len(items) < 6:
        print("Too few stories, trying again at the next run")
        return
    (DATA / "stories").mkdir(exist_ok=True)
    (DATA / "stories" / f"{no}.json").write_text(json.dumps({"items": items}, ensure_ascii=False), "utf-8")
    index["batches"].insert(0, {"n": no, "date": iso(NOW)[:10], "items": [{k: i[k] for k in ("k", "t", "s", "page")} for i in items]})
    index["skip"] = skip[-3000:]
    (DATA / "stories" / "index.json").write_text(json.dumps(index, ensure_ascii=False), "utf-8")
    print("stories:", ", ".join(i["t"] for i in items))


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    failed = []
    with cf.ThreadPoolExecutor(8) as pool:
        for name, fn in (("news.json", news), ("opportunities.json", opportunities), ("videos.json", videos)):
            result = fn(pool)
            if result is None:
                if name != "videos.json":
                    failed.append(name)
                continue
            (DATA / name).write_text(json.dumps(result, ensure_ascii=False, indent=0), "utf-8")
    try:
        stories()
    except Exception as e:                                        # stories must never stop the news
        print("FAIL stories:", type(e).__name__, e)
    if failed:
        print("No data at all for:", ", ".join(failed))
    return 1 if len(failed) == 2 else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())

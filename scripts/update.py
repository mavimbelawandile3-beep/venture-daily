"""Daily refresh: news, opportunities and new videos -> site/data/*.json. Standard library only.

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
            ("Entrepreneurs Chat Podcast (SA)", "UCYo0j8cFLWX600sCslKdbQg"), ("The Conversation Capital (SA)", "UCTvKvD5mBHIJO_pHZBAThFQ"), ("cidb South Africa", "UCUCAbdPhQ3na5apwlnjCSfA")]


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
                 and (s != "Google News" or SA_WORDS.search(i["title"]))]
            items += sorted(r, key=lambda i: i["date"], reverse=True)[:14]
        items = dedupe(items + old.get(sec, []))
        cut = iso(NOW - timedelta(days=3))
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


def videos(pool):
    jobs = [(n, "https://www.youtube.com/feeds/videos.xml?channel_id=" + c) for n, c in CHANNELS]
    vids = []
    for r in pool.map(try_feed, jobs):
        ok = [i for i in r if re.fullmatch(r"[\w-]{11}", i["video"] or "") and "/shorts/" not in i["url"]]
        vids += [{"id": i["video"], "title": i["title"], "by": i["source"], "date": i["date"]} for i in ok[:6]]
    vids.sort(key=lambda v: v["date"], reverse=True)
    return {"updated": iso(NOW), "videos": vids} if vids else None


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    failed = []
    with cf.ThreadPoolExecutor(8) as pool:
        for name, fn in (("news.json", news), ("opportunities.json", opportunities), ("videos.json", videos)):
            result = fn(pool)
            if result is None:
                failed.append(name)
                continue
            (DATA / name).write_text(json.dumps(result, ensure_ascii=False, indent=0), "utf-8")
    if failed:
        print("No data at all for:", ", ".join(failed))
    return 1 if len(failed) == 3 else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())

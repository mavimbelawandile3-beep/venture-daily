"""Send one push notification to the phone. Usage: notify.py friday|monday|test

PUSH_SETUP (a GitHub secret) is the setup code made by the app on the phone: the phone's push address
and the signing key made for it. Nothing personal is printed to the log.
"""
import base64
import json
import os
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from pywebpush import WebPushException, webpush

SITE = Path(__file__).resolve().parent.parent / "site"
SAST = timezone(timedelta(hours=2))


def message(kind, now=None):
    now = now or datetime.now(SAST)
    if kind == "monday":
        items = json.loads((SITE / "content" / "motivation.json").read_text("utf-8"))
        # Same week number as the app: whole weeks since Monday 5 January 1970.
        m = items[((now.date() - date(1970, 1, 5)).days // 7) % len(items)]
        return {"title": m["title"], "body": m["text"] + " This week: " + m["action"], "tab": "motivation"}
    if kind == "friday":
        o = json.loads((SITE / "data" / "opportunities.json").read_text("utf-8"))
        since = (now.astimezone(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%dT%H:%M:%SZ")
        fund = [i for i in o["funding"] if i["first"] >= since]
        tend = [i for i in o["tenders"] if i["first"] >= since]
        body = f"{len(fund)} funding and programme updates, {len(tend)} new tenders."
        if fund:
            body += " Latest: " + fund[0]["title"]
        return {"title": "This week's business opportunities", "body": body[:300], "tab": "opportunities"}
    return {"title": "Venture Daily is connected", "body": "Notifications work. Expect motivation on Mondays and opportunities on Fridays.", "tab": "daily"}


def main(kind):
    code = "".join(os.environ.get("PUSH_SETUP", "").split())
    if not code:
        print("PUSH_SETUP is not set yet. In the app, open Settings and turn on notifications.")
        return 0 if kind != "test" else 1
    try:
        setup = json.loads(base64.urlsafe_b64decode(code + "=" * (-len(code) % 4)))
        sub, key = setup["sub"], setup["key"]
    except (ValueError, KeyError, TypeError):
        print("PUSH_SETUP is not a valid setup code. Copy it again from the app's Settings page.")
        return 1
    contact = f"https://{os.environ.get('GITHUB_REPOSITORY_OWNER', 'example')}.github.io".lower()
    try:
        r = webpush(sub, json.dumps(message(kind)), vapid_private_key=key, vapid_claims={"sub": contact}, ttl=86400, timeout=30)
    except WebPushException as e:
        status = getattr(e.response, "status_code", None)
        print("The push service refused the message, status", status)
        if status in (403, 404, 410):
            print("The phone's setup code is out of date. In the app: Settings > Set up again, then update the PUSH_SETUP secret.")
        return 1
    print("Sent", kind, "notification, status", getattr(r, "status_code", "?"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "test"))

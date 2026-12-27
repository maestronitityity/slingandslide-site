"""The private tools of the shop and rankings server. Run by .github/workflows/rankings-tools.yml, which has the key.

    python3 tool.py health            sign-ins and feedback of the last 7 days (counts only)
    python3 tool.py resend            sends feedback that couldn't be emailed yet
    python3 tool.py waiting           results that the rankings don't show yet, and why
    python3 tool.py show   <player>   shows a waiting result (and a hidden player again)
    python3 tool.py hide   <player>   takes a player off the rankings
    python3 tool.py rename <player>   replaces a player's name by "Player 1234"

<player> is the code that starts with p (in the email about a waiting result, or "id" in the server's /lb list).
This project is public and so are its logs: nothing here prints a name.
"""
import hashlib, hmac, json, os, re, sys, time, urllib.error, urllib.request

URL = os.environ.get('SHOP_URL', 'https://sling-shop.slingandslide.workers.dev')
op, who = (sys.argv[1:] + ['', ''])[:2]
who = who.strip()
if op not in ('health', 'resend', 'waiting', 'show', 'hide', 'rename'):
    sys.exit(__doc__)
if op in ('show', 'hide', 'rename') and not re.fullmatch(r'p[0-9a-f]{20}', who):
    sys.exit('This needs a player code: p and 20 letters or digits.')

body = json.dumps({'op': op, 'id': who})
stamp = str(int(time.time() * 1000))
sign = hmac.new(('sling-admin-v1|' + os.environ['STRIPE_KEY']).encode(), (stamp + '\n' + body).encode(), hashlib.sha256).hexdigest()
req = urllib.request.Request(URL + '/admin', body.encode(), {
    'Content-Type': 'application/json', 'Authorization': f'Admin {stamp}.{sign}', 'User-Agent': 'sling-tools'})
try:
    with urllib.request.urlopen(req, timeout=30) as r:
        out = json.load(r)
except urllib.error.HTTPError as e:
    sys.exit(f'The server answered {e.code}: {e.read(300).decode(errors="replace")}'
             + ('  (If the Stripe key was changed, put the server live again first.)' if e.code == 404 else ''))
print(json.dumps(out, indent=2))

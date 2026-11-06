# Commons survey for Swivel P0 (2026-11-06): searches, image info and 250 px thumbnails into ./u, paced for the anonymous API limit.
# Run from an empty folder: python -I commons-survey.py; then python -I contact-sheet.py 0 120 v1.jpg u
import json, subprocess, urllib.parse, time, os
UA="UpForkPhotoSurvey/1.0 (https://upfork.dev; one-off photo survey)"
def get(url, binary=False):
    for i in range(5):
        out = subprocess.run(["curl","-s","-m","60","-A",UA,url],capture_output=True).stdout
        if binary and len(out)>500 and out[:2] in (b"\xff\xd8", b"\x89P"): return out
        if not binary and out[:1]==b"{": return out
        time.sleep(20)
    return None
def api(p):
    p.update(format="json"); return json.loads(get("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(p)))
Q = ['hanger filetype:bitmap filew:>1199', '"on a hanger" filetype:bitmap', 'coat hanger jacket filetype:bitmap filew:>1199',
     'shirt hanger filetype:bitmap filew:>1199', 'dress hanger filetype:bitmap filew:>1199', 'sweater hanger filetype:bitmap',
     'trousers hanger filetype:bitmap', 'hanging clothes isolated filetype:bitmap filew:>1199', 'garment product photo hanger filetype:bitmap']
seen = {}
for q in Q:
    r = api(dict(action="query", list="search", srsearch=q, srnamespace=6, srlimit=100))
    h = r["query"]["search"]; print(repr(q), r["query"]["searchinfo"]["totalhits"], len(h), flush=True)
    for x in h: seen.setdefault(x["title"], q)
    time.sleep(5)
titles = sorted(seen); print("unique", len(titles), flush=True)
info = {}
for i in range(0, len(titles), 50):
    r = api(dict(action="query", prop="imageinfo", iiprop="url|size|user|extmetadata", iiextmetadatafilter="LicenseShortName", iiurlwidth=250, titles="|".join(titles[i:i+50])))
    for p in r["query"]["pages"].values():
        ii = p.get("imageinfo",[{}])[0]
        info[p["title"]] = dict(w=ii.get("width"), h=ii.get("height"), user=ii.get("user"), thumb=ii.get("thumburl"), page=ii.get("descriptionurl"), lic=ii.get("extmetadata",{}).get("LicenseShortName",{}).get("value"))
    time.sleep(5)
json.dump([dict(title=t, **info.get(t,{})) for t in titles], open("cands.json","w"), indent=1)
os.makedirs("u", exist_ok=True)
for n,t in enumerate(titles):
    d = info.get(t)
    if not d or not d.get("thumb"): continue
    fn = f"u/{n:03d}.jpg"
    if os.path.exists(fn): continue
    b = get(d["thumb"], binary=True)
    if b: open(fn,"wb").write(b)
    time.sleep(1)
print("done", len(os.listdir("u")), flush=True)

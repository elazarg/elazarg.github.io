"""Run python tests/test_setlist.py with Playwright Chromium. All Google services are simulated."""

import json, threading, os
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


Handler.extensions_map[".js"] = "application/javascript"
os.chdir(Path(__file__).resolve().parents[1])
srv = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = "http://127.0.0.1:%s/setlist/" % srv.server_port

user = "owner"


def route(rt):
    global user
    req = rt.request
    u = req.url
    hdr = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
        "Access-Control-Allow-Headers": "authorization,content-type",
    }
    if req.method == "OPTIONS":
        return rt.fulfill(status=204, headers=hdr)
    if u.endswith("/gsi/client"):
        return rt.fulfill(
            content_type="application/javascript",
            body="""window.google={accounts:{oauth2:{initTokenClient(opts){return {requestAccessToken(){opts.callback({access_token:'fake',scope:opts.scope,expires_in:3600})}}}}}}""",
        )
    return rt.abort()


sid = "testBandSet012345678"


def mock(rt):
    r = rt.request
    if "accounts.google.com" in r.url or r.method == "OPTIONS":
        return route(rt)
    if "apis.google.com/" in r.url:
        return rt.fulfill(
            content_type="application/javascript",
            body="""window.gapi={load(_,x){x.callback()}};google.picker={ViewId:{},DocsViewMode:{},Action:{PICKED:'picked'},DocsView:class{setMode(){return this}},PickerBuilder:class{addView(){return this}setAppId(){return this}setDeveloperKey(){return this}setOAuthToken(){return this}setTitle(){return this}setCallback(f){this.f=f;return this}build(){return this}setVisible(){this.f({action:'picked',docs:[{id:'testBandSet012345678'}]})}}}""",
        )
    if "fields=spreadsheetId" in r.url:
        for row in r.post_data_json["sheets"][0]["data"][0]["rowData"]:
            rows.append(
                [next(iter(c["userEnteredValue"].values())) for c in row["values"]]
            )
        res = {"spreadsheetId": sid}
    elif "drive/v3/about" in r.url:
        res = {"user": {"permissionId": "u1", "displayName": "Taylor Singer"}}
    elif "drive/v3/files?" in r.url:
        res = {"files": [{"id": sid, "name": "Band Set", "owners": [{"displayName": "Alex"}]}]}
    elif "drive/v3/" in r.url:
        res = {
            "permissions": [
                dict(type="user", id="u1", displayName="Taylor Singer", role="writer"),
                dict(type="user", id="u2", displayName="Alex Bass", role="owner"),
                dict(type="user", id="u3", displayName="Sam Guitar", role="writer"),
                dict(type="user", id="u4", displayName="Sam Drummer", role="writer"),
            ],
            "ownedByMe": user == "owner",
            "capabilities": {"canEdit": user != "viewer"},
        }
    elif "fields=sheets" in r.url:
        res = {
            "sheets": tabs
            + [
                {"properties": {"title": name, "sheetId": i + 101}}
                for i, name in enumerate(["Insights", "Members"])
            ]
        }
    elif "/values:batchGet" in r.url:
        if len(ins) == 1:
            ins.extend([[row[7], row[0]] for row in rows[1:]])
        res = {"valueRanges": [{"values": ins}, {"values": members}]}
    elif "/values:batchUpdate" in r.url:
        for cell in r.post_data_json["data"]:
            tab, where = cell["range"].split("!")
            if tab == "Songs":
                n = int(where[1:].split(":")[0])
                indice = ord(where[0]) - 65
                rows[n - 1][indice : indice + len(cell["values"][0])] = cell["values"][
                    0
                ]
                continue
            table = ins if tab == "Insights" else members
            row = table[int(where[1:]) - 1]
            col = ord(where[0]) - 65
            while len(row) <= col:
                row.append("")
            row[col] = cell["values"][0][0]
        res = {}
    elif "/values/Insights" in r.url:
        ins.extend(r.post_data_json["values"])
        res = {}
    elif "/values/Members" in r.url:
        members.extend(r.post_data_json["values"])
        res = {}
    elif ":batchUpdate" in r.url:
        item = r.post_data_json["requests"][0]
        if "addSheet" in item:
            tabs.append({"properties": {"title": "Setlists", "sheetId": 77}})
        else:
            a = item["findReplace"]
            assert a["range"]["sheetId"] == 42 and a["range"]["startColumnIndex"] == 6
            i = a["range"]["startRowIndex"]
            if swap:
                rows[-1], rows[-2] = rows[-2], rows[-1]
            if a["find"] == rows[i][6]:
                rows[i][6] = a["replacement"]
        res = {}
    elif "/values/Setlists" in r.url:
        if ":append" in r.url:
            sets.extend(r.post_data_json["values"])
        res = {"values": sets}
    elif ":append" in r.url:
        rows.extend(r.post_data_json["values"])
        if lose_ack:
            return rt.abort("failed")
        res = {}
    else:
        res = {"values": rows}
    rt.fulfill(json=res, headers={"Access-Control-Allow-Origin": "*"})


def setup(browser):
    global b, rows, tabs, sets, ins, members, user, swap, lose_ack
    b = browser
    swap = lose_ack = False
    rows = []
    sets = []
    tabs = [{"properties": {"title": "Songs", "sheetId": 42}}]
    ins = [
        [
            "Song ID",
            "Title",
            "TL;DR",
            "Key",
            "Scales",
            "Improvisation",
            "Arrangement",
            "Recording URL",
        ]
    ]
    members = [
        ["Member ID", "Name", "Role", "Instruments", "Favorite song IDs", "Status"]
    ]
    user = "owner"
    global page

    def page(public=False):
        c = b.new_context(
            service_workers="allow", viewport={"width": 375, "height": 695}
        )
        c.route("https://accounts.google.com/**", mock)
        c.route("https://*.googleapis.com/**", mock)
        c.route("https://apis.google.com/**", mock)
        if not public:
            # Exercise the existing personal-library fixture and invitation paths.
            c.route("**/guest.js", lambda r: r.fulfill(content_type="application/javascript",
                body=Path("setlist/guest.js").read_text("utf8").replace("if(band.id())return false","return false")))
        else:
            import hashlib
            c.route("**/guest.js", lambda r: r.fulfill(content_type="application/javascript",
                body=Path("setlist/guest.js").read_text("utf8").replace(
                    "e263aa7354c0cba8ba9e845a8f579d2bfe8671483879ec62e5cf55ec90970c97",
                    hashlib.sha256(sid.encode()).hexdigest())))
        c.route("**/catalog", lambda r: r.fulfill(json={
            "rows": rows[1:], "cues": {rows[1][7]: "Short reminder"}, "sets": [{"id":"concert", "name":"Concert", "songs":[rows[1][7]]}]
        }, headers={"Access-Control-Allow-Origin":"*"}))
        p = c.new_page()
        p.set_default_timeout(9500)
        p.on("pageerror", lambda e: print(e))
        p.on("dialog", lambda d: (print(d.message), d.accept()))
        p.goto(url + ("" if user == "owner" else "#join=" + sid))
        return p

    p = page()
    p.set_input_files(
        "#load",
        {
            "name": "test.json",
            "mimeType": "application/json",
            "buffer": json.dumps(
                [
                    dict(
                        title="Test " + str(i),
                        artist="QA",
                        id=i,
                        bpm=100,
                        meter=4,
                        seconds=180,
                        text="[C]Example line\n" * 70,
                    )
                    for i in range(6)
                ]
            ).encode(),
        },
    )
    p.wait_for_selector("text=6 songs · 6 ready")
    p.click("#share")
    p.check("#seed")
    p.click("#createSet")
    p.wait_for_timeout(500)
    p.wait_for_selector('#bandSub:has-text("Synced")')
    assert len(rows) == 7
    p.close()
    user = "editor"
    p = page()
    p.click("#pick")
    p.wait_for_selector("#bandSub")

    return p


def song_sheet(p):
    # Use a touch-capable context sharing the same mock Google routes.
    p.locator(".song").first.click()
    p.locator("#sheet").evaluate("s=>s.scrollTop=400")
    p.wait_for_timeout(100)
    touch = p.context.new_cdp_session(p)
    touch.send(
        "Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 2}
    )

    def swipe(selector, delta):
        box = p.locator(selector).bounding_box()
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        for i in range(11):
            touch.send(
                "Input.dispatchTouchEvent",
                {
                    "type": "touchStart" if i == 0 else "touchMove",
                    "touchPoints": [{"x": x, "y": y + i * delta / 10}],
                },
            )
        touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        p.wait_for_timeout(260)

    p.click("#menu")
    p.wait_for_timeout(250)
    assert not p.is_visible("#extras")
    assert not p.locator("#panel :is(#next,#prev,#jump)").count()
    assert not p.is_visible("#upNext")
    swipe("#sheetHandle", -156)
    assert p.is_visible("#extras")
    swipe("#sheetHandle", 110)
    assert not p.is_visible("#extras") and p.is_visible("#panel")
    swipe("#sheetHandle", 120)
    assert not p.is_visible("#panel")
    swipe("#menu", -285)
    assert p.is_visible("#extras")
    swipe("#sheetHandle", 390)
    assert not p.is_visible("#panel")
    assert p.locator("#sheet").evaluate("s=>s.scrollTop") == 400
    p.click("#menu")
    p.click("#sheetHandle")
    p.wait_for_selector("#editSong")
    p.click("#sheetHandle")
    p.wait_for_selector("#extras", state="hidden")
    p.keyboard.press("Escape")
    p.wait_for_selector("#panel", state="hidden")


def adaptive_sync(p):
    # Exercise real request scheduling with an artificial clock and Drive version.
    version = ["1"]
    probes, reads = [], []

    def file(rt):
        if rt.request.method == "OPTIONS":
            return route(rt)
        if "fields=version,trashed" in rt.request.url:
            probes.append(version[0])
        rt.fulfill(json={"version":version[0], "capabilities":{"canEdit":True}},
                   headers={"Access-Control-Allow-Origin":"*"})

    p.route("**/drive/v3/files/*?fields=*", file)
    p.on("request",lambda r: reads.append(1) if r.method=="GET" and "/values/Songs!" in r.url else None)
    p.click("#bandSub")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    assert len(reads)==1
    p.evaluate("""() => {
        const start=Date.now()
        window.advance=(seconds)=>{Date.now=()=>start+seconds*1000;window.dispatchEvent(new Event("focus"))}
    }""")
    p.evaluate("advance(3)")
    p.wait_for_timeout(100)
    assert not probes
    p.evaluate("advance(16)")
    p.wait_for_timeout(300)
    assert probes==["1"] and len(reads)==1, (probes,reads)
    version[0]="2"
    p.evaluate("advance(34)")
    p.wait_for_timeout(500)
    assert probes==["1","2"] and len(reads)==2
    p.locator(".song").first.click()
    p.evaluate("advance(110)")
    p.wait_for_timeout(100)
    assert len(probes)==2
    assert p.evaluate("""()=>{
        let now=100000
        Date.now=()=>now
        const pace=syncPace()
        for(const seconds of [15,30,60,120,240,300,300]){
            pace.finish()
            now+=seconds*1000-1
            if(pace.ready())return false
            now++
            if(!pace.ready())return false
        }
        pace.finish(true)
        now+=15000
        if(!pace.ready())return false
        for(const seconds of [10,20,40,80,160,300]){
            pace.finish(false,true)
            now+=seconds*1000-1
            if(pace.ready(true))return false
            now++
            if(!pace.ready())return false
        }
        return true
    }""")


def fit_gesture(p):
    p.locator(".song").first.click()
    p.evaluate("()=>{song.minSize=23;sizeAt(14,0,false)}")
    word = p.locator("article .word").first
    word.dblclick()
    assert p.is_checked("#fit")
    assert p.evaluate("device.size(song)") == 14
    word.dblclick()
    assert not p.is_checked("#fit")
    p.locator("article .ch").first.click()
    assert p.is_visible("#chart")
    assert not p.is_checked("#fit")


def instrument_views(p):
    members.append(["member-Taylor", "Taylor", "Singer", "Vocal, Keyboards, Guitar", "", "active"])
    rows[1][3] = 2
    p.click("#bandSub")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    p.locator(".song").first.click()
    p.click("#menu")
    assert not p.locator("#instrument").count()
    p.keyboard.press("Escape")
    p.click("#toSongs")
    p.click("#more")
    p.click("#experiments summary")
    p.check("#useInstrument")
    p.click("#settings .close")
    strip = p.locator(".instrumentStrip").first
    bass = strip.locator('[data-role="bass"]')
    guitar = strip.locator('[data-role="guitar"]')
    picker = p.locator(".rolePicker").first
    assert picker.get_attribute("data-role") == "voice"
    assert not strip.is_visible()
    picker.click()
    assert strip.locator("button").count() == 6
    assert guitar.evaluate("b=>b.classList.contains('canPlay')")
    assert not bass.evaluate("b=>b.classList.contains('canPlay')")
    bass.click(delay=680)
    assert bass.evaluate("b=>b.classList.contains('canPlay')")
    assert picker.get_attribute("data-role") == "voice"
    bass.hover()
    p.mouse.down()
    xy = bass.bounding_box()
    p.mouse.move(xy['x'] + 20, xy['y'] + 55)
    p.wait_for_timeout(620)
    p.mouse.up()
    assert bass.evaluate("b=>b.classList.contains('canPlay')")
    if not strip.is_visible():
        picker.click()
    bass.click()
    assert not strip.is_visible()
    assert picker.get_attribute("data-role") == "bass"
    picker.press("Shift+Enter")
    assert not picker.evaluate("b=>b.classList.contains('canPlay')")
    picker.click()
    guitar.click()
    p.locator(".song").first.click()
    p.click("#menu")
    p.click("#sheetHandle")
    assert p.locator("#instrument option").count() == 7
    p.select_option("#instrument", "bass")
    assert p.locator("article .ch").first.inner_text() == "D"
    assert not p.is_visible("#capo")
    p.click("#showShapes")
    assert "Bass note" in p.inner_text(".pitchNotes")
    p.keyboard.press("Escape")
    assert p.locator(".lowNote").first.inner_text() == "D"
    p.select_option("#instrument","keys")
    p.click("#showShapes")
    assert "D · F# · A" in p.inner_text(".pitchNotes")
    p.keyboard.press("Escape")
    p.select_option("#instrument","voice")
    assert not p.locator("article .ch").first.is_visible()
    p.click("#showChords")
    assert p.locator("article .ch").first.is_visible()
    p.select_option("#instrument","drums")
    assert "BPM" in p.inner_text("#details")
    assert p.locator(".drumCount i").count() == 4
    assert p.locator("article .ch").first.is_visible()
    p.select_option("#instrument","guitar")
    assert p.input_value("#capo") == "2"
    assert p.locator("article .ch").first.inner_text() == "C"
    p.select_option("#instrument","bass")
    p.click("#insights")
    assert "Bass note" in p.inner_text("#modal")
    p.keyboard.press("Escape")
    p.keyboard.press("Escape")
    p.click("#toSongs")
    p.locator(".song").nth(1).click()
    assert p.input_value("#instrument") == "voice"
    p.click("#toSongs")
    p.locator(".song").first.click()
    assert p.input_value("#instrument") == "bass"
    assert not p.evaluate("localStorage.getItem('band-set-v1').includes('setlist-instrument')")
    assert len(ins) == 7 and rows[1][3] == 2
    p.click("#toSongs")
    p.click("#more")
    p.click("#experiments summary")
    p.uncheck("#useInstrument")
    p.click("#settings .close")
    p.locator(".song").first.click()
    assert not p.locator("#instrument").count()
    assert p.locator("article .ch").first.inner_text() == "C"


def public_player(p):
    v = page(public=True)
    v.wait_for_selector(".song")
    assert v.locator(".song").count() == 6
    assert not v.is_visible("#newSong")
    assert v.locator(".cueToggle").count() == 1
    v.click(".cueToggle")
    assert v.inner_text(".listCue") == "Short reminder" and not v.is_visible("#modal")
    v.click("#more")
    assert not v.is_visible("#privateConfig") and not v.is_visible("#bandConfig")
    v.select_option("#theme","light")
    v.click("#sizeOptions summary")
    v.fill("#defaultSize","26")
    v.click("#settings .close")
    assert v.locator(".cueToggle").count() == 1 and v.is_visible(".listCue")
    v.click(".cueToggle")
    assert not v.is_visible(".listCue")
    v.click("#choosePlan")
    assert not v.is_visible("#newPlan") and not v.is_visible("#lineups")
    v.locator(".pickPlan").last.click()
    assert v.locator(".song").count() == 1
    v.click(".cueToggle")
    assert v.is_visible(".listCue")
    v.locator(".song").first.click()
    v.click("#menu")
    assert v.inner_text("#font") == "26 px"
    assert not v.locator("#editSong,#insights,#takes,#sourceEdit").count()
    v.click("#plus")
    assert v.inner_text("#shift") == "+1"
    v.keyboard.press("Escape")
    v.click("#toSongs")
    v.reload()
    v.wait_for_selector(".song")
    assert v.locator(".song").count() == 1
    assert v.get_attribute("html","data-theme") == "light"
    assert not v.evaluate("localStorage.getItem('setlist-v1')")
    v.locator(".song").first.click()
    v.click("#menu")
    assert v.inner_text("#shift") == "+1"
    v.keyboard.press("Escape")
    v.click("#toSongs")
    v.click("#share")
    v.wait_for_timeout(650)
    assert not v.is_visible("#bandSub")
    assert not v.evaluate("localStorage.getItem('band-set-v1')")
    members.append(["profile-Taylor","Taylor","Vocals","","","active"])
    v.click("#share")
    v.wait_for_selector("#bandSub")
    assert v.is_visible("#newSong")
    v.click("#share")
    v.click("#access")
    v.click("#disconnectBand")
    v.wait_for_selector("#share.login")
    assert not v.evaluate("localStorage.getItem('band-set-v1')")


def reopen_and_copy(p):
    global user
    for name in ["Taylor", "Alex", "Sam"]:
        members.append(["profile-" + name, name, "", "", "", "active"])
    user = "owner"  # Fresh browser without an invitation URL
    v = page()
    user = "editor"
    v.set_input_files("#load", {
        "name": "test.json", "mimeType": "application/json",
        "buffer": json.dumps([dict(title="Private draft", artist="QA", id=0,
            bpm=100, meter=4, seconds=180, text="[C]Example line" * 10)]).encode(),
    })
    v.wait_for_selector("text=Private draft")
    v.click("#share")
    v.click("#pick")
    v.click(".knownSet")
    v.wait_for_selector("#addSelected")
    assert v.is_disabled("#addSelected") and len(rows) == 7
    v.check("#modal input[type=checkbox]")
    v.click("#addSelected")
    v.wait_for_selector('#bandSub:has-text("Synced")')
    assert len(rows) == 8 and rows[-1][0] == "Private draft"
    v.click("#share")
    v.wait_for_selector(".memberPick")
    assert "You" in v.locator(".memberPick").first.inner_text()
    assert v.locator(".memberPick .accountLink").count() == 1
    assert "Owner" in v.locator(".memberPick").nth(1).inner_text()
    assert not v.locator(".memberPick").last.locator(".accountLink").count()
    v.locator(".profile").first.click()
    assert "Your Drive access" in v.inner_text("#memberForm")
    v.click("#cancelMember")
    v.click("#closeLibrary")
    v.click("#choosePlan")
    v.select_option("#collection", "personal")
    v.click("#closeLibrary")
    assert "Private draft" in v.inner_text("#tracks")


def library_panels(p):
    members.append(["member-table-id1", "Player", "Drums", "Drums", "", "active"])

    def check(active):
        assert not p.locator("[role=tablist]").count()
        assert p.locator("header").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        assert p.locator("#libraryPanel[open]").count() == int(active!="songs")
        assert p.evaluate("libraryView()") == active
        assert p.evaluate("document.body.scrollWidth<=innerWidth")
        if active=="songs":
            assert p.get_by_role("button", name="Band", exact=True).is_visible()
            assert "Band" not in p.inner_text("header #share")
        else:
            assert p.locator("#closeLibrary").is_visible()

    p.set_viewport_size({"width": 320, "height": 480})
    check("songs")
    p.click("#searchToggle")
    p.fill("#songFilter", "Test")
    p.locator("#tracks").evaluate("el=>el.scrollTop=70")
    p.wait_for_timeout(100)
    p.click("#choosePlan")
    check("sets")
    p.click("#newPlan")
    p.fill("#planName", "Friday")
    p.click("#modal .close")
    p.wait_for_selector(".resumePlan")
    check("sets")
    p.keyboard.press("Escape")
    p.click("#share")
    p.wait_for_selector(".memberPick")
    check("band")
    p.click(".profile")
    p.click("#modal .close")
    check("band")
    p.click("#access")
    p.click("#modal .close")
    check("band")
    p.mouse.click(2, 180)
    check("songs")
    assert p.input_value("#songFilter") == "Test"
    assert p.locator("#tracks").evaluate("el=>el.scrollTop") == 70
    p.click("#choosePlan")
    check("sets")
    p.select_option("#collection", "personal")
    check("sets")
    p.keyboard.press("Escape")
    p.click("#share")
    p.click(".profile")
    assert "Test 0" in p.inner_text("#faves")
    p.click("#cancelMember")
    p.click("#closeLibrary")
    assert not p.is_visible("#bandSub") and p.is_visible("#drive")
    check("songs")
    p.click("#choosePlan")
    p.select_option("#collection", "band")
    p.click("#closeLibrary")
    assert p.is_visible("#bandSub")


def settings(p):
    p.set_viewport_size({"width": 1280, "height": 900})
    p.click("#more")
    box = p.locator("#settings").bounding_box()
    assert box["height"] < 600 and abs(box["y"] + box["height"] / 2 - 450) < 1
    assert not p.is_visible("#defaultSize")
    p.click("#sizeOptions summary")
    p.fill("#defaultSize", "31")
    assert p.inner_text("#sizeOptions output") == "31 px"
    p.mouse.click(20, 450)
    assert not p.is_visible("#settings")
    assert p.evaluate("document.activeElement.id") == "more"
    p.set_viewport_size({"width": 320, "height": 568})
    p.click("#more")
    assert not p.is_visible("#defaultSize") and p.input_value("#defaultSize") == "31"
    p.click("#info > summary")
    p.click("#info details summary")
    p.locator(".settingsBody").evaluate("e=>e.scrollTop=e.scrollHeight")
    assert p.locator(".settingsBody").evaluate("e=>e.scrollTop>0")
    assert p.locator("#settings .close").bounding_box()["y"] > 0
    p.keyboard.press("Escape")
    p.click("#more")
    assert not p.is_visible("#info a") and p.is_visible("#bandConfig")
    assert not p.is_visible("#privateConfig")
    p.select_option("#theme", "light")
    p.check("#hideChordsDevice")
    assert not p.is_visible("#listCapo")
    p.uncheck("#hideChordsDevice")
    p.select_option("#listCapo", "never")
    p.click("#settings .close")
    p.click("#choosePlan")
    p.select_option("#collection", "personal")
    p.click("#closeLibrary")
    p.click("#more")
    assert p.is_visible("#privateConfig") and not p.is_visible("#bandConfig")
    assert p.input_value("#listCapo") == "never"
    p.select_option("#settings .lang", "he")
    p.wait_for_selector("html[dir=rtl]")
    p.click("#more")
    assert p.locator("#settings").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    p.click("#settings .close")


def roster_grid(p):
    for i in range(7):
        members.append(
            [
                f"profile-device-{i}",
                f"Member {i}",
                "Keyboard Player",
                "",
                "",
                "available",
            ]
        )
    p.click("#share")
    p.wait_for_selector(".memberPick")
    assert p.is_visible("#access") and p.is_visible("#memberSync")
    assert p.locator("#bandOptions").count() == 0
    for w, h in [(320, 568), (375, 680), (560, 380)]:
        p.set_viewport_size({"width": w, "height": h})
        assert p.locator(".memberPick").count() == 7
        tile = p.locator("#addMember").bounding_box()
        assert tile["y"] + tile["height"] <= h
        panel = p.locator("#libraryPanel").bounding_box()
        assert panel["y"] + panel["height"] >= tile["y"] + tile["height"]
    p.locator(".profile").first.click()
    p.wait_for_selector("#memberForm")


def band_members(p):
    global swap, lose_ack

    v = page()
    v.click("#pick")
    v.wait_for_selector("#bandSub")
    v.click("#share")
    v.wait_for_selector('#memberSync:has-text("Synced")', state="attached")
    p.click("#share")
    p.click("#addMember")
    p.fill("#member0", "Sample")
    p.fill("#member2", "Bass")
    p.click("#memberForm .primary")
    p.wait_for_selector('#memberSync:has-text("Synced")', state="attached")
    assert len(members) == 2
    p.click(".memberPick")
    p.wait_for_selector('#memberSync:has-text("Synced")', state="attached")
    print("server", members[-1][5])
    assert members[-1][5] == "playing"
    v.wait_for_selector(".memberPick[aria-pressed=true]", timeout=22000)
    assert "Bass" in v.inner_text(".memberPick")
    v.context.set_offline(True)
    v.click(".memberPick")
    v.context.set_offline(False)
    v.wait_for_selector('#memberSync:has-text("Synced")', state="attached")
    assert members[-1][5] == "available"
    p.click("#memberSync")
    p.wait_for_selector(".memberPick[aria-pressed=false]")
    print("member sync both directions PASS")


def lost_ack(p):
    global swap, lose_ack
    lose_ack = True

    p.wait_for_selector('#status[aria-label="Offline ready"]')

    def detail():
        return p.evaluate(
            """()=>{const data=JSON.parse(localStorage.getItem('band-set-v1'));return {queue:data.queue.length,changes:(data.changes||[]).length,filled:!!data.songs.at(-1).text,rendered:!!list.at(-1).text,status:document.querySelector("#bandSub").textContent}}"""
        )

    p.click("#newSong")
    p.fill("input[name=title]", "My example")
    p.click("#entry .primary")
    p.wait_for_timeout(700)
    print("First request failed after append", len(rows), detail())
    assert len(rows) == 8
    p.context.set_offline(True)
    p.locator(".song").last.click()
    p.click("#adjust")
    p.fill("textarea", "[C]Test content")
    p.click("#entry .primary")
    print("First chart saved offline", detail())
    p.context.set_offline(False)
    p.wait_for_selector('#bandSub:has-text("Synced")', timeout=7500)
    print(
        "After reconnect",
        detail(),
        "pending remote",
        rows[-1][6] == "{comment: Chart pending}",
    )
    assert (
        detail()["filled"] and not detail()["queue"] and "Test content" in rows[-1][6]
    )


def two_tabs(p):
    global swap, lose_ack

    p.wait_for_selector('#status[aria-label="Offline ready"]')
    q = p.context.new_page()
    q.set_default_timeout(5000)
    q.goto(url)
    q.wait_for_selector("#bandSub")
    p.context.set_offline(True)

    def detail():
        return p.evaluate(
            """()=>{const data=JSON.parse(localStorage.getItem('band-set-v1'));return {queue:data.queue.length,meta:(data.pendingMeta||[]).length,songCount:data.songs.length,visible:list.length}}"""
        )

    print("start", detail())
    p.click("#newSong")
    p.fill("input[name=title]", "My sample")
    p.fill("input[name=cue]", "A reminder")
    p.click("#entry .primary")
    p.wait_for_selector("#bandSub.unsent")
    p.click(".cueToggle")
    assert p.inner_text(".listCue") == "A reminder"
    p.click(".cueToggle")
    assert not p.is_visible(".listCue")
    print("after song added", detail())
    q.locator(".song").first.click()
    q.wait_for_selector("#menu")
    print("after other tab plays", detail())
    p.reload()
    p.wait_for_selector("#bandSub")
    print("reloaded", detail())
    assert detail()["queue"] == 1 and detail()["meta"] == 1 and detail()["visible"] == 7


def inherit_capo(p):
    global swap, lose_ack

    def sync():
        p.click("#bandSub")
        p.wait_for_selector('#bandSub:has-text("Synced")')

    def detail():
        return p.evaluate(
            """()=>{const item=list.at(-1);return {count:list.length,capo:item.capo,source:item.sourceCapo,hasGuitar:hasGuitar(item),hasPage:hasPage(item),bpm:item.bpm}}"""
        )

    rows.append(
        [
            "An example",
            "",
            100,
            0,
            180,
            4,
            "Only lyrics here",
            "testUniqueSongKey123456",
            "page",
        ]
    )
    sync()
    print("lyrics only", detail())
    user = "editor"
    v = page()
    v.click("#pick")
    v.wait_for_selector("#bandSub")
    v.locator(".song").last.click()
    if not v.is_visible('button:has-text("Add chords")'):
        v.click("#menu")
    if (
        not v.is_visible('button:has-text("Add chords")')
        and v.locator("#extras summary").count()
    ):
        v.click("#extras summary")
    print("adjust available?", v.is_visible('button:has-text("Add chords")'))
    if v.is_visible('button:has-text("Add chords")'):
        v.click('button:has-text("Add chords")')
        v.fill("textarea", "[C]Only lyrics here")
        v.click("#entrySetup summary")
        v.fill("input[name=bpm]", "95")
        v.select_option("select[name=baseCapo]", "3")
        v.click("#entry .primary")
        v.wait_for_timeout(1000)
        print(
            "editor first chart",
            v.evaluate("[list.at(-1).capo,list.at(-1).sourceCapo]"),
        )
    else:
        raise AssertionError("Missing Add chords")
    sync()
    print("after chart added on 2nd device", detail())
    print("sheet capo", rows[-1][3])
    assert detail()["capo"] == 3 and detail()["bpm"] == 95


def tempo_only(p):
    global swap, lose_ack

    def sync():
        p.click("#bandSub")
        p.wait_for_selector('#bandSub:has-text("Synced")')

    def detail():
        return p.evaluate(
            """()=>{const item=list.at(-1);return {count:list.length,capo:item.capo,source:item.sourceCapo,hasGuitar:hasGuitar(item),hasPage:hasPage(item),bpm:item.bpm}}"""
        )

    rows.append(
        [
            "An example",
            "",
            100,
            0,
            180,
            4,
            "Only lyrics here",
            "testUniqueSongKey123456",
            "page",
        ]
    )
    sync()
    print("lyrics only", detail())
    user = "editor"
    v = page()
    v.click("#pick")
    v.wait_for_selector("#bandSub")
    v.locator(".song").last.click()
    if not v.is_visible('button:has-text("Add chords")'):
        v.click("#menu")
    if (
        not v.is_visible('button:has-text("Add chords")')
        and v.locator("#extras summary").count()
    ):
        v.click("#extras summary")
    print("adjust available?", v.is_visible('button:has-text("Add chords")'))
    if v.is_visible('button:has-text("Add chords")'):
        v.click('button:has-text("Add chords")')
        v.click("#entrySetup summary")
        v.fill("input[name=bpm]", "95")
        v.select_option("select[name=baseCapo]", "3")
        v.click("#entry .primary")
        v.wait_for_timeout(400)
        print(
            "setup after save",
            v.evaluate(
                '[list.at(-1).bpm,JSON.parse(localStorage.getItem("band-set-v1")).changes?.length]'
            ),
        )
        v.click("#toSongs")
        v.wait_for_selector("#bandSub")
        v.click("#bandSub")
        v.wait_for_selector('#bandSub:has-text("Synced")')
        print(
            "setup after sync", v.evaluate("[list.at(-1).bpm,list.at(-1).sourceCapo]")
        )
        print(
            "editor first chart",
            v.evaluate("[list.at(-1).capo,list.at(-1).sourceCapo]"),
        )
    else:
        raise AssertionError("Missing Add chords")
    sync()
    print("after chart added on 2nd device", detail())
    print("sheet capo", rows[-1][3])
    assert detail()["bpm"] == 95


def legacy_placeholders(p):
    for name in ["One", "Two"]:
        rows.append(
            [
                name,
                "",
                100,
                0,
                180,
                4,
                "{comment: Chart pending}",
                "testUniqueSongKeyFor" + name,
                "page",
            ]
        )
    p.click("#bandSub")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    p.locator(".song").nth(6).click()
    p.click("#adjust")
    p.fill("textarea", "[C]Demo")
    p.click("#entry .primary")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    assert "Demo" in rows[-2][6] and "Demo" not in rows[-1][6]


def restore_pending(p):
    p.context.set_offline(True)
    p.click("#newSong")
    p.fill("input[name=title]", "Recover me")
    p.click("#entry .primary")
    p.wait_for_selector("#bandSub.unsent")
    p.wait_for_timeout(300)
    p.evaluate("localStorage.removeItem('band-set-v1')")
    p.context.set_offline(False)
    p.goto(url + "?rejoin#join=" + sid)
    p.click("#pick")
    p.wait_for_selector("#bandSub")
    assert "Recover me" in p.inner_text("#tracks")
    p.click("#bandSub")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    assert rows[-1][0] == "Recover me"


def sorted_sheet(p):
    global swap, lose_ack
    swap = True

    for name in ["Alpha", "Beta"]:
        rows.append(
            [
                name,
                "",
                100,
                0,
                180,
                4,
                "{comment: Chart pending testUniqueSongKeyFor" + name + "}",
                "testUniqueSongKeyFor" + name,
                "page",
            ]
        )
    p.click("#bandSub")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    p.locator(".song").nth(6).click()
    p.click("#adjust")
    p.fill("textarea", "[C]Demo Alpha")
    p.click("#entry .primary")
    p.wait_for_timeout(900)
    print("status", p.inner_text("#bandSub"))
    print("after sorting", [(r[0], "Demo Alpha" in r[6]) for r in rows[-2:]])
    assert rows[-1][0] == "Alpha" and all("Demo Alpha" not in r[6] for r in rows[-2:])


def plan_additions(p):
    global swap, lose_ack

    p.wait_for_selector('#status[aria-label="Offline ready"]')
    p.click("#choosePlan")
    p.click("#newPlan")
    p.fill("#planName", "Sample set")
    p.locator("#choices button").first.click()
    p.click("#orderTab")
    p.click("#savePlan")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    p.wait_for_timeout(200)
    print("initial", len(sets))
    v = page()
    v.click("#pick")
    v.wait_for_selector("#bandSub")
    v.click("#choosePlan")
    v.locator(".pickPlan").last.click()
    p.context.set_offline(True)
    v.context.set_offline(True)
    for a, i in [(p, 1), (v, 2)]:
        a.click("#arrangeSet")
        a.click("#pickTab")
        a.locator(f'#choices button[data-i="{i}"]').click()
        a.click("#orderTab")
        a.click("#savePlan")
        a.wait_for_selector("#bandSub.unsent")
        print(
            "saved",
            a.evaluate("plans.active().songs.map(id=>list.findIndex(s=>s.uid===id))"),
        )
    for a in [p, v]:
        a.context.set_offline(False)
        a.wait_for_selector('#bandSub:has-text("Synced")', timeout=7500)
    p.click("#bandSub")
    p.wait_for_selector('#bandSub:has-text("Synced")')
    for a in [p, v]:
        print(
            "final",
            a.evaluate("plans.active().songs.map(id=>list.findIndex(s=>s.uid===id))"),
            "draft",
            a.evaluate("plans.hasDraft()"),
            a.inner_text("#bandSub"),
        )
    print("revisions on sheet", len(sets))
    assert all(a.evaluate("plans.active().songs.length") == 3 for a in [p, v])


def player(p):
    global swap, lose_ack

    p.set_default_timeout(3500)
    p.locator(".song").first.click()
    p.wait_for_selector("#play")

    def measure():
        return p.evaluate(
            "()=>{const sheet=document.querySelector('#sheet');return [Math.round(sheet.getBoundingClientRect().top),sheet.scrollTop,sheet.clientHeight,Math.round(window.mark.getBoundingClientRect().y),pos.toFixed(4)]}"
        )

    p.locator("#sheet").evaluate("s=>s.scrollTop=600")
    p.wait_for_timeout(200)
    p.evaluate(
        'window.mark=[...document.querySelectorAll(".vocal")].find(x=>x.getBoundingClientRect().y>125);true'
    )
    paused = measure()
    p.click("#play")
    p.wait_for_timeout(100)
    playing = measure()
    p.click("#play")
    p.wait_for_timeout(100)
    print("paused 2", measure())
    p.click("#toSongs")
    p.wait_for_selector("#tracks")
    p.locator(".song").first.click()
    p.wait_for_timeout(100)
    print(
        "after navigating back",
        p.evaluate("document.querySelector('#sheet').scrollTop"),
    )
    assert abs(playing[3] - paused[3]) < 14


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL"))
        for test in [
            adaptive_sync,
            instrument_views,
            fit_gesture,
            public_player,
            reopen_and_copy,
            library_panels,
            song_sheet,
            settings,
            roster_grid,
            band_members,
            lost_ack,
            two_tabs,
            inherit_capo,
            tempo_only,
            sorted_sheet,
            legacy_placeholders,
            restore_pending,
            plan_additions,
            player,
        ]:
            test(setup(browser))
            print("PASS", test.__name__)
            for context in browser.contexts:
                context.close()
        browser.close()

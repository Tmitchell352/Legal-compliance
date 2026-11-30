from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
INDEX=(ROOT/'dist'/'index.html').as_uri()
SHOTS=ROOT/'tests'/'screens'
SHOTS.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    import os;b=p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e.stack)[:400]))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(INDEX);pg.wait_for_timeout(600)
    def shot(n):pg.screenshot(path=str(SHOTS/f'z_{n}.png'))
    def act(sel,w=300):pg.click(sel);pg.wait_for_timeout(w)
    act('button[data-act="start"][data-v="10"]',400)
    # sim a few weeks for storylines
    for i in range(5):act('[data-act="sim"]',900)
    shot('home')
    act('[data-act="pregame"]',500);shot('pregame')
    act('#sheet [data-act="kick"][data-v="4th"]',2600);shot('live1')
    # run until a decision or end, at 10x
    act('[data-act="lspeed"]');act('[data-act="lspeed"]');act('[data-act="lspeed"]')
    dec=False
    for i in range(240):
        pg.wait_for_timeout(250)
        if pg.query_selector('#lvDec .dec'):dec=True;break
        if pg.query_selector('.lvctl [data-act="close"]'):break
    print('decision shown',dec)
    if dec:
        pg.evaluate("document.querySelector('#lvDec').scrollIntoView()");shot('decision');pg.evaluate("scrollTo(0,0)")
        act('#lvDec [data-act="dec"]',800)
    pg.evaluate("document.querySelector('#sheet').scrollTop=0");pg.wait_for_timeout(300);shot('live2')
    act('[data-act="ltab"][data-v="stats"]',300);pg.evaluate("document.querySelector('#lvTab').scrollIntoView()");shot('stats');pg.evaluate("document.querySelector('#sheet').scrollTop=0")
    for i in range(400):
        pg.wait_for_timeout(250)
        if pg.query_selector('#lvDec .dec'):act('#lvDec [data-act="lauto"]',300)
        if pg.query_selector('.lvctl [data-act="close"]'):break
    pg.wait_for_timeout(800);pg.evaluate("document.querySelector('#sheet').scrollTop=0");shot('final')
    act('.lvctl [data-act="close"]',600);print('after:',pg.inner_text('.top small'))
    # call every play mode, then close mid-game
    act('[data-act="pregame"]',400);act('#sheet [data-act="kick"][data-v="all"]',1500)
    for i in range(240):
        pg.wait_for_timeout(250)
        if pg.query_selector('#lvDec [data-act="dec"][data-v="deep"]'):break
        if pg.query_selector('#lvDec .dec'):act('#lvDec [data-act="dec"]',300)  # defensive call / 4th down / PAT
    pg.evaluate("document.querySelector('#lvDec').scrollIntoView()");shot('call')
    act('#lvDec [data-act="dec"][data-v="deep"]',2500);act('#sheet .bar [data-act="close"]',800)
    print('after close mid-game:',pg.inner_text('.top small'),'|',pg.inner_text('#toast'))
    act('[data-act="nav"][data-v="league"]');act('[data-act="nav"][data-v="stories"]');shot('stories')
    # replay from box
    act('[data-act="nav"][data-v="home"]');act('.card[data-act="box"]',400);act('#sheet [data-act="replay"]',2500);shot('replay');act('[data-act="lskip"]',600);act('#sheet .bar [data-act="close"]',400)
    print('errs',errs)
    b.close()

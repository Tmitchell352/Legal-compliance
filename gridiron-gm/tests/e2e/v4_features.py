from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
INDEX=(ROOT/'dist'/'index.html').as_uri()
SHOTS=ROOT/'tests'/'screens'
SHOTS.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    import os;b=p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(INDEX);pg.wait_for_timeout(800)
    def shot(n):pg.screenshot(path=str(SHOTS/f'y_{n}.png'))
    def act(sel,w=300):pg.click(sel);pg.wait_for_timeout(w)
    def nav(v):act('[data-act="nav"][data-v="league"]');act(f'[data-act="nav"][data-v="{v}"]')
    act('button[data-act="start"][data-v="10"]',400);nav('autoplay');act('[data-act="auto"][data-v="1"]',100)
    for i in range(120):
        pg.wait_for_timeout(500)
        if pg.query_selector('#autoMsg') and pg.inner_text('#autoMsg').startswith('Done'):break
    act('[data-act="nav"][data-v="home"]');print('start',pg.inner_text('.top small'))
    act('[data-act="pregame"]',500);act('#sheet [data-act="kick"][data-v="watch"]',1500);shot('live');act('[data-act="lskip"]',600);act('#sheet .bar [data-act="close"]',500);shot('home')
    # extend
    act('[data-act="nav"][data-v="roster"]');act('[data-act="rmode"][data-v="con"]')
    rows=pg.query_selector_all('tr[data-act="pl"]')
    yr=pg.inner_text('.top small').split('·')[-1].strip()
    for r in rows:
        if r.inner_text().strip().endswith(yr):r.click();break
    pg.wait_for_timeout(300)
    if pg.query_selector('#sheet [data-act="extendq"]'):
        act('#sheet [data-act="extendq"]');shot('extend');act('#sheet [data-act="extend"]');print('extend:',pg.inner_text('#toast'))
    if pg.query_selector('#sheet.open'):act('#sheet .bar [data-act="close"]',400)
    act('[data-act="nav"][data-v="stand"]');shot('stand')
    for v in ['drafthist','retired','coach']:nav(v);shot(v)
    nav('pstats');act('[data-act="pgt"]');shot('pergame')
    nav('leaders');pg.select_option('select[data-act="lssel"]',index=1);pg.wait_for_timeout(300);shot('leaders_past')
    act('[data-act="nav"][data-v="home"]');act('[data-act="simall"]',4000);act('[data-act="simall"]',4000);shot('recap')
    print('recap open:',bool(pg.query_selector('#sheet.open')),pg.inner_text('#sheetT'))
    act('#sheet .bar [data-act="close"]',400);act('[data-act="dall"]',4000);shot('resign')
    if pg.query_selector('[data-act="tag"]'):act('[data-act="tag"]');print('tag:',pg.inner_text('#toast'))
    act('[data-act="nav"][data-v="roster"]');act('[data-act="nav"][data-v="coach"]');act('[data-act="firecoach"]');act('#sheet [data-act="firecoach2"]',400);act('[data-act="hirecoach"]',400);print('hire:',pg.inner_text('#toast'));shot('coach2')
    nav('awards');shot('awards')
    print('errs',errs)
    b.close()

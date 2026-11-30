from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
INDEX=(ROOT/'dist'/'index.html').as_uri()
SHOTS=ROOT/'tests'/'screens'
SHOTS.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    import os;b=p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e.stack)[:500]))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(INDEX);pg.wait_for_timeout(600)
    def shot(n):pg.screenshot(path=str(SHOTS/f'x_{n}.png'))
    def act(sel,w=250):pg.click(sel);pg.wait_for_timeout(w)
    def nav(v):act('[data-act="nav"][data-v="league"]');act(f'[data-act="nav"][data-v="{v}"]')
    if pg.query_selector('[data-act="newlg"]'):pass
    # wipe existing league if loaded
    if not pg.query_selector('[data-act="cfg"]'):
        nav('settings');act('[data-act="newlg"]');act('#sheet [data-act="wipe"]',400)
    pg.select_option('select[data-v="diff"]','2');pg.select_option('select[data-v="cap"]','250');shot('setup')
    act('button[data-act="start"][data-v="10"]',300)
    act('[data-act="pregame"]',500);act('#sheet [data-act="kick"][data-v="watch"]',1500);act('[data-act="lskip"]',600);pg.evaluate("document.querySelector('#sheet').scrollTop=99999");pg.wait_for_timeout(200);shot('drives');act('#sheet .bar [data-act="close"]',400)
    for i in range(6):
        act('[data-act="sim"]',300)
        if pg.query_selector('[data-act="accepto"]'):break
    shot('offers')
    if pg.query_selector('[data-act="accepto"]'):act('[data-act="accepto"]',300);print('offer toast',pg.inner_text('#toast'))
    act('[data-act="nav"][data-v="stand"]');act('[data-act="odds"]',600);pg.evaluate("scrollTo(0,99999)");pg.wait_for_timeout(100);shot('odds')
    act('[data-act="nav"][data-v="sched"]');pg.select_option('select[data-act="wksel"]','2');pg.wait_for_timeout(200);shot('sched')
    for v in ['prospects','races','potwl','injuries','upcoming','ach']:
        nav(v);shot(v)
    nav('prospects');act('[data-act="watch"]');act('[data-act="wl"]');shot('watch')
    nav('compare');pg.fill('[data-act="cq"]','a');pg.type('[data-act="cq"]','n');pg.wait_for_timeout(500);act('[data-act="cadd"]');pg.fill('[data-act="cq"]','');pg.type('[data-act="cq"]','jo');pg.wait_for_timeout(500);act('[data-act="cadd"]');shot('compare')
    act('[data-act="nav"][data-v="roster"]');pg.query_selector_all('td[data-act="pl"]')[0].click();pg.wait_for_timeout(300);shot('player');act('#sheet .bar [data-act="close"]')
    nav('settings');act('[data-act="god"]');act('[data-act="nav"][data-v="stand"]');pg.query_selector_all('tr[data-act="team"]')[1].click();pg.wait_for_timeout(300);pg.fill('#t_city','Havana');act('#sheet [data-act="teamsave"]',300);pg.evaluate("document.querySelector('#sheet').scrollTop=0");shot('teamsheet');act('#sheet .bar [data-act="close"]')
    nav('autoplay');act('[data-act="auto"][data-v="3"]',100)
    for i in range(120):
        pg.wait_for_timeout(500)
        t=pg.inner_text('#autoMsg') if pg.query_selector('#autoMsg') else ''
        if t.startswith('Done') or t.startswith('Stopped') or 'fired' in t:break
    print('auto:',t);shot('auto')
    nav('ach');shot('ach2');nav('history');shot('history')
    print('errs',errs)
    b.close()

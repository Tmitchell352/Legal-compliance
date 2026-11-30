from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
INDEX=(ROOT/'dist'/'index.html').as_uri()
SHOTS=ROOT/'tests'/'screens'
SHOTS.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    import os;b=p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e.stack)[:500]))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(INDEX);pg.wait_for_timeout(600)
    pg.click('button[data-v="10"]');pg.wait_for_timeout(200)
    def shot(n):pg.screenshot(path=str(SHOTS/f'w_{n}.png'))
    def act(sel,w=250):pg.click(sel);pg.wait_for_timeout(w)
    act('[data-act="pregame"]',500);act('#sheet [data-act="kick"][data-v="watch"]',1500);shot('live');act('[data-act="lskip"]',600);act('#sheet .bar [data-act="close"]',600)
    act('[data-act="nav"][data-v="roster"]');shot('roster')
    act('[data-act="dmove"][data-v$=":1"]');act('[data-act="rmode"][data-v="con"]');shot('contracts')
    act('[data-act="nav"][data-v="trade"]');pg.query_selector_all('input[type=checkbox]')[0].click();pg.wait_for_timeout(150);act('[data-act="balance"]');shot('trade')
    act('[data-act="back"]');act('[data-act="nav"][data-v="block"]');pg.query_selector_all('input[type=checkbox]')[3].click();pg.wait_for_timeout(150);act('[data-act="offers"]');shot('block')
    for v in ['finances','strategy']:
        act('[data-act="back"]');act(f'[data-act="nav"][data-v="{v}"]');shot(v)
    act('[data-act="nav"][data-v="home"]');act('[data-act="simto"]',3000);shot('home')
    act('[data-act="nav"][data-v="home"]');act('[data-act="simall"]',2500);act('[data-act="simall"]',2500);pg.wait_for_timeout(500);shot('recap');act('#sheet .bar [data-act="close"]',400);shot('draft')
    for v in ['leaders','pstats','tstats','power','bracket','awards','records','hof','history','txs','feats','owner','settings']:
        act('[data-act="nav"][data-v="league"]');act(f'[data-act="nav"][data-v="{v}"]');shot(v)
    act('[data-act="nav"][data-v="home"]');
    if pg.query_selector('[data-act="dtouser"]'):act('[data-act="dtouser"]',2000)
    act('[data-act="dpick"]');act('[data-act="dall"]',2500);shot('resign')
    if pg.query_selector('[data-act="resign"]'):act('[data-act="resign"]')
    act('[data-act="tofa"]',1500);shot('fahome');act('[data-act="nav"][data-v="fa"]');shot('falist')
    act('[data-act="signq"]');shot('signsheet');act('#sheet [data-act="sign"]');print('toast:',pg.inner_text('#toast'))
    if pg.query_selector('#sheet.open'):act('#sheet .bar [data-act="close"]',400)
    act('[data-act="back"]')
    act('[data-act="days"][data-v="30"]',4000);shot('pre')
    # cut down if needed
    for i in range(15):
        if not pg.query_selector('[data-act="startreg"][disabled]'):break
        act('[data-act="nav"][data-v="roster"]');act('[data-act="rmode"][data-v="con"]');
        rows=pg.query_selector_all('tr[data-act="pl"]');rows[-1].click();pg.wait_for_timeout(250)
        act('#sheet [data-act="releaseq"]');act('#sheet [data-act="release"]',400);act('[data-act="nav"][data-v="home"]')
    act('[data-act="startreg"]',1500);shot('reg2')
    act('[data-act="nav"][data-v="roster"]');act('[data-act="rmode"][data-v="depth"]');pg.query_selector_all('td[data-act="pl"]')[0].click();pg.wait_for_timeout(300);shot('player')
    act('#sheet [data-act="close"]');act('[data-act="nav"][data-v="league"]');act('[data-act="nav"][data-v="settings"]');act('[data-act="god"]')
    act('[data-act="nav"][data-v="roster"]');pg.query_selector_all('td[data-act="pl"]')[0].click();pg.wait_for_timeout(300);act('#sheet [data-act="godsave"]',300);shot('god')
    pg.wait_for_timeout(600);pg.reload();pg.wait_for_timeout(800);print('reload:',pg.inner_text('.top small'))
    print('width',pg.evaluate('document.documentElement.scrollWidth'))
    print('errs',errs)
    b.close()

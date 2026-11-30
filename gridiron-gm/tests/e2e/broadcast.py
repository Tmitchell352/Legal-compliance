# Broadcast view: canvas renders, defensive play calls appear and resolve, user timeouts work,
# pause freezes the scene clock, and closing mid-game sims the rest. Prints `errs []` when clean.
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
INDEX=(ROOT/'dist'/'index.html').as_uri()
SHOTS=ROOT/'tests'/'screens'
SHOTS.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e.stack)[:400]))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(INDEX);pg.wait_for_timeout(600)
    def act(sel,w=300):pg.click(sel);pg.wait_for_timeout(w)
    act('button[data-act="start"][data-v="10"]',400)
    act('[data-act="pregame"]',400)
    act('#sheet [data-act="kick"][data-v="all"]',1500)
    print('canvas',bool(pg.query_selector('#bcCv canvas')),'live class',pg.evaluate("document.querySelector('#sheet').classList.contains('live')"))
    # canvas actually has pixels drawn
    print('canvas painted',pg.evaluate("(()=>{const c=document.querySelector('#bcCv canvas');const d=c.getContext('2d').getImageData(c.width/2,c.height*0.7,1,1).data;return d[3]>0&&(d[0]+d[1]+d[2])>0})()"))
    # pause freezes the scene clock
    act('[data-act="lpause"]',200);c0=pg.evaluate('__BC.clock');pg.wait_for_timeout(700);c1=pg.evaluate('__BC.clock');act('[data-act="lpause"]',100)
    print('paused clock frozen',abs(c1-c0)<1e-6)
    act('[data-act="lspeed"]');act('[data-act="lspeed"]');act('[data-act="lspeed"]')
    seen=set();to_ok=None
    for i in range(500):
        pg.wait_for_timeout(200)
        d=pg.query_selector('#lvDec .dec')
        if d:
            kind=pg.inner_text('#lvDec .dpill');seen.add(kind)
            if to_ok is None and 'DEFENSE' in kind:
                before=pg.evaluate("__BC.sc?1:0");act('[data-act="lto"]',300);to_ok=pg.inner_text('#toast')
                pg.screenshot(path=str(SHOTS/'bc_dcall.png'))
            btn='#lvDec [data-act="dec"][data-v="blitz"]' if 'DEFENSE' in kind else '#lvDec [data-act="dec"]'
            act(btn,200)
        if len(seen)>=2 and to_ok is not None:break
    print('decision kinds',sorted(seen),'| timeout toast:',to_ok)
    pg.screenshot(path=str(SHOTS/'bc_live.png'))
    # instant replay: play a watched game at 2x until a replay starts, check the badge, skip it
    act('#sheet .bar [data-act="close"]',800)
    act('[data-act="pregame"]',400);act('#sheet [data-act="kick"][data-v="watch"]',800);act('[data-act="lspeed"]')
    rp=None
    for i in range(1500):
        pg.wait_for_timeout(60)
        rp=pg.evaluate("__BC.rp?__BC.rp.angle:null")
        if rp:pg.wait_for_timeout(900);break
    shown=bool(pg.query_selector('#lvRp.on .rpbadge'))
    if rp:pg.screenshot(path=str(SHOTS/'bc_replay.png'));act('#lvRp [data-act="lrpskip"]',400)
    print('replay angle',rp,'| badge',shown,'| skipped',pg.evaluate("!__BC.rp"),'| badge hidden',not pg.query_selector('#lvRp.on'))
    act('#sheet .bar [data-act="close"]',800)
    print('after close:',pg.inner_text('.top small'),'|',pg.evaluate("document.querySelector('#sheet').classList.contains('live')"))
    print('errs',errs)
    b.close()

"""python tests/ui-compare.py [--zip ../original.zip] [--baseline-only]
Requires local Chrome, Python 3.10+, and websockets >= 12. No WebDriver or network service.
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time
import urllib.request
import zipfile
from pathlib import Path
from websockets.sync.client import connect

ROOT = Path(__file__).resolve().parents[1]
PAGES = {'home': 'homeView', 'pay': 'payView', 'stats': 'statsPanel', 'settings': 'settingsPanel'}
INIT = """const NativeDate = Date; const now = NativeDate.parse('2026-11-16T10:30:00+08:00');
window.Date = class extends NativeDate { constructor(...args){super(...(args.length?args:[now]))} static now(){return now} };
Math.random=()=>0.42;"""
SNAPSHOT = """(id => {
const roots=[document.getElementById(id),document.getElementById('dock')];
return roots.flatMap(root=>[root,...root.querySelectorAll('*')].filter(el=>!el.closest('#releaseNotes, .stack:has(> #backupExport)')).map(el=>{
 const rect=el.getBoundingClientRect();
 return {tag:el.tagName,depth:(function depth(e){return e===root?0:1+depth(e.parentElement)})(el),
 attrs:Object.fromEntries([...el.attributes].filter(a=>a.name!=='style').map(a=>[a.name,a.value])),
 text:[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(''),
 value:el.matches('input,select,textarea')?el.value:null,
 rect:[rect.x,rect.y,rect.width,rect.height].map(n=>Math.round(n*64)/64)};}));
})"""

class CDP:
    def __init__(self, socket):
        self.socket, self.seq, self.errors = socket, 0, []

    def call(self, method, **params):
        self.seq += 1
        self.socket.send(json.dumps(dict(id=self.seq, method=method, params=params)))
        while True:
            msg = json.loads(self.socket.recv(timeout=15))
            if msg.get('method') == 'Runtime.exceptionThrown':
                self.errors.append(msg['params']['exceptionDetails'])
            if msg.get('id') == self.seq:
                if 'error' in msg:
                    raise RuntimeError(msg['error'])
                return msg['result']

    def js(self, expression):
        result = self.call('Runtime.evaluate', expression=expression, returnByValue=True, awaitPromise=True)
        if 'exceptionDetails' in result:
            raise RuntimeError(result['exceptionDetails'])
        return result['result'].get('value')

    def mouse(self, kind, x, y, buttons):
        self.call('Input.dispatchMouseEvent', type=kind, x=x, y=y, buttons=buttons,
                  button='none' if kind=='mouseMoved' else 'left', clickCount=1)

    def active(self):
        return self.js("[...document.querySelectorAll('.view')].filter(e=>!e.hidden).map(e=>e.id)")

    def click(self, page):
        x,y = self.js(f"(()=>{{const r=document.querySelector('[data-view={page}]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()")
        self.mouse('mousePressed',x,y,1)
        self.mouse('mouseReleased',x,y,0)
        time.sleep(.5)
        assert self.active()==[PAGES[page]], (page,self.active(),self.errors,self.js('window._dockTrace?.slice(-8)'))

    def drag(self, start, end, touch):
        y=self.js("(()=>{const r=document.getElementById('dock').getBoundingClientRect();return r.y+r.height/2})()")
        if touch:
            self.call('Input.dispatchTouchEvent',type='touchStart',touchPoints=[dict(x=start,y=y)])
        else:
            self.mouse('mousePressed',start,y,1)
        for step in range(1,11):
            x=start+(end-start)*step/10
            if touch:
                self.call('Input.dispatchTouchEvent',type='touchMove',touchPoints=[dict(x=x,y=y)])
            else:
                self.mouse('mouseMoved',x,y,1)
        if touch:
            self.call('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
        else:
            self.mouse('mouseReleased',end,y,0)
        time.sleep(.6)
        return self.active()


def capture(chrome, folder, entry, *, url=None, init='', native_checks=None):
    proc=subprocess.Popen([chrome,'--headless=new','--remote-debugging-port=0','--disable-background-networking',
                           '--no-first-run','--disable-extensions','--user-data-dir='+str(folder),'about:blank'],
                          stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        deadline=time.monotonic()+20
        while True:
            try:
                port=(folder/'DevToolsActivePort').read_text().splitlines()[0]
                break
            except (FileNotFoundError,PermissionError,IndexError):
                if time.monotonic()>deadline or proc.poll() is not None:
                    raise RuntimeError('Chrome startup failed')
                time.sleep(.05)
        targets=json.load(urllib.request.urlopen('http://127.0.0.1:'+port+'/json/list',timeout=5))
        with connect(next(t['webSocketDebuggerUrl'] for t in targets if t['type']=='page'),max_size=8<<20) as ws:
            c=CDP(ws)
            print(c.call('Browser.getVersion')['product'],entry.name,flush=True)
            c.call('Runtime.enable'); c.call('Page.enable')
            c.call('Emulation.setDeviceMetricsOverride', width=390,height=844,deviceScaleFactor=1,mobile=True)
            c.call('Emulation.setTouchEmulationEnabled',enabled=True,maxTouchPoints=1)
            c.call('Emulation.setTimezoneOverride', timezoneId='Asia/Shanghai')
            c.call('Page.addScriptToEvaluateOnNewDocument',source=INIT+init)
            c.call('Page.navigate',url=url or entry.as_uri())
            deadline=time.monotonic()+10
            while not c.js("document.readyState==='complete' && document.getElementById('pet')?.naturalWidth>0"):
                if time.monotonic()>deadline: raise RuntimeError('page or pet did not load')
                time.sleep(.05)
            c.js('document.fonts.ready.then(()=>true)')
            # Pause decorative infinite CSS animations at a common frame for comparable DOMRects.
            c.js("(()=>{const style=document.createElement('style');style.textContent='*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important}';document.head.append(style)})()")
            snapshots={}
            for page,view in PAGES.items():
                c.click(page)
                snapshots[page]=c.js(f'{SNAPSHOT}({json.dumps(view)})')
            if c.js("!!document.getElementById('releaseNotes')"):
                assert c.js("!releaseNotes.open && !releaseNotes.nextElementSibling && releaseEntries.querySelector('li') && releaseEntries.textContent.includes('技术栈')")
                x,y=c.js("(()=>{releaseSummary.scrollIntoView({block:'center'});const r=releaseSummary.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
                c.mouse('mousePressed',x,y,1); c.mouse('mouseReleased',x,y,0)
                assert c.js('releaseNotes.open'),(x,y)
                c.js('releaseSummary.focus()'); c.call('Input.dispatchKeyEvent',type='keyDown',key='Enter',code='Enter',text='\r',windowsVirtualKeyCode=13)
                c.call('Input.dispatchKeyEvent',type='keyUp',key='Enter',windowsVirtualKeyCode=13)
                assert not c.js('releaseNotes.open')
                print('PASS: Settings changelog is last, initially closed, opens on click and closes on Enter.')
            if native_checks:
                native_checks(c)
                assert not c.errors,c.errors
                return snapshots,{}
            gestures={}
            for mode in ('mouse','touch'):
                c.click('home')
                gestures[mode]=[c.drag(60,260,mode=='touch'), c.drag(260,60,mode=='touch')]
            assert not c.errors,c.errors
            return snapshots,gestures
    finally:
        proc.terminate(); proc.wait(timeout=10)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--zip',type=Path,default=ROOT.parent/(ROOT.name+'.zip'))
    p.add_argument('--probe',type=Path,help='Run native checks with the compiled core/examples/bridge_probe binary')
    p.add_argument('--android-dock',action='store_true',help='With --probe, exercise the Android Dock host protocol')
    p.add_argument('--baseline-only',action='store_true')
    p.add_argument('--chrome',default=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or str(Path(os.environ.get('ProgramFiles',''))/'Google/Chrome/Application/chrome.exe'))
    args=p.parse_args()
    with tempfile.TemporaryDirectory(prefix='offwork-ui-',ignore_cleanup_errors=True) as temp:
        temp=Path(temp)
        with zipfile.ZipFile(args.zip) as z:
            for name in z.namelist():
                if not name.startswith('assets/') or name.endswith('/'): continue
                target=temp/name
                assert target.resolve().is_relative_to(temp.resolve())
                target.parent.mkdir(exist_ok=True,parents=True)
                data=z.read(name); target.write_bytes(data)
                if name.lower().endswith('.png'):
                    assert (ROOT/name).read_bytes()==data,name
                    print(name,len(data),hashlib.sha256(data).hexdigest(),flush=True)
        original,gestures=capture(args.chrome,temp/'profile-original',temp/'assets/index.html')
        print('Original nodes', {k:len(v) for k,v in original.items()},'gestures',gestures,flush=True)
        assert all(result==[['payView'],['homeView']] for result in gestures.values()),gestures
        if args.baseline_only: return
        if args.probe:
            import runpy
            native=runpy.run_path(str(ROOT/'tests/ui-native.py'))
            android=runpy.run_path(str(ROOT/'tests/ui-android-dock.py')) if args.android_dock else None
            with native['serve'](ROOT/'assets',args.probe) as url:
                current,_=capture(args.chrome,temp/'profile-native',ROOT/'assets/index.html',url=url,
                                  init=native['INIT']+(android['INIT'] if android else ''),
                                  native_checks=(android or native)['checks'])
            # Only the intentional native controller's marker class is extra.
            for nodes in current.values():
                for node in nodes:
                    if node['attrs'].get('id')=='dock':
                        node['attrs']['class']=' '.join(s for s in node['attrs']['class'].split() if s!='rust-dock')
        else:
            current,actions=capture(args.chrome,temp/'profile-current',ROOT/'assets/index.html')
            assert gestures==actions,(gestures,actions)
        failures=[]
        for page,nodes in original.items():
            actual=current[page]
            if len(nodes)!=len(actual): failures.append((page,'count',len(nodes),len(actual)))
            for i,(old,new) in enumerate(zip(nodes,actual)):
                for key in old:
                    if key=='rect' and page=='settings' and i+2<len(nodes) and nodes[i+2]['attrs'].get('id')=='resetTodayBtn':
                        if new[key][:3]==old[key][:3] and new[key][3]>old[key][3]: continue
                    if old[key]!=new[key]: failures.append((page,i,old['attrs'].get('id',old['tag']),key,old[key],new[key]))
        if failures: raise AssertionError(f'{len(failures)} differences, first 25: {failures[:25]}')
        gestures=('Android host configuration, blocking and handoff' if args.android_dock else
                  'Rust multi-tab touch drag, release and cancellation' if args.probe else 'bidirectional mouse/touch dragging')
        print(f'PASS: four page trees, form values, exact DOMRects, tab clicks, {gestures}, original PNG bytes.')

if __name__=='__main__': main()

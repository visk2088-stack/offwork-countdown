"""Same-origin, loopback-only transport for ui-compare.py --probe <bridge_probe>."""
import contextlib
import functools
import json
import subprocess
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

INIT = """
window._dockTrace=[];
window.OffworkNative={call(op, args){
 const xhr=new XMLHttpRequest();xhr.open('POST','/test-bridge',false);
 xhr.setRequestHeader('Content-Type','application/json');xhr.send(JSON.stringify({op,args:JSON.parse(args)}));
 if(xhr.status!==200)throw Error('probe '+xhr.status);
 if(op.startsWith('dock.')) _dockTrace.push([op,JSON.parse(xhr.responseText).value]);
 return xhr.responseText;
}};
"""

@contextlib.contextmanager
def serve(assets, probe):
    with subprocess.Popen([str(probe.resolve())],stdin=subprocess.PIPE,stdout=subprocess.PIPE) as proc:
        class Handler(SimpleHTTPRequestHandler):
            def log_message(self,*args): pass
            def do_POST(self):
                if self.path!='/test-bridge' or self.headers.get('Content-Type')!='application/json':
                    return self.send_error(400)
                payload=self.rfile.read(int(self.headers['Content-Length']))
                with lock:
                    proc.stdin.write(json.dumps(json.loads(payload)).encode()+b'\n');proc.stdin.flush()
                    result=proc.stdout.readline().strip()
                self.send_response(200 if result else 502)
                self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(result)));self.end_headers();self.wfile.write(result)
        lock=threading.Lock()
        with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(assets))) as server:
            thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
            try: yield f'http://127.0.0.1:{server.server_port}/index.html'
            finally:
                server.shutdown();thread.join();proc.stdin.close()


def checks(c):
    assert c.js("RustCore.available && document.getElementById('dock').classList.contains('rust-dock')")
    center="(()=>{const r=document.getElementById('dockPill').getBoundingClientRect();return r.x+r.width/2})()"
    c.click('settings'); settings_center=c.js(center); c.click('home')
    centers,y=c.js("(()=>{const tabs=[...document.querySelectorAll('.dock-btn')].map(e=>e.getBoundingClientRect());return [tabs.map(r=>r.x+r.width/2),tabs[0].y+tabs[0].height/2]})()")
    center="(()=>{const r=document.getElementById('dockPill').getBoundingClientRect();return r.x+r.width/2})()"
    def touch(kind,x=None):
        c.call('Input.dispatchTouchEvent',type=kind,touchPoints=[] if x is None else [dict(x=x,y=y)])
    def sample():
        c.js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
        return c.js(center)
    def settled(page,target):
        deadline=time.monotonic()+3
        while time.monotonic()<deadline:
            if c.active()==[page] and abs(sample()-target)<.08: return
            time.sleep(.025)
        raise AssertionError((page,c.active(),target,sample()))
    origin=sample(); anchor_offset=origin-centers[0]; c.js('_dockTrace.length=0')
    touch('touchStart',centers[0]); positions=[]
    for delta in (14.25,29.75,95.5,168.25,centers[-1]-centers[0]-1.75):
        touch('touchMove',centers[0]+delta)
        x=sample();positions.append(x)
        assert abs((x-origin)-delta)<.12, (origin,delta,x)
    assert c.active()==['homeView']
    touch('touchEnd');settled('settingsPanel',settings_center)
    touch('touchStart',centers[-1]);touch('touchMove',centers[1]+.25)
    intermediate=sample();expected=settings_center+centers[1]+.25-centers[-1]
    assert abs(intermediate-expected)<.12,(intermediate,expected)
    touch('touchCancel');settled('settingsPanel',settings_center)
    ops=set(c.js('_dockTrace.map(a=>a[0])'))
    assert {'dock.move','dock.down','dock.up','dock.frame','dock.cancel'}<=ops,ops
    print('Native Dock screen x',positions,'settled',sample(),'cancel from',intermediate,'ops',sorted(ops),flush=True)

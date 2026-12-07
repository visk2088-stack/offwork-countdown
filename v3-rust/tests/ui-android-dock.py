"""Chrome contract tests for the low-frequency Android Dock/WebView handoff."""
INIT="""
window.dockConfigurations=[];
window.OffworkDock={configure(json){window.dockConfigurations.push(JSON.parse(json))}};
"""

def checks(c):
    cfg='dockConfigurations.at(-1)'
    c.click('home')
    initial=c.js(cfg)
    assert initial['index']==0 and not initial['blocked']
    for page in ('home','pay','stats','settings'):
        c.click(page)
        state=c.js(cfg)
        rect=c.js("(()=>{const p=dockPill.getBoundingClientRect();return [p.x+p.width/2,p.top,p.height]})()")
        assert abs(state['left']+state['anchors'][state['index']]-rect[0])<.05,(state,rect)
        assert [state['pillTop'],state['pillHeight']]==rect[1:]
    count=c.js('dockConfigurations.length');c.js("dispatchEvent(new Event('resize'));dispatchEvent(new Event('resize'))")
    assert count==c.js('dockConfigurations.length')
    c.js('offworkDockRefresh()');assert c.js('dockConfigurations.length')==count+1
    revision=c.js(cfg+'.revision')
    c.js(f'offworkDockActive(true,{revision})')
    assert c.js("getComputedStyle(dockPill).visibility==='hidden' && [...dock.querySelectorAll('button')].every(t=>getComputedStyle(t).visibility==='visible')")
    c.js('punchReminder.showModal()'); assert c.js(cfg+'.blocked')
    c.js(f'offworkDockCommit(0,{revision})');assert c.active()==['settingsPanel']
    assert c.js("getComputedStyle(dockPill).visibility==='visible'")
    c.js('androidBack()'); assert not c.js(cfg+'.blocked')
    revision=c.js(cfg+'.revision');c.js(f'offworkDockActive(true,{revision});offworkDockActive(false,{revision})')
    assert c.active()==['settingsPanel'] and c.js("getComputedStyle(dockPill).visibility==='visible'")
    c.js(f'offworkDockActive(true,{revision});offworkDockCommit(1,{revision})');assert c.active()==['payView']
    c.js(f'offworkDockCommit(3,{revision})');assert c.active()==['payView']
    c.call('Emulation.setDeviceMetricsOverride',width=420,height=800,deviceScaleFactor=2,mobile=True)
    c.js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');new=c.js(cfg)
    assert new['viewportWidth']==420 and new['revision']>revision and new['dpr']==2,new
    assert not c.js("_dockTrace.length"),'Unexpected JS per-frame dock operations'
    print('Android contract: four anchors, DOM label visibility, modal blocking, stale callback rejection, cancel, commit, resize, zero JS dock physics calls.')

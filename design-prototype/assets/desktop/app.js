// Sample product: a task board in a desktop window. Replace the data, screens and copy with the project's own.
const PEOPLE=[['Anna Mirova','#7a4fc4'],['Ivan Kern','#1d6fa5'],['Mia Ortega','#a3417f'],['Leo Park','#3c7d4f']]
const COLS=[['Planned',''],['In progress','warn'],['Review','plan'],['Done','ok']]
const T=[['Audience research','Research','info',3,0,'14 Apr',[4,4]],['Map the user journey','Research','info',3,1,'16 Apr',[6,6]],
['Redraw the icon set at 16 and 20 px','Design','plan',2,2,'22 Apr',[9,10]],['Home screen: empty and first-run states','Design','plan',1,0,'24 Apr',[2,5]],
['Onboarding copy, second pass','Content','warn',1,3,'21 Apr',[1,3],1],['Command menu prototype','Product','ok',1,1,'28 Apr',[3,8]],
['Type scale for dense tables','Design','plan',0,2,'30 Apr',[0,4]],['Contrast audit, both themes','Quality','attn',0,0,'2 May',[0,6]],['Component names for handoff','Product','ok',0,3,'5 May',[0,3]],['Notification settings','Product','ok',2,1,'23 Apr',[5,5]]]
const CK=['Collect the current empty states','Agree on tone with content','Draw first-run for a new workspace','Draw empty board and empty search','Check both themes at 125% zoom']
const ring=([a,b])=>`<svg class="ring" viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="none" stroke="var(--line-2)" stroke-width="2.4"/><circle cx="9" cy="9" r="7" fill="none" stroke="var(--ok)" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="${44*a/b} 44"/></svg>`
const person=i=>av(...PEOPLE[i])
const prog=j=>j===3?[s.checks.length,5]:T[j][6]
const card=j=>{const t=T[j];return btn('task.'+j,`<span class="row"><span class="mono faint">LN-${120+j}</span><span class="tag ${t[2]}" style="margin-left:auto">${t[1]}</span></span><span class="t">${t[0]}</span><span class="f"><span class="${t[7]?'late':''}">${icon('calendar','s12')}${t[5]}</span><span class="num">${ring(prog(j))}${prog(j).join('/')}</span>${person(t[4])}</span>`,'pick'+j,'tcard '+(s.item===j&&s.right?'on':''),t[0])}
function board(){
 const list=T.map((_,j)=>j).filter(j=>!s.mine||T[j][4]===0)
 if(s.view)return `<div class="lst" data-scroll="lst"><div class="lr h"><span>ID</span><span>Task</span><span>Type</span><span>Status</span><span>Due</span><span></span></div>${rows(list,j=>btn('row.'+j,`<span class="mono faint">LN-${120+j}</span><span class="trunc" style="font-weight:500">${T[j][0]}</span><span><span class="tag ${T[j][2]}">${T[j][1]}</span></span><span class="row muted"><i class="dot ${COLS[s.cols[j]][1]}"></i>${COLS[s.cols[j]][0]}</span><span class="muted ${T[j][7]?'late':''}">${T[j][5]}</span>${person(T[j][4])}`,'pick'+j,'lr',T[j][0]))}</div>`
 return `<div class="board" data-scroll="b">${rows(COLS,([n,c],i)=>{const l=list.filter(j=>s.cols[j]===i);return `<div class="col" ${id('column.'+i,n+' column')}><header><i class="dot ${c}"></i>${n}<span class="faint num">${l.length}</span>${ib('add.'+i,'plus','new','Add to '+n)}</header><div class="stack">${rows(l,card)}</div></div>`})}</div>`
}
function details(){
 const j=s.item,t=T[j]
 return `<aside class="rp" ${id('details','Task details')} data-scroll="rp"><div class="row" style="height:34px"><span class="mono faint">LN-${120+j}</span><span class="grow"></span>${s.page===1?'':ib('details.open','arrow-up-right','open','Open task')}${ib('details.close','x','right','Close details')}</div>
 <h3 style="font-size:15px;line-height:1.35">${t[0]}</h3>
 <div class="props"><div><span>Status</span><span><i class="dot ${COLS[s.cols[j]][1]}"></i>${COLS[s.cols[j]][0]}</span></div><div><span>Assignee</span><span>${person(t[4])}${PEOPLE[t[4]][0]}</span></div><div><span>Due</span><span class="${t[7]?'late':''}">${t[5]}${t[7]?', 3 days late':''}</span></div><div><span>Priority</span><span><span class="tag ${j%2?'attn':''}">${j%2?'High':'Medium'}</span></span></div><div><span>Project</span><span>App redesign</span></div></div>
 <div><div class="row" style="margin-bottom:8px"><h3>Progress</h3><span class="muted num" style="margin-left:auto">${prog(j).join(' of ')}</span></div><div class="bar"><i style="width:${100*prog(j)[0]/prog(j)[1]}%;background:var(--ok)"></i></div></div>
 <div class="row">${s.page===1?'':btn('details.view','Open task','open','btn sm')}${btn('details.move',s.cols[j]===3?'Reopen':'Move to '+COLS[s.cols[j]+1][0],'move','btn sm '+(s.page===1?'':'primary'))}</div>
 <div><h3 style="margin-bottom:6px">Activity</h3><div class="ev">${person(1)}<span><b>Ivan</b> changed the due date</span><time>2 h</time></div><div class="ev">${person(2)}<span><b>Mia</b> attached 3 frames</span><time>1 d</time></div></div></aside>`
}
function task(){
 const j=s.item,t=T[j]
 return `<div class="chead">${ib('back','arrow-left','0','Back to board')}<span class="muted">App redesign</span><span class="faint">/</span><h1 class="mono">LN-${120+j}</h1><span class="grow"></span>${btn('task.link',icon('link','s14')+'Copy link','copied','btn sm quiet')}<span class="anchor">${ib('task.more','more','menu:task','More actions')}${s.menu==='task'?taskMenu():''}</span>${ib('task.panel','panel-r','right','Details panel',s.right?'on':'')}${btn('complete',icon('check','s14')+(s.cols[j]===3?'Reopen':'Complete'),'finish','btn sm primary')}</div>
 <div class="doc" data-scroll="doc"><div class="docin"><div><h2 ${id('title.1','Task title')}>${t[0]}</h2><p style="margin-top:8px">A new workspace opens to a blank board today. Show people what belongs here and give them one clear next step. The same pattern covers empty search and an empty column.</p>${s.right?'':`<div class="meta" ${id('task.meta','Task summary')}><span><i class="dot ${COLS[s.cols[j]][1]}"></i>${COLS[s.cols[j]][0]}</span><span>${person(t[4])}${PEOPLE[t[4]][0]}</span><span class="${t[7]?'late':''}">${icon('calendar','s12')}${t[5]}</span></div>`}</div>
 <div ${id('checklist','Checklist')}><h3>Checklist <span class="faint num" style="font-weight:400">${s.checks.length} of 5</span></h3><div class="plist" style="overflow:hidden">${rows(CK,(c,i)=>btn('check.'+i,`<span class="cb">${icon('check')}</span>${c}`,'check'+i,'ck '+(s.checks.includes(i)?'on':''),c))}</div></div>
 <div style="display:grid;gap:8px"><h3 style="margin:0">Discussion</h3><div class="msg" ${id('comment.0','Comment by Ivan')}><div class="row">${person(1)}<b style="font-weight:600">Ivan Kern</b><span class="faint">Today, 11:20</span></div><span class="muted">Let’s keep the illustration out. A short sentence and one button is enough here.</span></div>
 <div class="compose" ${id('composer','Comment field')}><textarea class="inp" rows="2" placeholder="Write a comment"></textarea><div class="row">${ib('attach','clip','copied','Attach a file')}${btn('send','Comment','sent','btn sm primary')}</div></div></div></div></div>`
}
// Small picture of the window in the colors of a theme.
const mini=({frame:f,card:c,text:t})=>{const l=`color-mix(in srgb,${t} 18%,${f})`;return `<span class="mini" style="background:${f}"><div>${rows([80,100,60,70],w=>`<i style="background:${l};width:${w}%"></i>`)}</div><div style="background:${c}"><i style="background:${t};width:55%"></i><i style="background:${l}"></i><i style="background:${l};width:80%"></i><i style="background:${l};width:65%"></i></div></span>`}
function settings(){
 return `<div class="doc" data-scroll="set"><div class="docin"><div><h2 ${id('title.2','Settings title')}>Appearance</h2><p style="font-size:13px;margin-top:4px">Theme and how boards are displayed. Changes apply immediately.</p></div>
 <div><h3>Theme</h3><div class="themes">${rows(profile.themes,t=>btn('theme.'+t.id,mini(t.colors)+`<span>${esc(t.name)}</span>`,'theme:'+t.id,'tc '+(s.theme===t.id?'on':'')))}</div></div>
 <div><h3>Boards</h3><div class="plist">${prow('set.ids','Show task IDs','The short code before each title.',sw('sw.ids',s.on.includes('ids'),'flip:ids','Show task IDs'))}${prow('set.week','Week starts on','',`<select class="select" style="width:180px" aria-label="Week starts on"><option>Monday</option><option>Sunday</option></select>`)}${prow('set.wip','Warn about crowded columns','When a column has more tasks than its limit.',sw('sw.wip',s.on.includes('wip'),'flip:wip','Warn about crowded columns'))}</div></div>
 <div><h3>Notifications</h3><div class="plist">${prow('set.mention','Mentions and assignments','',sw('sw.men',s.on.includes('men'),'flip:men','Mentions'))}${prow('set.digest','Daily summary','One message at the start of the day.',sw('sw.dig',s.on.includes('dig'),'flip:dig','Daily summary'))}</div></div></div></div>`
}
const taskMenu=()=>`<div class="menu" ${id('task.menu','Task menu')}>${btn('m.dup',icon('copy','s14')+'Duplicate','copied','mi')}${btn('m.assign',icon('user','s14')+'Change assignee','copied','mi')}<hr>${btn('m.del',icon('trash','s14')+'Delete task','ask','mi err')}</div>`
// ---- window: position and size in desktop pixels, clamped to the work area ----
const MINW=720,MINH=460,PRESET=[['Compact',780,540],['Default',1080,680],['Large',1360,840]]
const area=()=>{const [w,h]=rv.size();return {t:[28,0,30][s.platform],b:h-(s.platform===1?44:0),w,h}}
function rect(){
 const a=area(),H=a.b-a.t;if(s.max)return {x:0,y:a.t,w:a.w,h:H}
 const r=s.win||{w:Math.min(1080,a.w*.8),h:Math.min(680,H*.86)},w=Math.round(Math.max(MINW,Math.min(r.w,a.w))),h=Math.round(Math.max(MINH,Math.min(r.h,H)))
 const x=r.x??(a.w-w)/2,y=r.y??a.t+(H-h)/2.4
 return {x:Math.round(Math.max(120-w,Math.min(x,a.w-120))),y:Math.round(Math.max(a.t,Math.min(y,a.b-38))),w,h}
}
const place=r=>`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`
const sideOn=()=>s.side??rect().w>860
function winDown(e){
 const box=$('.winbox'),el=$('.window'),z=e.target.closest('.rz'),bar=e.target.closest('.titlebar')
 if(!box||e.button||!z&&(!bar||e.target.closest('button')))return
 e.preventDefault();let r=rect(),wide=r.w>860,moved=false;const a=area(),d=z?.dataset.d,x0=e.clientX,y0=e.clientY,k=rv.scale()
 const move=ev=>{const dx=(ev.clientX-x0)/k,dy=(ev.clientY-y0)/k;if(!moved&&Math.hypot(dx,dy)<3)return
  if(!moved){moved=true;el.classList.add('moving');if(s.max){s.max=false;s.win=null;const n=rect(),px=(x0-$('#frame').getBoundingClientRect().left)/k;r={...n,x:px-n.w*px/a.w,y:a.t};el.classList.remove('max')}}
  const n={...r}
  if(!d){n.x+=dx;n.y+=dy}else{
   if(d.includes('e'))n.w=Math.max(MINW,Math.min(r.w+dx,a.w-r.x));if(d.includes('s'))n.h=Math.max(MINH,Math.min(r.h+dy,a.b-r.y))
   if(d.includes('w')){n.w=Math.max(MINW,Math.min(r.w-dx,r.x+r.w));n.x=r.x+r.w-n.w}if(d.includes('n')){n.h=Math.max(MINH,Math.min(r.h-dy,r.y+r.h-a.t));n.y=r.y+r.h-n.h}}
  s.win=n;const q=rect();box.style.cssText=place(q);$('.wsize').textContent=q.w+' × '+q.h
  if(d&&q.w>860!==wide){wide=!wide;s.side=null;el.classList.toggle('sideon',wide);el.classList.toggle('sideoff',!wide)}}
 const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(moved){s.win=rect();render()}}
 addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up)
}
function preset(v){s.hidden=false;s.side=null;if(v===3)s.max=true;else if(v<3){s.max=false;s.win={w:PRESET[v][1],h:PRESET[v][2]}}render()}
function menuHtml(){
 if(s.menu==='tray')return `<div class="menu" style="${s.platform===1?'right:14px;bottom:50px':'right:'+(s.platform?14:150)+'px;top:34px'};width:250px" ${id('tray.menu','Tray menu')}>${btn('tray.window',icon(s.hidden?'eye':'minus','s14')+(s.hidden?'Show Linea':'Hide window'),'hide','mi')}${btn('tray.new',icon('plus','s14')+'New task<span class="k">⌘N</span>','new','mi')}${btn('tray.settings',icon('settings','s14')+'Settings<span class="k">⌘,</span>','2','mi')}<hr>${btn('tray.quit','Quit Linea<span class="k">⌘Q</span>','hide','mi')}</div>`
 return ''
}
function dialogHtml(){
 if(s.dialog==='new')return dialog('dialog.new','New task','It will appear in Planned on App redesign.',`<label class="field">Title<input class="inp" placeholder="What needs to be done?"></label><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><label class="field">Assignee<select class="select"><option>Anna Mirova</option><option>Ivan Kern</option></select></label><label class="field">Due<input class="inp" value="30 Apr"></label></div><label class="field">Description<textarea class="inp" rows="3" placeholder="Optional"></textarea></label>`,`<span class="grow"></span>${btn('dialog.cancel','Cancel','dismiss','btn')}${btn('dialog.create','Create task','created','btn primary')}`)
 if(s.dialog==='ask')return dialog('dialog.delete','Delete this task?','The checklist and comments will be deleted too. This cannot be undone.','',`<span class="grow"></span>${btn('ask.no','Cancel','dismiss','btn')}${btn('ask.yes','Delete task','dismiss','btn danger')}`,'width:400px')
 return ''
}
// Loading, error and empty views. The window around them stays in place.
function renderState(status){
 if(status===1)return `<div class="board" ${id('state.loading','Loading state')}>${rows([3,2,2,3],n=>`<div class="col"><header><span class="skel" style="width:90px;height:12px"></span></header><div class="stack">${rows(Array(n).fill(0),()=>`<div class="tcard" style="display:grid;gap:11px;padding:13px 12px;border:1px solid var(--line);border-radius:9px"><span class="skel" style="width:34%;height:9px"></span><span class="skel" style="width:88%;height:12px"></span><span class="skel" style="width:52%;height:9px"></span></div>`)}</div></div>`)}</div>`
 return status===2?errorBox('The board didn’t load','Your changes are saved on this device. Check the connection and try again.'):emptyBox('todo','No tasks yet','Add the first task and drag it across the columns as work moves on.','New task')
}

let toastTimer
const initialState={view:0,mine:false,item:3,right:false,side:null,win:null,menu:'',dialog:'',toast:'',hidden:false,max:false,checks:[0,1],cols:T.map(t=>t[3]),on:['ids','men']}
const hooks={
 onPointerDown:winDown,
 onDoubleClick(e){if(e.target.closest('.titlebar')&&!e.target.closest('button')){s.max=!s.max;s.side=null;render()}},
 onResize(){const b=$('.winbox');if(!b)return;b.style.cssText=place(rect());const o=sideOn();b.firstChild.classList.toggle('sideon',o);b.firstChild.classList.toggle('sideoff',!o)},
 onScreen(){s.hidden=false;s.menu=s.dialog=''},
 exportState:()=>({hidden:false,menu:'tray',dialog:'',right:true}),
 controls(){const r=rect(),i=s.max?3:!s.win?1:PRESET.findIndex(p=>p[1]===r.w&&p[2]===r.h);return rv.select('Window',[...PRESET.map(p=>p[0]),'Maximized',...(i<0?[`Custom ${r.w} × ${r.h}`]:[])],i<0?4:i,'preset(+this.value)')}
}
function act(a){
  s.menu=a.startsWith('menu:')&&s.menu!==a.slice(5)?a.slice(5):''
  if(a.startsWith('pick')){const j=+a.slice(4);if(s.item===j&&s.right&&!s.page){s.page=1;s.right=rect().w>1180}else s.right=true;s.item=j}
  if(a.startsWith('view'))s.view=+a.slice(4)
  if(a==='mine')s.mine=!s.mine
  if(a==='right')s.right=!s.right
  if(a==='hide')s.hidden=!s.hidden
  if(a==='max'){s.max=!s.max;s.side=null}
  if(a==='side')s.side=!sideOn()
  if(a==='open'){s.page=1;s.right=rect().w>1180}
  if(a==='move'||a==='finish')s.cols[s.item]=s.cols[s.item]===3?1:a==='finish'?3:s.cols[s.item]+1
  if(a.startsWith('check')){const i=+a.slice(5);s.checks=s.checks.includes(i)?s.checks.filter(x=>x!==i):[...s.checks,i]}
  if(a.startsWith('flip:')){const k=a.slice(5);s.on=s.on.includes(k)?s.on.filter(x=>x!==k):[...s.on,k]}
  if(a.startsWith('theme:'))s.theme=a.slice(6)
  if(a==='new'||a==='ask')s.dialog=a
  if(['dismiss','created'].includes(a))s.dialog=''
  if(['created','copied','sent'].includes(a)){s.toast={created:'Task created',copied:'Done',sent:'Comment added'}[a];if(a==='sent')$('#frame .compose textarea').value='';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{s.toast='';render()},2600)}
}
function renderApp(){
  const mac=s.platform===0,tray=`<button ${id('tray.icon','Tray icon')} class="traybtn" data-act="menu:tray" aria-label="Linea menu" aria-expanded="${s.menu==='tray'}">${icon('layers','s14')}</button>`
  const sys=mac?`<div class="menubar" ${id('os.bar','Menu bar')}><b>Linea</b><span>File</span><span>Edit</span><span>View</span><span>Window</span><span>Help</span><div class="sysr">${tray}${icon('wifi','s14')}<span>Fri 24 Apr</span><span class="num">12:30</span></div></div>`
  :`<div class="taskbar" ${id('os.bar','Taskbar')}>${btn('os.grid',icon('grid','s18'),'noop','tapp','Start')}${btn('os.files',icon('folder','s18'),'noop','tapp','Files')}${btn('os.app',icon('layers','s18'),'hide','tapp on','Linea')}<div class="sysr" style="gap:10px">${tray}<span class="num">12:30${s.platform===1?'<br>24.04.2026':'&ensp;24 Apr'}</span></div></div>`
  const pref=s.page===2,main=s.status?`<div class="chead"><h1>App redesign</h1></div>${renderState(s.status)}`:s.page===1?task():pref?settings():`<div class="chead"><h1 ${id('title.0','Board title')}>App redesign</h1><div class="seg" ${id('view','View switcher')}>${btn('view.board',icon('columns','s14')+'Board','view0',s.view?'':'on')}${btn('view.list',icon('list','s14')+'List','view1',s.view?'on':'')}</div><span class="grow"></span>${btn('filter',icon('filter','s14')+'My tasks','mine','btn sm '+(s.mine?'primary':'quiet'))}${ib('toggle.right','panel-r','right','Details panel',s.right?'on':'')}${btn('new',icon('plus','s14')+'New task','new','btn sm primary')}</div>${board()}`
  const side=pref?`<nav class="side" ${id('sidebar','Settings navigation')}>${btn('prefs.back',icon('arrow-left','s14')+'Back to board<span class="grow"></span><span class="kbd">Esc</span>','0','nv')}<div class="sec">PERSONAL</div>${rows([['palette','Appearance'],['bell','Notifications'],['keyboard','Shortcuts']],([i,n],k)=>btn('prefs.'+k,icon(i,'s14')+n,'noop','nv '+(k?'':'on')))}<div class="sec">WORKSPACE</div>${rows([['users','Members'],['shield','Access'],['zap','Integrations']],([i,n],k)=>btn('prefs.w'+k,icon(i,'s14')+n,'noop','nv'))}</nav>`
  :`<nav class="side" ${id('sidebar','Sidebar')}><button class="search" ${id('search','Search')} data-act="noop">${icon('search','s14')}<span class="grow">Search</span><span class="kbd">${mac?'⌘K':'Ctrl K'}</span></button><div class="navs">${btn('nav.inbox',icon('inbox','s14')+'Inbox<span class="c" style="color:var(--attn-text)">3</span>','noop','nv')}${btn('nav.mine',icon('todo','s14')+'My tasks<span class="c">'+T.filter(t=>t[4]===0).length+'</span>','mine','nv '+(s.mine?'on':''))}${btn('nav.cal',icon('calendar','s14')+'Calendar','noop','nv')}</div><div class="sec">Projects${ib('proj.add','plus','noop','New project')}</div>
  <div class="nv" style="color:var(--text);font-weight:600"><span class="sq" style="background:#6a55c2">S</span>Studio Nord</div><div class="kids">${btn('proj.0',icon('columns','s14')+'App redesign<span class="c">10</span>','0','nv on')}${btn('proj.1',icon('columns','s14')+'Website<span class="c">6</span>','noop','nv')}${btn('proj.2',icon('columns','s14')+'Brand library<span class="c">2</span>','noop','nv')}</div><div class="nv" style="color:var(--text);font-weight:600"><span class="sq" style="background:#b0472f">M</span>Motion Club</div>
  <span class="grow"></span>${btn('nav.settings',icon('settings','s14')+`Settings<span class="grow"></span><span class="kbd">${mac?'⌘,':'Ctrl ,'}</span>`,'2','nv')}<div class="nv" style="margin-top:4px">${person(0)}<span style="color:var(--text)">Anna Mirova</span></div></nav>`
  const win=s.hidden?'':`<div class="winbox" style="${place(rect())}"><div class="window ${s.max?'max':''} ${sideOn()?'sideon':'sideoff'}" ${id('window','Linea window')}><div class="titlebar"><div class="lead">${mac?`<div class="traffic" ${id('window.mac','Window controls')}><button aria-label="Close" data-act="hide"></button><button aria-label="Minimize" data-act="hide"></button><button aria-label="Zoom" data-act="max"></button></div>`:''}<span class="mark">${icon('layers')}</span>Linea${ib('toggle.side','panel-l','side','Sidebar')}</div><div class="tabs">${btn('tab.0',icon('columns','s14')+'<span class="trunc">App redesign</span>','0','tab '+(s.page===0?'on':''))}${pref?btn('tab.2',icon('settings','s14')+'Settings','2','tab on'):btn('tab.1',`<i class="dot ${COLS[s.cols[s.item]][1]}"></i><span class="trunc">${T[s.item][0]}</span>`,'1','tab '+(s.page===1?'on':''))}</div>${mac?'':`<div class="caption" ${id('window.caption','Window controls')}><button aria-label="Minimize" data-act="hide">${icon('minus','s14')}</button><button aria-label="Maximize" data-act="max">${icon('square','s12')}</button><button aria-label="Close" data-act="hide">${icon('x','s14')}</button></div>`}</div>
  <div class="wbody"><nav class="rail" ${id('rail','Navigation rail')}>${ib('rail.boards','columns','0','Boards',pref?'':'on')}${ib('rail.chart','chart','noop','Reports')}${ib('rail.docs','book','noop','Documents')}<span class="grow"></span>${ib('rail.help','help','noop','Help')}${ib('rail.settings','settings','2','Settings',pref?'on':'')}</nav>${side}<section class="main">${main}</section>${s.right&&!pref&&!s.status?details():''}</div>
  <footer class="status" ${id('status','Status bar')}><span><i class="dot ok"></i>All changes saved</span><span>Studio Nord</span><span class="r num">${s.cols.filter(c=>c===3).length} of ${T.length} tasks done</span></footer><span class="wsize">${rect().w} × ${rect().h}</span>${dialogHtml()}${s.toast?toast(s.toast):''}</div>${s.max?'':rows(['n','s','e','w','nw','ne','sw','se'],d=>`<i class="rz d-${d}" data-d="${d}"></i>`)}</div>`
  return sys+win+menuHtml()
}

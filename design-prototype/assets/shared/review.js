// Review panel. Project code uses only `s` (state), `render()`, `scheme()` and rv.size(), rv.scale(), rv.select().
// app.js may define: initialState, act(action), renderState(status) and `hooks` (see references/workflow.md).
let s
const render=()=>rv.render(),scheme=()=>rv.theme().scheme
const rv=(()=>{
const hook=typeof hooks==='undefined'?{}:hooks,{themes}=profile
const top=$('#top'),foot=$('#foot'),side=$('#side'),stage=$('#stage'),frame=$('#frame')
const sizes=profile.sizes||platforms.map(()=>[profile.width,profile.height])
const base={page:0,platform:0,item:0,status:0,theme:themes[0].id,w:profile.width,h:profile.height,custom:false}
const initial={...base,...(typeof initialState==='undefined'?{}:initialState)}
const states=['Default','Loading','Error','Empty'],zooms=['Fit','50%','75%','100%','150%','200%']
const statusKeys=['open','review','resolved'],statusNames=['Open','In review','Resolved']
const file='feedback.json',storageKey=designId()+':feedback',mac=/Mac|iP/.test(navigator.platform)
let mode=0,zoom=0,scale=1,comments=[],revision='',online=false,busy=false,filter=0
let focusId='',edited='',draft='',gone=[],query='',timer
function designId(){return profile.designId}
const theme=()=>themes.find(t=>t.id===s.theme)||themes[0]
const slug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-')

// ---- state: comes from links and imported files, so every value is checked ----
const plain=v=>v===null||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||typeof v==='string'&&/^[\w .:+()-]{0,80}$/.test(v)
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<200&&Object.entries(v).every(([k,x])=>/^[\w-]{1,40}$/.test(k)&&plain(x))
function clean(value,sample){
 const ok=sample===null?plain(value)||record(value):Array.isArray(sample)?Array.isArray(value)&&value.length<500&&value.every(plain):typeof sample==='object'?record(value):typeof value===typeof sample&&plain(value)
 if(!ok)throw Error('Invalid state')
 return structuredClone(value)
}
function validate(x){
 if(!x||typeof x!=='object')throw Error('Invalid state')
 x={...x}
 if(!('theme' in x)&&'dark' in x)x.theme=(x.dark===true&&themes[1]||themes[0]).id
 const y=Object.fromEntries(Object.entries(initial).map(([k,v])=>[k,k in x?clean(x[k],v):structuredClone(v)]))
 const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
 if(!int(y.page,screens.length)||!int(y.platform,platforms.length)||!int(y.item,profile.itemCount)||!int(y.status,4)||![y.w,y.h].every(v=>int(v,4097)&&v>=180)||!themes.some(t=>t.id===y.theme))throw Error('Invalid state')
 return hook.validate?hook.validate(y,x):y
}
function readHash(){
 const hash=location.hash.slice(1)
 if(hash.startsWith('screen='))return {...structuredClone(initial),page:Math.max(0,screens.indexOf(new URLSearchParams(hash).get('screen')))}
 try{return validate(JSON.parse(decodeURIComponent(hash)))}catch{return structuredClone(initial)}
}
// Opens a saved state. An outdated one must not leave a broken page behind.
function restore(state){
 const before=s
 try{s=validate(state);paint();return true}catch{s=before;paint();notify('This screen has changed since the comment was left');return false}
}
addEventListener('hashchange',()=>{if(location.hash.startsWith('#screen=')){s=readHash();reset();paint()}})

// ---- canvas ----
function size(){
 if(s.custom)return [s.w,s.h]
 if(hook.size)return hook.size()
 const [w,h]=sizes[s.platform]
 if(!profile.fill?.includes(platforms[s.platform]))return [w,h]
 const gap=project==='desktop'?0:48
 return [Math.max(w,stage.clientWidth-gap),Math.max(h,stage.clientHeight-gap)].map(n=>Math.min(4096,Math.round(n)))
}
function fit(){
 const [w,h]=size(),gap=hook.gap??(project==='desktop'&&!s.custom?0:{watch:110,mobile:44}[project]??36)
 scale=[0,.5,.75,1,1.5,2][zoom]||Math.max(.1,Math.min((stage.clientWidth-gap)/w,(stage.clientHeight-gap)/h,{watch:2.4,game:1.4}[project]??1))
 Object.assign(frame.style,{width:w+'px',height:h+'px',transform:`scale(${scale})`,left:Math.max(0,(stage.clientWidth-w*scale)/2)+'px',top:Math.max(0,(stage.clientHeight-h*scale)/2)+'px'})
 pins()
}
new ResizeObserver(()=>{if(!s)return;fit();hook.onResize?.();pins()}).observe(stage)
const vars=()=>Object.entries(theme().colors).map(([k,v])=>`--${k}:${v}`).join(';')
const overlays='.menu,.dlg,.scrim,.dim,.pan,.sheet,.toast'
const overlayKey=e=>e.className+(e.dataset.designId||'')
function fallback(){return `<div style="height:100%;display:grid;padding:28px">${s.status===1?skeleton(['40%',28],['100%',90],['100%',90],['70%',16]):s.status===2?errorBox('Something went wrong','Check the connection and try again.'):emptyBox('inbox','Nothing here yet','New items will appear here.','Add an item')}</div>`}
function paint(){
 const app=$('#frame .app'),same=app?.dataset.screen===String(s.page)
 const scrolls=all('#frame [data-scroll]').map(e=>[e.dataset.scroll,e.scrollTop])
 const inputs=()=>all('#frame :is(input,textarea)').map((e,i,l)=>{const k=e.closest('[data-design-id]')?.dataset.designId;return [k+':'+l.slice(0,i).filter(o=>o.closest('[data-design-id]')?.dataset.designId===k).length,e]})
 const typed=same?inputs().map(([k,e])=>[k,e.value,e.checked]):[]
 const active=frame.contains(document.activeElement)?document.activeElement:null
 const caret=active&&inputs().find(([,e])=>e===active)?.[0],focused=active?.dataset.designId,range=caret&&[active.selectionStart,active.selectionEnd]
 const shown=new Set(all('#frame :is('+overlays+')').map(overlayKey))
 if(!s.custom)[s.w,s.h]=size()
 const content=s.status&&typeof renderState!=='function'?fallback():renderApp()
 frame.innerHTML=`<div class="app ${project}" data-screen="${s.page}" data-theme="${s.theme}" data-scheme="${theme().scheme}" data-platform="${slug(platforms[s.platform])}" style="${vars()};${hook.style?.()||''}" ${id('screen.'+s.page,screens[s.page])}>${content}</div>`
 all('#frame :is('+overlays+')').forEach(e=>{if(shown.has(overlayKey(e)))e.style.animation='none'})
 for(const [k,y] of scrolls){const e=all('#frame [data-scroll]').find(e=>e.dataset.scroll===k);if(e)e.scrollTop=y}
 const now=new Map(inputs());for(const [k,v,c] of typed){const e=now.get(k);if(e&&e.type!=='file'){e.value=v;e.checked=c}}
 if(caret&&now.get(caret)){const e=now.get(caret);e.focus({preventScroll:true});try{e.setSelectionRange(...range)}catch{}}
 else if(focused)find(focused)?.focus({preventScroll:true})
 try{history.replaceState(null,'','#'+encodeURIComponent(JSON.stringify(s)))}catch{}
 document.body.classList.toggle('picking',mode>0);side.hidden=!mode
 toolbar();fit()
 if(mode===1)review();if(mode===2)inspect();mark()
}

// ---- toolbar ----
const select=(name,list,value,handler)=>`<label class="rv-l">${name==='Zoom'?'':name}<select class="rv-s" aria-label="${name}" title="${name}" onchange="${handler}">${rows(list,(t,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(t)}</option>`)}</select></label>`
function toolbar(){
 const open=comments.filter(c=>c.status!=='resolved').length,[w,h]=size(),t=theme()
 top.innerHTML=`<div class="l"><b>${esc(brand)}</b><span class="rv-chip">v${version}</span></div>
 <div class="rv-seg">${rows([['eye','Preview'],['message','Comment'],...(approved?[['layers','Specification']]:[])],([i,l],n)=>`<button class="${mode===n?'on':''}" aria-pressed="${mode===n}" onclick="rv.setMode(${n})">${icon(i,'s14')}${l}${n===1&&open?`<em>${open}</em>`:''}</button>`)}</div>
 <div class="r">${themes.length===2?`<button class="rv-b" title="Switch theme" onclick="rv.set({theme:'${themes.find(x=>x!==t).id}'})">${icon(t.scheme==='dark'?'moon':'sun','s14')}<span class="t">${esc(t.name)}</span></button>`:themes.length>2?select('Theme',themes.map(x=>x.name),themes.indexOf(t),'rv.set({theme:profile.themes[+this.value].id})'):''}<button class="rv-b" title="Copy link to this screen" aria-label="Copy link to this screen" onclick="rv.copy(location.href)">${icon('link','s14')}</button><button class="rv-b" title="Hide controls, Esc to return" aria-label="Hide controls" onclick="rv.bare(true)">${icon('maximize','s14')}</button></div>`
 foot.innerHTML=select('Screen',screens,s.page,'rv.go(+this.value)')+select('Platform',platforms,s.platform,'rv.platform(+this.value)')+(hook.controls?.()||'')+select('State',states,s.status,'rv.set({status:+this.value})')+select('Zoom',zooms,zoom,'rv.zoom(+this.value)')
 +`<button class="rv-b rv-chip" title="Set a custom size" onclick="rv.resize()">${s.custom?'Custom ':''}${w} × ${h}</button>${['website','game'].includes(project)?`<button class="rv-b" title="Swap width and height" aria-label="Swap width and height" onclick="rv.set({custom:true,w:${h},h:${w}})">${icon('refresh','s14')}</button>`:''}<button class="rv-b" title="Reset the view, comments stay" aria-label="Reset the view" onclick="rv.clear()">${icon('rotate-ccw','s14')}</button>`
}
function set(patch){Object.assign(s,patch);paint()}
function go(page){s.page=page;s.status=0;hook.onScreen?.();reset();paint()}
function platform(i){s.platform=i;s.custom=false;hook.onPlatform?.();paint()}
function resize(){
 const pair=prompt('Width × height, 180 to 4096',size().join('x'))?.split(/[xX\u0445× ]+/).map(Number)
 if(!pair)return
 try{s=validate({...s,w:pair[0],h:pair[1],custom:true});paint()}catch{notify('Use two numbers from 180 to 4096')}
}
function bare(on){document.body.classList.toggle('bare',on);const b=$('#reveal');b.hidden=!on;b.innerHTML=icon('eye','s14')+'Show controls';b.onclick=()=>bare(false);if(on)mode=0;paint()}
function setMode(m){mode=m;reset();paint()}
function reset(){focusId=edited=draft=''}
function notify(text){const o=$('#toast');o.textContent=text;o.hidden=false;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,3600)}
async function copy(text){try{await navigator.clipboard.writeText(text);notify('Copied')}catch{prompt('Copy the text',text)}}
function download(name,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

// ---- input ----
const elements=()=>all('#frame [data-design-id]'),key=e=>e?.dataset.designId,find=k=>elements().find(e=>key(e)===k)
const parent=e=>e?.parentElement.closest('#frame [data-design-id]')
function mark(el=find(focusId)){all('.pick').forEach(e=>e.classList.remove('pick'));if(mode)el?.classList.add('pick')}
function pick(k){edited=draft='';focusId=k;mark();if(mode===1){review();pins();focusNote()}else inspect()}
frame.onpointermove=e=>{if(mode)mark(e.target.closest('[data-design-id]'))}
frame.onpointerleave=()=>mark()
let swiped=NaN
frame.onpointerdown=e=>{
 if(mode)return
 swiped=['mobile','watch'].includes(project)&&!e.target.closest('.scrim,.companion,.dock,input,textarea')?e.clientX:NaN
 hook.onPointerDown?.(e)
}
frame.ondblclick=e=>{if(!mode)hook.onDoubleClick?.(e)}
frame.onclick=e=>{
 const el=e.target.closest('[data-design-id]')
 if(mode){if(el){e.preventDefault();pick(key(el))}return}
 const dx=e.clientX-swiped
 if(Math.abs(dx)>55){swiped=NaN;return go((s.page+(dx<0?1:screens.length-1))%screens.length)}
 const a=e.target.closest('[data-act]')?.dataset.act
 if(a===undefined){if($('#frame .menu')||e.target.classList.contains('scrim'))run('dismiss');return}
 run(a)
}
// A number opens a screen, `retry` leaves a state, anything else goes to act() and is painted afterwards.
function run(a){
 if(a==='retry')s.status=0
 else if(/^\d+$/.test(a)&&+a<screens.length){s.page=+a;s.status=0;hook.onScreen?.()}
 else act(a)
 paint()
}
frame.oncontextmenu=e=>{const el=e.target.closest('[data-design-id]');if(mode||!el||document.body.classList.contains('bare'))return;e.preventDefault();mode=1;focusId=key(el);edited=draft='';paint();focusNote()}
document.onkeydown=e=>{
 if(e.target.id==='note'){
  if(e.key==='Escape')cancel()
  if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();submit()}
  return
 }
 if(e.key!=='Escape')return
 if($('#sheet'))$('#sheet').remove()
 else if(!mode&&$('#frame :is(.menu,.dlg,.sheet)'))run('dismiss')
 else if(document.body.classList.contains('bare'))bare(false)
}

// ---- comments ----
function pins(){
 all('.pin').forEach(e=>e.remove())
 if(mode!==1)return
 const box=stage.getBoundingClientRect(),view=frame.getBoundingClientRect(),taken={}
 comments.forEach((c,i)=>{
  if(c.screen!==screens[s.page]||c.status==='resolved'||(c.state.status||0)!==s.status||hook.sameView&&!hook.sameView(c.state))return
  const r=find(c.elementId)?.getBoundingClientRect()
  if(!r||r.bottom<view.top||r.top>view.bottom)return
  const n=taken[c.elementId]=(taken[c.elementId]??-1)+1,p=document.createElement('button')
  p.className='pin'+(edited===c.id?' cur':'');p.textContent=i+1;p.title=c.message;p.onclick=()=>edit(i)
  p.style.left=Math.max(4,r.left-box.left+stage.scrollLeft-6+27*n)+'px';p.style.top=Math.max(4,Math.max(view.top,r.top)-box.top+stage.scrollTop-10)+'px'
  stage.append(p)
 })
}
frame.addEventListener('scroll',pins,true)
function check(data){
 if(!Array.isArray(data))throw Error('Expected a list of comments')
 for(const c of data)if(!c.state||typeof c.state!=='object'||c.designId!==designId()||c.project!==project||!statusKeys.includes(c.status)||![c.message,c.id,c.elementId,c.screen].every(t=>typeof t==='string')||!Array.isArray(c.replies))throw Error('These comments belong to another prototype or have a different format')
 return data
}
async function init(){
 s=readHash()
 try{
  if(location.protocol==='file:')comments=check(JSON.parse(localStorage.getItem(storageKey)||'[]'))
  else{const data=await (await fetch(file)).json();comments=check(data.comments);revision=data.revision;online=true}
 }catch{notify('Comments could not be loaded. Export new ones before closing the page.')}
 try{paint()}catch(e){s=structuredClone(initial);paint();notify('The link points to an outdated state')}
}
async function save(next){
 if(busy)return false
 busy=true
 try{
  if(online){
   const res=await fetch(file,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,comments:next})})
   if(!res.ok)throw Error(res.status===409?'Comments changed elsewhere. Copy your text and reload the page.':'The file could not be written.')
   revision=(await res.json()).revision
  }else try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{notify('Kept in memory only. Download the JSON.')}
  comments=next;return true
 }catch(e){notify('Not saved. '+e.message);return false}finally{busy=false}
}
const after=()=>{reset();toolbar();if(mode===1)review();mark();pins()}
async function submit(){
 const message=draft.trim(),old=comments.find(c=>c.id===edited)
 if(!message)return
 if(old&&old.message===message)return after()
 const next=old?comments.map(c=>c===old?{...c,message,status:'open',editedAt:new Date().toISOString()}:c)
 :comments.concat({project,designId:designId(),id:crypto.randomUUID(),designVersion:version,screen:screens[s.page],platform:platforms[s.platform],theme:s.theme,elementId:focusId,label:labels[focusId],state:structuredClone(s),message,status:'open',replies:[]})
 if(await save(next))after()
}
const cancel=()=>after()
function show(i){const c=comments[i];reset();if(!restore(c.state))return;reveal(c.elementId)}
function edit(i){
 const c=comments[i],here=c.screen===screens[s.page]&&(c.state.status||0)===s.status&&find(c.elementId)
 reset();if(!here)restore(c.state)
 edited=c.id;draft=c.message;focusId=c.elementId;review();mark();pins()
 $('.rv-card.act')?.scrollIntoView({block:'nearest'});focusNote()
}
function reveal(k){const el=find(k);mark(el);if(el)el.scrollIntoView({block:'nearest',inline:'nearest'});else notify('This element is missing from this version');pins()}
async function resolve(i){if(await save(comments.map((c,j)=>j===i?{...c,status:c.status==='resolved'?'open':'resolved'}:c)))after()}
async function remove(i){const c=comments[i];if(await save(comments.filter((_,j)=>j!==i))){gone.push({c,at:i});after()}}
async function undo(n){const {c,at}=gone[n],next=[...comments];next.splice(Math.min(at,next.length),0,c);if(await save(next)){gone.splice(n,1);after()}}
async function load(f){
 if(!f)return
 try{
  const data=check(JSON.parse(await f.text())),map=new Map(comments.map(c=>[c.id,c]))
  if(data.some(c=>map.has(c.id))&&!confirm('Update matching comments?'))return
  data.forEach(c=>map.set(c.id,c));if(await save([...map.values()]))after()
 }catch(e){notify(e.message)}
}
const focusNote=()=>{const t=$('#note');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}}
function type(text){draft=text;$('#save').disabled=!text.trim()}
const field=()=>`<textarea id="note" rows="4" aria-label="Comment" placeholder="What should change?" oninput="rv.type(this.value)">${esc(draft)}</textarea><div class="rv-r"><button id="save" class="rv-b solid" onclick="rv.submit()" ${draft.trim()?'':'disabled'}>Save</button><button class="rv-b" onclick="rv.cancel()">Cancel</button><span class="rv-k">${mac?'⌘':'Ctrl'} Enter</span></div>`
const time=t=>{const d=new Date(t);return Number.isNaN(+d)?'':' '+d.toLocaleString('en-GB',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}
function card(c,i){
 const head=`<span class="rv-n">${i+1}</span><b>${esc(c.label||c.elementId)}</b>`
 if(edited===c.id)return `<div class="rv-card act"><div class="h">${head}<span class="e">Editing</span></div>${field()}</div>`
 return `<div class="rv-card ${c.status==='resolved'?'done':''}"><div class="h">${head}<span class="e">${statusNames[statusKeys.indexOf(c.status)]}</span></div><button class="rv-t" title="Show in the prototype" onclick="rv.show(${i})">${esc(c.message)}</button>${rows(c.replies,r=>`<div class="rv-reply">${esc(r?.message??r)}</div>`)}<div class="rv-note">${esc(c.screen)}${c.editedAt?', edited'+esc(time(c.editedAt)):''}</div>
 <div class="rv-r"><button class="rv-b line" onclick="rv.resolve(${i})">${icon(c.status==='resolved'?'rotate-ccw':'check','s12')}${c.status==='resolved'?'Reopen':'Resolve'}</button><button class="rv-b" onclick="rv.edit(${i})">${icon('pencil','s12')}Edit</button><button class="rv-b rv-x" title="Delete comment" aria-label="Delete comment" onclick="rv.remove(${i})">${icon('trash','s14')}</button></div></div>`
}
function review(){
 const y=side.scrollTop,el=find(focusId),up=parent(el)
 const list=comments.map((c,i)=>filter&&statusKeys[filter-1]!==c.status&&edited!==c.id?'':card(c,i))
 ;[...gone].reverse().forEach(({at},n)=>list.splice(Math.min(at,list.length),0,`<div class="rv-gone">Comment deleted<button class="rv-b" onclick="rv.undo(${gone.length-1-n})">${icon('rotate-ccw','s12')}Undo</button></div>`))
 side.innerHTML=`<div class="rv-r"><h2 style="flex:1">Comments</h2>${comments.length?select('Status',['All',...statusNames],filter,'rv.filter(+this.value)'):''}</div>
 ${focusId&&!edited?`<div class="rv-card act"><div class="h">${icon('target','s14')}<b>${esc(labels[focusId]||focusId)}</b></div>${up?`<button class="rv-b line" style="justify-self:start" onclick="rv.up()">${icon('arrow-up','s12')}Select ${esc(labels[key(up)])}</button>`:''}${field()}</div>`:edited?'':'<div class="rv-hint">Select an element in the prototype to leave a comment.</div>'}
 ${list.join('')}
 <div class="rv-live ${online?'on':''}"><i></i>${online?'Saved to '+file:'Saved in this browser only'}</div>
 <div class="rv-note">${online?'Tell the agent when your comments are ready.':'Send the comments to the agent with one of these buttons.'}</div>
 <div class="rv-r"><button class="rv-b line" onclick="rv.copyAll()">${icon('copy','s14')}Copy for agent</button><button class="rv-b line" onclick="rv.exportNotes()">${icon('download','s14')}Download JSON</button></div>
 <details><summary>Import JSON</summary><input type="file" accept=".json" aria-label="Import comments" onchange="rv.load(this.files[0])"></details>`
 side.scrollTop=y
}

// ---- specification, only for an approved version ----
const describe=e=>{const a=e.dataset.act;return approved?.components[key(e)]?.description||(screens[a]?'Opens '+screens[a]:labels[key(e)])}
function component(el){
 const css=getComputedStyle(el),props={},r=el.getBoundingClientRect()
 for(const k of ['color','backgroundColor','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','padding','margin','border','borderRadius','boxShadow','display','gap','transition'])props[k]=css[k]
 return {id:key(el),name:labels[key(el)],parent:key(parent(el))||null,description:describe(el),width:Math.round(r.width/scale),height:Math.round(r.height/scale),action:el.dataset.act||null,props,svg:el.querySelector('svg')?.outerHTML}
}
const spec=()=>({...approved,preview:{screen:screens[s.page],state:s,device:hook.device?.(),theme:s.theme,tokens:theme().colors,components:elements().map(component)}})
// A copy inside its own .app keeps tokens and component styles.
function sample(el){
 const box=document.createElement('div');box.className=$('#frame .app').className;Object.assign(box.dataset,$('#frame .app').dataset);delete box.dataset.designId;box.style.cssText=vars()
 const c=el.cloneNode(true),css=getComputedStyle(el)
 ;[c,...c.querySelectorAll('*')].forEach(e=>{e.removeAttribute('data-design-id');e.removeAttribute('data-act');e.classList.remove('pick');e.tabIndex=-1})
 Object.assign(c.style,{position:'relative',inset:'auto',translate:'none',transform:'none',margin:0,width:css.width,maxWidth:'100%',pointerEvents:'none',animation:'none'})
 box.append(c);return box
}
function tree(){const box=$('#tree');box.innerHTML=rows(elements(),(el,i)=>[labels[key(el)],key(el)].join(' ').toLowerCase().includes(query.toLowerCase())?`<button class="${key(el)===focusId?'on':''}" onclick="rv.pickAt(${i})">${esc(labels[key(el)])}</button>`:'');const on=box.querySelector('.on');if(on)box.scrollTop=on.offsetTop-70}
const json=v=>`<pre>${esc(JSON.stringify(v,null,2))}</pre>`
function inspect(){
 const el=find(focusId)||elements().find(e=>e.tagName==='BUTTON')||frame.firstChild,y=side.scrollTop
 focusId=key(el);mark(el)
 const c=component(el),own=approved.components[c.id]
 side.innerHTML=`<div class="rv-r"><h2 style="flex:1">${esc(screens[s.page])}</h2><button class="rv-b line" onclick="rv.exportAll()">${icon('download','s14')}JSON</button></div>
 <input placeholder="Find a layer" aria-label="Find a layer" value="${esc(query)}" oninput="rv.search(this.value)"><div id="tree" class="rv-tree"></div><hr>
 <div><b>${esc(c.name)}</b><div class="rv-note"><code>${c.id}</code>, ${c.width} × ${c.height}</div></div><p>${esc(c.description)}</p><div id="sample"></div>
 <div class="rv-r"><button class="rv-b solid" onclick="rv.gallery()">Component gallery</button><button class="rv-b line" onclick="rv.copyOne()">${icon('copy','s14')}Copy</button></div>
 ${own?json(own):''}<div class="rv-pr">${rows(Object.entries(c.props),([k,v])=>`<span>${k}</span><button title="Copy" onclick="rv.copy(this.textContent)">${esc(v)}</button>`)}</div><hr>
 <details><summary>Colors, ${esc(theme().name)}</summary><div class="rv-sw">${rows(Object.entries(theme().colors),([k,v])=>`<button title="Copy ${v}" onclick="rv.copy('${v}')"><i style="background:${v}"></i>${k}</button>`)}</div></details>
 ${rows([['typography','Typography'],['spacing','Spacing'],['interactions','Interactions'],['assets','Assets']],([k,l])=>approved[k]&&Object.keys(approved[k]).length?`<details><summary>${l}</summary>${json(approved[k])}</details>`:'')}`
 tree();if(el!==frame.firstChild)$('#sample').append(sample(el));side.scrollTop=y
}
function gallery(){
 const sheet=document.createElement('div');sheet.id='sheet'
 sheet.innerHTML=`<div class="rv-r"><h2 style="flex:1;margin:0;font-size:15px">${esc(screens[s.page])}, components</h2><button class="rv-b solid" onclick="this.closest('#sheet').remove()">Back to prototype</button></div><div class="rv-tiles"></div>`
 stage.append(sheet)
 elements().slice(1).forEach(el=>{
  const c=component(el),tile=document.createElement('div');tile.className='rv-tile';tile.tabIndex=0;tile.setAttribute('role','button')
  tile.innerHTML=`<div><b>${esc(c.name)}</b><div class="rv-note">${c.width} × ${c.height}, <code>${c.id}</code></div></div>`
  tile.append(sample(el));tile.onclick=()=>{sheet.remove();focusId=c.id;inspect();reveal(c.id)};tile.onkeydown=e=>{if(e.key==='Enter')tile.click()}
  $('.rv-tiles').append(tile)
 })
}
function exportAll(){
 const data=spec(),before=s,selected=focusId;data.preview.views=[]
 try{screens.forEach((name,page)=>{s={...structuredClone(before),page,status:0,...hook.exportState?.()};paint();data.preview.views.push({screen:name,components:elements().map(component)})})}
 finally{s=before;focusId=selected;paint()}
 download('design.json',data)
}
return {init,render:paint,theme,size,scale:()=>scale,select,set,go,platform,resize,bare,setMode,copy,type,submit,cancel,show,edit,resolve,remove,undo,load,gallery,exportAll,
 zoom:i=>{zoom=i;fit()},clear:()=>{s=structuredClone(initial);zoom=0;reset();paint()},filter:i=>{filter=i;review()},up:()=>{const k=key(parent(find(focusId))),d=draft;pick(k);draft=d;review();focusNote()},
 copyAll:()=>copy(JSON.stringify(comments,null,2)),exportNotes:()=>download(file,comments),search:q=>{query=q;tree()},pickAt:i=>{focusId=key(elements()[i]);inspect();reveal(focusId)},copyOne:()=>copy(JSON.stringify(component(find(focusId)),null,2))}
})()
rv.init()

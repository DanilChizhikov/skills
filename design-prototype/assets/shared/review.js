const frame=$('#frame'), stage=$('#stage'), side=$('aside'), bar=$('header'), foot=$('footer')
const initial={page:0,platform:0,item:0,count:0,cart:[0,0,0],flag:false,done:project==='mobile'?[0,1]:[],dark:false,status:0,w:W,h:H}

if(project==='desktop')Object.assign(initial,{tray:false,hidden:false,maximized:false,quit:false})
if(project==='mobile')Object.assign(initial,{model:'iPhone 13',pose:0,rotation:0,guides:false,custom:false,pane:0,day:0})
let s=readHash(),mode=0,zoom=0,comments=[],revision='',focusId='',filter=0,busy=false,online=false,edited='',query='',timer
const file='feedback.json',storageKey=designId+':feedback',statuses=['Open','In review','Resolved'],states=['Default','Loading','Error','Empty']
function validate(x){
 if(project==='mobile')x=validateDevice(x)
 if(project==='desktop')for(const k of ['tray','hidden','maximized','quit'])x[k]=x[k]===true
 const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
 if(!x||!int(x.page,screens.length)||!int(x.item,profile.itemCount)||!int(x.platform,platforms.length)||!int(x.status,4)||![x.w,x.h].every(v=>int(v,4097)&&v>=180)||![x.flag,x.dark].every(v=>typeof v==='boolean')||![x.done,x.cart].every(a=>Array.isArray(a)&&a.every(v=>int(v,1e6)))||x.cart.length!==3||!int(x.count,3e6))throw Error('Invalid state')
 return Object.fromEntries(Object.keys(initial).map(k=>[k,x[k]]))
}
function readHash(){
 const hash=location.hash.slice(1)
 if(hash.startsWith('screen=')){
  const page=screens.indexOf(new URLSearchParams(hash).get('screen'))
  return {...structuredClone(initial),page:Math.max(0,page)}
 }
 try{return validate(JSON.parse(decodeURIComponent(hash)))}catch{return structuredClone(initial)}
}
window.addEventListener('hashchange',()=>{
 if(!location.hash.startsWith('#screen='))return
 s=readHash()
 focusId=edited=''
 render()
})
function toast(msg){const o=$('output');o.textContent=msg;o.hidden=false;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,3600)}
const select=(name,list,v,action)=>`<select aria-label="${name}" title="${name}" onchange="${action}">${rows(list,(t,i)=>`<option value="${i}" ${i===v?'selected':''}>${esc(t)}</option>`)}</select>`
function platform(i){
 s.platform=i
 if(project==='mobile')return chooseDevice(0)
 ;[s.w,s.h]=({website:[[W,H],[768,1024],[390,844]],watch:[[W,H],[242,242]],game:[[W,H],[1440,810],[915,412]]}[project]||[])[i]||[W,H]
 render()
}
function controls(){
 bar.innerHTML=`<b>${esc(brand)}　<small>v${version}</small></b>
 <div>${rows(['Preview','＋ Add comment'+(comments.length?' ('+comments.filter(c=>c.status!=='resolved').length+')':''),...(approved?['Specification']:[])],(t,i)=>`<button class="${mode===i?'on':i===1?'comment-action':''}" onclick="mode=${i};focusId=edited='';render()">${t}</button>`)}</div>
 <div><button onclick="copy(location.href)">Copy link</button><button title="Hide controls · Esc" onclick="hideTools()">⛶</button></div>`
 foot.innerHTML=select('Screen',screens,s.page,'s.page=+this.value;s.status=0;focusId=null;if(project===\'desktop\')s.hidden=s.tray=s.quit=false;render()')+
 select('Platform',platforms,s.platform,'platform(+this.value)')+(project==='mobile'?deviceControls():'')+select('State',states,s.status,'s.status=+this.value;render()')+
 `<button onclick="s.dark=!s.dark;render()">◐ Theme</button><button title="Resize" onclick="size()">${s.custom?'Custom · ':''}${s.w} × ${s.h}</button><button title="Rotate" onclick="[s.w,s.h]=[s.h,s.w];if(project==='mobile')s.rotation=(s.rotation+90)%360;render()">↻${project==='mobile'?' '+s.rotation+'°':''}</button>`+
 select('Zoom',['Fit','50%','75%','100%','150%','200%'],zoom,'zoom=+this.value;fit()')+`<button onclick="s=structuredClone(initial);zoom=0;render()">Reset</button><small>${online?'● Autosave':'○ Manual export'}</small>`
}
function size(){
 const pair=prompt('Width × height (180–4096)',s.w+'x'+s.h)?.split(/[xX\u0445× ]+/).map(Number)
 if(!pair)return
 try{s=validate({...s,w:pair[0],h:pair[1],custom:true});render()}catch{toast('Invalid dimensions')}
}
function hideTools(){bar.hidden=foot.hidden=!bar.hidden;bar.style.display=foot.style.display=bar.hidden?'none':'';$('#reveal').hidden=!bar.hidden;side.hidden=bar.hidden||!mode;fit()}
document.onkeydown=e=>{if(e.key==='Escape'&&s.tray&&!mode)act('dismiss');else if(e.key==='Escape'&&bar.hidden)hideTools()}
function fit(){
 let w=stage.clientWidth,h=stage.clientHeight,k=[0,.5,.75,1,1.5,2][zoom]||Math.max(.1,Math.min((w-34)/s.w,(h-34)/s.h,project==='watch'?2:1))
 Object.assign(frame.style,{width:s.w+'px',height:s.h+'px',transform:'scale('+k+')',left:Math.max(0,(w-s.w*k)/2)+'px',top:Math.max(0,(h-s.h*k)/2)+'px'})
 pins()
}
new ResizeObserver(fit).observe(stage)
function palette(){
 return s.dark?(['game','watch'].includes(project)?{a:'#964922',bg:'#f8f4ea',ink:'#192033',paper:'#fffaf5'}:{a:'#bcabff',bg:'#171925',ink:'#f4f4fa',paper:'#282a39'}):{a:accent,bg,ink,paper}
}
function render(){
 $("#sheet")?.remove()
 const top=$('.app')?.scrollTop||0
 const scroll=project==='mobile'&&$('.app')?.dataset.designId==='screen.'+s.page
  ?all('.viewport,.overview,.habits').map(el=>el.scrollTop):[]
 const content=s.status?`<section style="position:relative;z-index:1;margin:auto;text-align:center;max-width:100%">${states[s.status]}<br>${btn('retry','Go back','retry','cta')}</section>`:renderApp()
 const body=project==='desktop'?workspace(content):project==='mobile'?phone(content):content
 frame.innerHTML=`<div class="app ${project==='desktop'?'host':project} ${project==='watch'&&s.platform?'round':''}" ${id('screen.'+s.page,screens[s.page])}>${body}</div>`
 const app=$('.app')
 if(project==='mobile')app.style.borderRadius=deviceMetrics().radius+'px'
 for(const [k,v] of Object.entries(palette()))app.style.setProperty('--'+k,v)
 frame.style.borderRadius=getComputedStyle(app).borderRadius
 app.scrollTop=top
 app.addEventListener('scroll',pins,true)
 try{history.replaceState(null,'','#'+encodeURIComponent(JSON.stringify(s)))}catch{}
 controls();side.hidden=!mode||bar.hidden;fit()
 if(scroll.length)all('.viewport,.overview,.habits').forEach((el,i)=>el.scrollTop=scroll[i]||0)
 if(mode===1)review()
 if(mode===2)inspect()
}
const elements=()=>all('#frame [data-design-id]')
const key=e=>e?.dataset.designId
const find=k=>elements().find(e=>key(e)===k)
function highlight(el){all('.pick').forEach(e=>e.classList.remove('pick'));el?.classList.add('pick')}
frame.onpointermove=e=>{if(mode)highlight(e.target.closest('[data-design-id]'))}
frame.onpointerleave=()=>highlight(find(focusId))
frame.oncontextmenu=e=>{
 if(!mode&&e.target.closest('[data-act="tray"]')){e.preventDefault();act('tray');return}
 if(mode!==0||bar.hidden||!e.target.closest('[data-design-id]'))return
 e.preventDefault()
 mode=1
 controls();side.hidden=false;fit()
 frame.onclick(e)
}
frame.onclick=e=>{
 const el=e.target.closest('[data-design-id]')
 if(mode&&el){
  e.preventDefault();focusId=key(el);edited='';highlight(el)
  if(mode===1){review();$('#note').focus()}else inspect()
 }else if(!mode){
  const a=e.target.closest('[data-act]')?.dataset.act
  if(s.tray&&!e.target.closest('.traymenu')&&a!=='tray'){act('dismiss');return}
  if(a==='retry'){s.status=0;render()}else if(a!==undefined){$('.app').scrollTop=0;act(a)}
 }
}
let swipe
frame.onpointerdown=e=>{swipe=e.target.closest('.companion,.dock')?NaN:e.clientX}
frame.onpointerup=e=>{if(!mode&&['mobile','watch'].includes(project)&&Math.abs(e.clientX-swipe)>55){s.page=(s.page+(e.clientX<swipe?1:screens.length-1))%screens.length;render()}}
function pins(){
 all('.pin').forEach(e=>e.remove())
 if(mode!==1)return
 const box=stage.getBoundingClientRect(),view=frame.getBoundingClientRect(),occupied={}
 comments.forEach((c,i)=>{
  if(c.screen!==screens[s.page]||c.status==='resolved'||c.state.status!==s.status)return
  if(project==='mobile'&&c.state.model&&(c.state.model!==s.model||c.state.pose!==s.pose||rotationOf(c.state)!==s.rotation))return
  if(project==='mobile'&&(c.state.pane||0)!==s.pane)return
  const el=find(c.elementId)
  if(!el)return
  let r=el.getBoundingClientRect()
  if(r.bottom<view.top||r.top>view.bottom)return
  const pin=document.createElement('button')
  pin.className='pin';pin.textContent=i+1;pin.title=c.message
  pin.style.left=(r.left-box.left+stage.scrollLeft+3+30*(occupied[c.elementId]||0))+'px'
  occupied[c.elementId]=(occupied[c.elementId]||0)+1
  pin.style.top=Math.max(view.top-box.top+25,r.top-box.top+10+stage.scrollTop)+'px'
  pin.onclick=()=>jump(i);stage.append(pin)
 })
}
function reveal(id){
 const el=find(id)
 highlight(el)
 if(el)el.scrollIntoView({block:'nearest',inline:'nearest'})
 else toast('This element is missing from this version')
}
function jump(i){
 const c=comments[i];try{s=validate(c.state)}catch{toast("This screen has changed. Check the previous version.");return}focusId=c.elementId;edited=c.id;render();reveal(focusId)
}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied')}catch{prompt('Copy the text',t)}}
function download(name,obj){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
const statusKeys=['open','review','resolved']
function check(data){
 if(!Array.isArray(data))throw Error('Expected an array')
 for(const c of data){
  if(!c.state||typeof c.state!=="object")throw Error("Missing state")
  if(c.designId!==designId||c.project!==project||!statusKeys.includes(c.status)||![c.message,c.id,c.elementId,c.screen].every(t=>typeof t==='string')||!Array.isArray(c.replies))throw Error('Format or project mismatch')
 }
 return data
}
async function init(){
 try{
  if(location.protocol==='file:')comments=check(JSON.parse(localStorage.getItem(storageKey)||'[]'))
  else{
   const data=await (await fetch(file)).json()
   comments=check(data.comments);revision=data.revision;online=true
  }
 }catch{toast('Storage unavailable. Export your comments.')}
 render()
}
async function save(next){
 if(busy)return
 busy=true
 try{
  if(online){
   const res=await fetch(file,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,comments:next})})
   if(!res.ok)throw Error(res.status===409?'Comments changed. Copy your draft and reload the page.':'Could not save JSON')
   revision=(await res.json()).revision
  }else{
   try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{toast('Stored in memory only. Export JSON')}
  }
  if(next.length>comments.length)toast(online?'Comments saved to '+file:'To share with the agent, download JSON or copy your comments')
  comments=next;focusId=edited='';controls();pins();highlight();if(mode===1)review()
 }catch(e){toast('Not saved. '+e.message)}finally{busy=false}
}
function submitNote(){
 const message=$('#note').value.trim()
 if(!message)return
 const old=comments.find(c=>c.id===edited)
 if(old)return save(comments.map(c=>c===old?{...c,message,status:'open'}:c))
 save(comments.concat({project,designId,id:crypto.randomUUID(),designVersion:version,screen:screens[s.page],platform:platforms[s.platform],theme:s.dark?'alternate':'default',elementId:focusId,label:labels[focusId],state:structuredClone(s),message,status:'open',replies:[]}))
}
async function importNotes(f){
 if(!f)return
 try{
  const data=check(JSON.parse(await f.text()))
  const map=new Map(comments.map(c=>[c.id,c]))
  if(data.some(c=>map.has(c.id))&&!confirm('Update matching comments?'))return
  data.forEach(c=>map.set(c.id,c));save([...map.values()])
 }catch(e){toast(e.message)}
}
function review(){
 const old=comments.find(c=>c.id===edited),el=find(focusId)
 const parent=el?.parentElement.closest('[data-design-id]')
 side.innerHTML=`<h2>Comments</h2>
 ${el||old?`<article><b>${esc(labels[focusId]||focusId)}</b><p>${parent&&!old?'<button onclick="focusId=key(find(focusId).parentElement.closest(\'[data-design-id]\'));highlight(find(focusId));review()">↑ Select parent</button>':''}</p>
 <textarea id="note" rows="4" placeholder="What should change?">${esc(old?.message||'')}</textarea><button class="on" onclick="submitNote()">Save</button><button onclick="focusId=edited='';review();highlight()">Cancel</button></article>`:'<div class="hint"><b>1. Select an element in the prototype</b><p>2. Enter your comment in the text box.</p>3. Click Save.</div>'}
 <p>${online?'Autosaving to <code>'+file+'</code>. Tell the agent when your comments are ready.':'<b>Project autosave is off.</b> Paste the comments into the chat or attach the downloaded JSON. Start the local server to enable autosave.'}</p>
 <button class="transfer" onclick="copy(JSON.stringify(comments,null,2))">Copy for agent</button><button onclick="download(file,comments)">↓ Download JSON</button>
 <details><summary>Import JSON</summary><input type="file" accept=".json" onchange="importNotes(this.files[0])"></details><hr>
 ${select('Status',['All',...statuses],filter,'filter=+this.value;review()')}
 ${rows(comments,(c,i)=>filter&&statusKeys[filter-1]!==c.status?'':`<article><small>${esc(c.screen)} · ${statuses[statusKeys.indexOf(c.status)]}</small><br><button class="tree" onclick="jump(${i})"><b>${i+1}. ${esc(c.label||c.elementId)}</b></button><p>${esc(c.message)}</p>${rows(c.replies,r=>'<p>↳ '+esc(r.message??r)+'</p>')}
 <button onclick="jump(${i})">Edit</button><button onclick="save(comments.map((c,j)=>j===${i}?{...c,status:c.status==='resolved'?'open':'resolved'}:c))">${c.status==='resolved'?'Reopen':'Resolve'}</button><button onclick="if(confirm('Delete comment?'))save(comments.filter((_,j)=>j!==${i}))">Delete</button></article>`)}`
 side.scrollTop=0
}
function component(el){
 const css=getComputedStyle(el),props={}
 for(const k of ['color','backgroundColor','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','padding','margin','border','borderRadius','boxShadow','display','gap','transition'])props[k]=css[k]
 const r=el.getBoundingClientRect(),scale=frame.getBoundingClientRect().width/s.w
 return {id:key(el),name:labels[key(el)],parent:key(el.parentElement.closest('[data-design-id]'))||null,description:approved?.components[key(el)]?.description||describe(el),width:Math.round(r.width/scale),height:Math.round(r.height/scale),action:el.dataset.act||null,props,svg:el.querySelector('svg')?.outerHTML}
}
function spec(){
 return {...approved,preview:{screen:screens[s.page],state:s,device:project==='mobile'?deviceMetrics():undefined,tokens:palette(),components:elements().map(component)}}
}
function tree(){
 $('#tree').innerHTML=rows(elements(),(el,i)=>[labels[key(el)],key(el)].join(' ').toLowerCase().includes(query.toLowerCase())?`<button class="tree ${key(el)===focusId?'on':''}" style="padding-left:${el===frame.firstChild?6:el.parentElement.closest('[data-design-id]')===frame.firstChild?16:30}px" onclick="focusId=key(elements()[${i}]);inspect();reveal(focusId)">${esc(labels[key(el)])}</button>`:'')
}
function inspect(){
 const el=find(focusId)||elements().find(e=>e.tagName==='BUTTON')||frame.firstChild
 focusId=key(el);highlight(el)
 const c=component(el)
 side.innerHTML=`<b>${esc(brand)} / ${esc(screens[s.page])}</b> <button onclick="exportAll()">↓ JSON</button><hr>
 ${rows(Object.entries(palette()),([k,v])=>`<button title="Copy" onclick="copy('${v}')"><i class="swatch" style="background:${v}"></i> ${k} ${v}</button>`)}
 ${rows([['typography','Typography'],['spacing','Spacing'],['interactions','Interactions'],['assets','Assets']],([k,label])=>approved[k]?`<details><summary>${label}</summary><pre style="white-space:pre-wrap">${esc(JSON.stringify(approved[k],null,2))}</pre></details>`:'')}
 <hr><input placeholder="Find a layer…" value="${esc(query)}" oninput="query=this.value;tree()"><div id="tree" style="max-height:170px;overflow:auto"></div>
 <hr><h3>${esc(c.name)}</h3><code>${c.id} · ${c.width} × ${c.height}</code>
 <p>${esc(c.description)}</p>${approved.components[c.id]?`<pre style="white-space:pre-wrap">${esc(JSON.stringify(approved.components[c.id],null,2))}</pre>`:""}<button class="on" onclick="gallery()">Component gallery</button><div id="sample"></div><button onclick="copy(JSON.stringify(component(find(focusId)),null,2))">Copy component</button>
 ${rows(Object.entries(c.props),([k,v])=>`<div><small>${k}</small><br><button style="text-align:left" onclick="copy(this.textContent)">${esc(v)}</button></div>`)}`
 tree()
 if(el.tagName==='BUTTON'){
  const sample=el.cloneNode(true);sample.classList.remove('pick')
  Object.assign(sample.style,c.props,{margin:'12px 0',maxWidth:'100%'})
  $('#sample').append(sample)
 }
}
const actions={toggle:'Toggles a setting or filter',next:'Next model',mark:'Toggles completion',retry:'Restores the default state',item:'Opens details',check:'Marks as complete',buy:'Adds an item to the cart',remove:'Removes one item from the cart',equip:'Equips the item'}
function describe(el){
 const a=el.dataset.act
 return a==null?labels[key(el)]:screens[a]?'Go to · '+screens[a]:actions[a.replace(/\d+$/,'')]||a
}
function sampleOf(el){
 const clone=el.cloneNode(true)
 for(const [i,src] of [el,...el.querySelectorAll('*')].entries()){
  const dst=i?[...clone.querySelectorAll('*')][i-1]:clone,css=getComputedStyle(src)
  for(const k of ['display','color','background','padding','border','borderRadius','font','letterSpacing','boxShadow','gap','alignItems','justifyContent','textAlign','textShadow','fill','stroke','gridTemplateColumns'])dst.style[k]=css[k]
  dst.removeAttribute('data-design-id');dst.removeAttribute('data-act');dst.classList.remove('pick')
  dst.tabIndex=-1
 }
 clone.style.pointerEvents='none';clone.style.maxWidth='100%'
 return clone
}
function gallery(){
 const sheet=document.createElement('div')
 sheet.id='sheet'
 sheet.innerHTML='<div class="row"><b>'+esc(brand)+' / '+esc(screens[s.page])+'</b><button class="on" onclick="this.closest(\'#sheet\').remove()">Back to prototype</button></div><div class="tiles"></div>'
 stage.append(sheet)
 elements().forEach(el=>{
  if(el===frame.firstChild)return
  const tile=document.createElement('article'),c=component(el)
  tile.innerHTML=`<b>${esc(c.name)}</b><br><small>${c.width} × ${c.height} · ${esc(describe(el))}</small><div class="holder"></div><code>${c.id}</code>`
  tile.querySelector('.holder').append(sampleOf(el))
  tile.onclick=()=>{sheet.remove();focusId=c.id;inspect();reveal(c.id)}
  sheet.lastChild.append(tile)
 })
}
function exportAll(){
 const data=spec(),prev=s,selected=focusId
 data.preview.views=[]
 try{
  for(let page=0;page<screens.length;page++){
   s={...prev,page,status:0}
   if(project==='desktop')Object.assign(s,{hidden:false,quit:false,tray:true})
   render()
   data.preview.views.push({screen:screens[page],components:spec().preview.components})
  }
 }finally{s=prev;focusId=selected;render()}
 download('design.json',data)
}
init()

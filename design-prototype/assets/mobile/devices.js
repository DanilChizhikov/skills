// Logical preview sizes. Android density and device insets are illustrative.
const phones=[
 {
  'iPhone SE (3)':[[375,667,'plain']],
  'iPhone X':[[375,812,'wide']],
  'iPhone 13 mini':[[375,812,'notch']],
  'iPhone 13':[[390,844,'notch']],
  'iPhone 14':[[390,844,'notch']],
  'iPhone 14 Plus':[[428,926,'notch']],
  'iPhone 14 Pro':[[393,852,'island']],
  'iPhone 14 Pro Max':[[430,932,'island']],
  'iPhone 15':[[393,852,'island']],
  'iPhone 15 Plus':[[430,932,'island']],
  'iPhone 15 Pro':[[393,852,'island']],
  'iPhone 15 Pro Max':[[430,932,'island']],
  'iPhone 16 Pro':[[402,874,'island']],
  'iPhone 16 Pro Max':[[440,956,'island']],
  'iPhone Duo':[[466,678,'pinhole'],[890,626,'clear']]
 },
 {
  'Pixel 8':[[412,915,'hole']],
  'Galaxy Z Fold7':[[360,840,'hole'],[787,874,'corner'],[787,874,'corner']],
  'Galaxy Z Flip7':[[418,378,'dual'],[360,840,'hole'],[360,840,'hole']]
 }
]
const poses=['Cover screen','Unfolded','Half-open']
function canShare(model,pose){
 return pose===1&&['iPhone Duo','Galaxy Z Fold7'].includes(model)
}

function rotationOf(x){return [0,90,180,270].includes(x.rotation)?x.rotation:x.rotated===true?270:0}
const deviceState={model:'iPhone 16 Pro',pose:0,rotation:0,pane:0,day:0,guides:false}
// Settings of the review panel for phones. `y` is a checked state, `x` is what the link or comment held.
const hooks={
 size:deviceSize,controls:deviceControls,device:deviceMetrics,
 style:()=>`border-radius:${deviceMetrics().radius}px`,
 onPlatform(){s.model=Object.keys(devs()).find(m=>['iPhone 16 Pro','Pixel 8'].includes(m))||Object.keys(devs())[0];s.pose=s.pane=0},
 sameView:c=>!c.model||c.model===s.model&&c.pose===s.pose&&rotationOf(c)===s.rotation&&(c.pane||0)===s.pane,
 validate(y,x){
  const list=phones[y.platform]
  if(!('model' in x))y.model=Object.keys(list)[0]
  if(!Object.hasOwn(list,y.model)||!Array.isArray(list[y.model][y.pose]))throw Error('Unknown device')
  y.rotation=rotationOf(x);y.day=y.day===1?1:0;y.pane=canShare(y.model,y.pose)&&[1,2].includes(y.pane)?y.pane:0
  return y
 }
}
const devs=()=>phones[s.platform],variant=()=>devs()[s.model][s.pose]
function deviceSize(){if(s.custom)return [s.w,s.h];const [w,h]=variant();return s.rotation%180?[h,w]:[w,h]}
function chooseDevice(i,pose=0){s.model=Object.keys(devs())[i];s.pose=pose;s.pane=0;s.custom=false;render()}
function rotateDevice(){s.rotation=(s.rotation+90)%360;if(s.custom)[s.w,s.h]=[s.h,s.w];render()}
function deviceControls(){
 const names=Object.keys(devs()),i=names.indexOf(s.model),n=devs()[s.model].length
 return rv.select('Model',names,i,'chooseDevice(+this.value)')+(n>1?rv.select('Posture',poses.slice(0,n),s.pose,`chooseDevice(${i},+this.value)`):'')
 +(canShare(s.model,s.pose)?rv.select('Apps',['One app','Two, '+brand+' left','Two, '+brand+' right'],s.pane,'s.pane=+this.value;render()'):'')
 +`<button class="rv-b tog" title="Rotate the device" onclick="rotateDevice()">${icon('refresh','s14')}${s.rotation}°</button><button class="rv-b tog ${s.guides?'on':''}" aria-pressed="${s.guides}" title="Show safe area and fold" onclick="s.guides=!s.guides;render()">${icon('maximize','s14')}Safe area</button>`
}
// Insets, cutout edge and fold axis. Same rules as the skill, values are illustrative.
function deviceMetrics(){
 const model=devs()[s.model],cut=variant()[2],[W,H]=deviceSize(),rotated=s.rotation%180!==0,flip=s.model.includes('Flip')
 const fold=model.length>1&&s.pose?((flip!==rotated)?'horizontal':'vertical'):''
 const inset={plain:0,wide:44,notch:48,island:60,hole:36,corner:36,dual:80,pinhole:48,clear:0}[cut]
 const edge=inset?['top','right','bottom','left'][(s.rotation/90+(cut==='dual'?2:0))%4]:'none'
 const safe={top:cut==='plain'?24:34,right:0,bottom:cut==='plain'?0:s.platform?22:34,left:0}
 if(inset)safe[edge]=Math.max(safe[edge],inset)
 const dock=s.model==='iPhone Duo'?Math.min(78,Math.round(W*(s.pane?.09:.16))):0
 if(dock){safe.top=20;safe.bottom=20;safe.left=s.pane?dock:0;safe.right=dock;if(edge==='bottom'||edge==='left')safe.left=48}
 const mid=(W+safe.left-safe.right)/2,app=s.pane?(W-safe.left-safe.right-10)/2:W-safe.left-safe.right
 const al=s.pane===2?mid+5:safe.left,ar=s.pane===1?W-mid+5:safe.right
 const split=!s.pane&&!s.status&&(fold==='vertical'||fold==='horizontal'&&s.pose===2||!fold&&app>=650)?(fold||'vertical'):''
 const strip=cut==='dual'&&edge==='bottom',low=H<520&&!strip
 const tab=dock?0:strip?safe.bottom:low?46+Math.min(safe.bottom,edge==='bottom'?safe.bottom:16):56+safe.bottom
 return {W,H,cut,edge,fold,safe,dock,mid,app,al,ar,split,strip,low,tab,radius:cut==='plain'?6:fold?24:s.platform?34:cut==='island'?54:44}
}
function phone(a,b,tabs,over){
 const m=deviceMetrics(),v={top:m.safe.top,right:m.safe.right,bottom:m.safe.bottom,left:m.safe.left,al:m.al,ar:m.ar,cl:s.pane===1?m.mid+5:m.safe.left,cr:s.pane===2?m.W-m.mid+5:m.safe.right,dock:m.dock,tab:m.tab,mid:m.mid,rad:m.radius}
 const first=m.split==='vertical'?(m.fold?m.W/2-m.al:(m.W-m.al-m.ar)/2):m.H/2-m.safe.top
 return `<div class="device e-${m.edge} c-${m.cut} ${m.split?'split':''} ${m.strip?'strip':''} ${m.low?'low':''} ${m.dock?'duo':''} ${s.pose===2?'bent':''}" style="${Object.entries(v).map(([k,x])=>`--${k}:${x}px`).join(';')}">
 <div class="viewport" style="${m.split?(m.split==='vertical'?'grid-template-columns:':'grid-template-rows:')+first+'px minmax(0,1fr)':''}">${m.split?`<div class="part" data-scroll="a${s.page}">${a}</div><div class="part" data-scroll="b${s.page}">${b}</div>`:`<div class="part" data-scroll="m${s.page}${s.model}">${a}${b}</div>`}</div>
 ${m.dock?sideDock()+(s.pane?sideDock(true):''):`<div class="sb"><b class="num">9:41</b><span>${icon('wifi')}<i class="bat"><i></i></i></span></div>${tabs}`}
 ${s.pane?calendarPane()+`<div class="divider" ${id('divider','App divider')}></div>`:''}${over}
 ${m.edge==='none'?'':'<div class="camera" aria-hidden="true"></div>'}${!m.dock&&m.cut!=='plain'&&m.cut!=='dual'&&m.edge!=='bottom'?'<div class="home"></div>':''}
 ${m.fold&&(!s.pane||m.fold==='horizontal')?`<div class="crease ${m.fold}"></div>`:''}${s.guides?'<div class="safe-guide"><span>Safe area</span></div>':''}</div>`
}
function sideDock(cal){
 const it=cal?[['day0','24','Today'],['day1','25','Tomorrow']]:[['0',icon('todo','s20'),'Today'],['1',icon('chart','s20'),'Progress'],['sheet',icon('plus','s20'),'Add a habit']]
 return `<div class="dock ${s.pane&&!!cal===(s.pane===2)?'left':''}" ${id(cal?'calendar.dock':'dock',cal?'Calendar dock':'Side dock')}>${!s.pane||!!cal===(s.pane===1)?'<div class="clock num"><b>9:41</b><span class="bat"><i></i></span></div>':''}<div class="dgroup">${rows(it,([a,g,l],i)=>`<button ${id((cal?'calendar.day':'dock.')+i,l)} aria-label="${l}" title="${l}" data-act="${a}" aria-pressed="${cal?s.day===i:i<2&&(i===1)===(s.page===1)}">${g}</button>`)}</div></div>`
}
function calendarPane(){
 const ev=s.day?[['09:30','Breakfast','ok'],['12:00','Walk in the park','ok'],['18:30','Cinema','plan']]:[['08:30','Morning run','ok'],['10:00','Planning','info'],['13:00','Lunch with Anna','warn'],['16:30','Team meeting','info'],['19:00','Yoga','ok']]
 return `<div class="companion" data-scroll="cal" ${id('calendar','Calendar app')}><div class="mh"><h1 class="grow">${24+s.day} April</h1></div>${s.platform?`<div class="seg" style="margin-bottom:14px"><button class="${s.day?'':'on'}" data-act="day0">Today</button><button class="${s.day?'on':''}" data-act="day1">Tomorrow</button></div>`:''}<div class="plist">${rows(ev,([t,n,c])=>`<div class="prow"><i class="dot ${c}"></i><b class="grow">${n}</b><span class="muted num">${t}</span></div>`)}</div></div>`
}

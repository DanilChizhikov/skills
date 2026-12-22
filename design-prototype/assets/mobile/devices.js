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
function rotationOf(x){
 return [0,90,180,270].includes(x.rotation)?x.rotation:x.rotated===true?270:0
}
function validateDevice(x){
 const models=phones[x.platform]
 if(!models||!Number.isInteger(x.platform))throw Error('Platform')
 const model=x.model??(x.platform?'Pixel 8':'iPhone 13'),pose=x.pose??0
 if(typeof model!=='string'||!Object.hasOwn(models,model)||!Number.isInteger(pose)||!Array.isArray(models[model][pose]))throw Error('Model')
 const pane=canShare(model,pose)&&[1,2].includes(x.pane)?x.pane:0
 return {...x,model,pose,pane,day:x.day===1?1:0,rotation:rotationOf(x),guides:x.guides===true,custom:x.custom===true}
}
function chooseDevice(i,pose=0){
 const models=phones[s.platform]
 s.model=Object.keys(models)[i];s.pose=pose;s.custom=false;s.pane=0
 const [w,h]=models[s.model][pose]
 ;[s.w,s.h]=s.rotation%180?[h,w]:[w,h]
 render()
}
function deviceControls(){
 const models=phones[s.platform],names=Object.keys(models),i=names.indexOf(s.model),n=models[s.model].length
 return select('Model',names,i,'chooseDevice(+this.value)')+
 (n>1?select('Posture',poses.slice(0,n),s.pose,`chooseDevice(${i},+this.value)`):'')+
 (canShare(s.model,s.pose)?select('Apps',['One app','Two apps · '+brand+' on the left','Two apps · '+brand+' on the right'],s.pane,'s.pane=+this.value;render()'):'')+
 `<button class="${s.guides?'on':''}" title="Show safe area and fold" onclick="s.guides=!s.guides;render()">Safe area</button>`
}
function deviceMetrics(){
 const model=phones[s.platform][s.model],cut=model[s.pose][2]
 const rotated=s.rotation%180!==0
 const flip=s.model.includes('Flip')
 const fold=model.length>1&&s.pose?((flip!==rotated)?'horizontal':'vertical'):''
 const inset={plain:0,wide:44,notch:48,island:60,hole:36,corner:36,dual:80,pinhole:48,clear:0}[cut]
 const edge=inset?['top','right','bottom','left'][(s.rotation/90+(cut==='dual'?2:0))%4]:'none'
 const safe={top:cut==='plain'?24:34,right:0,bottom:cut==='plain'?0:s.platform?22:34,left:0}
 if(inset)safe[edge]=Math.max(safe[edge],inset)
 const dock=s.model==='iPhone Duo'?Math.min(78,Math.round(s.w*(s.pane ? .09 : .16))):0
 if(dock){
  safe.top=20;safe.bottom=20
  safe.left=s.pane?dock:0;safe.right=dock
  if(edge==='bottom'||edge==='left')safe.left=48
 }
 const width=s.w-safe.left-safe.right
 const appWidth=s.pane?(width-10)/2:width
 return {model:s.model,pose:model.length>1?poses[s.pose]:null,rotation:s.rotation,cut,edge,fold,safe,dock,appWidth,pane:['full','left','right'][s.pane],radius:cut==='plain'?4:fold?22:s.platform?30:44}
}
function sideDock(calendar=false){
 const items=calendar?[['day0','24','Today'],['day1','25','Tomorrow']]:[['0','◉','Today'],['1','▥','Progress']]
 return `<div class="dock ${calendar?'calendar-dock':'ritmo-dock'}" ${id(calendar?'calendar.dock':'ritmo.dock',calendar?'Calendar dock':'Dock for '+brand)}>
 ${!s.pane||calendar===(s.pane===1)?'<div class="clock"><b>9:41</b><small>84%<br>LTE</small></div>':''}
 <div class="dock-group">${rows(items,([action,glyph,label],i)=>`<button ${id(calendar?'calendar.day'+i:i?'stats':'today',label)} aria-label="${label}" title="${label}" data-act="${action}" aria-pressed="${calendar?s.day===i:s.page===i}">${glyph}</button>`)}</div></div>`
}
function calendarPane(){
 const events=s.day?[['09:30','Breakfast'],['12:00','Walk in the park'],['18:30','Cinema']]:[['08:30','Morning run'],['10:00','Planning'],['13:00','Lunch with Anna'],['16:30','Team meeting'],['19:00','Yoga']]
 return `<div class="companion" ${id('calendar','Calendar')}>
 <small>CALENDAR</small><h2>${24+s.day} April</h2>
 ${s.platform?`<div class="day-tabs">${btn('calendar.day0','Today','day0',s.day?'':'active')}${btn('calendar.day1','Tomorrow','day1',s.day?'active':'')}</div>`:''}
 ${rows(events,([time,name])=>`<div class="event"><small>${time}</small><b>${name}</b></div>`)}</div>`
}
function phone(content){
 const {cut,edge,fold,safe,dock,appWidth}=deviceMetrics()
 const split=!s.pane&&!s.status&&(fold==='vertical'||fold==='horizontal'&&s.pose===2||!fold&&appWidth>=650)
 const axis=split?(fold||'vertical'):'single'
 const style=Object.entries(safe).map(([k,v])=>'--'+k+':'+v+'px').join(';')
 return `<div class="device ${edge} ${cut} ${s.pose===2?'bent':''} ${s.pane?'shared':''} ${s.pane===2?'swapped':''} ${dock?'duo':''}" style="${style};--dock:${dock}px">
 ${dock?sideDock()+(s.pane?sideDock(true):''):'<div class="system-time"><b>9:41</b><span>▴▴　▰</span></div>'}
 ${edge==='none'?'':'<div class="camera" aria-hidden="true"></div>'}
 ${!dock&&cut!=='plain'&&edge!=='bottom'?'<div class="gesture"></div>':''}
 <div class="viewport ${axis}">${content}</div>
 ${s.pane?calendarPane()+'<div class="divider"></div>':''}
 ${fold&&(!s.pane||fold==='horizontal')?`<div class="crease ${fold}"></div>`:''}
 ${s.guides?'<div class="safe-guide"></div>':''}
 </div>`
}

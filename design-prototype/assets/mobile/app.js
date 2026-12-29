// Sample product: a habit tracker. Each screen returns two parts, so wide and folded devices can place them side by side.
const H=[['Drink water','8 glasses','drop','#3d9be9','all day'],['Morning walk','3 km','walk','#43a86b','07:30'],['Strength training','15 minutes','dumbbell','#e0793a','18:00'],['Read','20 minutes','book','#a274ea','21:30'],['Lights out by 23:00','','moon','#7a86e8','22:45']]
const WK=[4,5,3,5,0,0,0],D=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const arc=(p,r,w,sz,c='var(--ok)')=>{const l=2*Math.PI*r;return `<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="var(--press)" stroke-width="${w}"/>${p?`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${l*p} ${l}"/>`:''}</svg>`}
const hi=(i)=>`<span class="hi" style="--hc:${H[i][3]}">${icon(H[i][2])}</span>`
const habit=i=>{const d=s.done.includes(i);return `<div class="hb ${d?'done':''}" ${id('habit.'+i,H[i][0])}><button class="o" data-act="open${i}">${hi(i)}<span class="grow"><b class="trunc">${H[i][0]}</b><small>${[H[i][1],H[i][4]].filter(Boolean).join(', ')}</small></span></button><button ${id('check.'+i,'Mark '+H[i][0])} class="tick ${d?'on':''}" data-act="check${i}" aria-pressed="${d}" aria-label="Mark ${H[i][0]}"><i>${icon('check')}</i></button></div>`}
function today(){
 const n=s.done.length,left=[0,1,2,3,4].filter(i=>!s.done.includes(i))
 return [`<div class="mh"><div class="grow"><h1 ${id('title.0','Screen title')}>Today</h1></div>${ib('bell','bell','noop','Reminders')}</div>
 <div class="week" ${id('week','Week')}>${rows(D,(d,i)=>`<button class="${i===4?'on':''}" data-act="noop"><span>${d}</span><span class="dr">${arc(i===4?n/5:WK[i]/5,14,2.5,32)}${20+i}</span></button>`)}</div>
 <div class="now" ${id('summary','Daily progress')}><div class="bigr num">${arc(n/5,28,6,64)}${n}/5</div><div><b>${n===5?'All done for today':left.length===1?'One habit to go':left.length+' habits to go'}</b><span>${n===5?'See you tomorrow morning':'Next: '+H[left[0]][0].toLowerCase()}</span></div></div>`,
 `<div class="plist" ${id('habits','Habit list')}>${rows([0,1,2,3,4],habit)}</div>`]
}
function progress(){
 const v=[...WK];v[4]=s.done.length
 return [`<div class="mh"><h1 class="grow" ${id('title.1','Screen title')}>Progress</h1>${ib('share','external','noop','Share')}</div>
 <div class="kp num" ${id('totals','Totals')}><div><b>12</b><span>day streak</span></div><div><b>86%</b><span>this month</span></div><div><b>31</b><span>best streak</span></div></div>
 <div class="wk" ${id('chart','Weekly chart')}><div class="row"><b style="font-weight:600;font-size:16px">This week</b><span class="muted num" style="margin-left:auto;font-size:14px">${v.reduce((a,b)=>a+b)} of 35</span></div><div class="bars">${rows(v,(x,i)=>`<div class="${i===4?'t':''}"><u><i style="height:${x*20}%"></i></u>${D[i]}</div>`)}</div></div>`,
 `<div class="gt">By habit<span>Last 14 days</span></div><div class="plist">${rows([0,1,2],i=>`<button class="prow" ${id('stat.'+i,H[i][0]+' history')} data-act="open${i}" style="flex-wrap:wrap;gap:10px"><span class="row" style="width:100%"><b class="grow" style="font-size:15px">${H[i][0]}</b><span class="muted num" style="font-size:14px">${[93,79,64][i]}%</span></span><span class="hm" style="width:100%;--hc:${H[i][3]}">${rows(Array(14).fill(0),(_,k)=>`<i class="${[[5],[2,7,11],[1,4,6,10,12]][i].includes(k)?'':'y'}"></i>`)}</span></button>`)}</div>`]
}
function habitPage(){
 const i=s.item,h=H[i],d=s.done.includes(i)
 return [`<div class="mh" style="margin-left:-10px">${ib('back','chev-l','0','Back')}<span class="grow"></span>${ib('edit','pencil','sheet','Edit')}</div>
 <div class="row" style="gap:14px;margin-bottom:20px"><span class="hi" style="--hc:${h[3]};width:56px;height:56px;border-radius:16px">${icon(h[2],'s24')}</span><div><h1 ${id('title.2','Habit title')} style="font-size:24px;font-weight:600;letter-spacing:-.02em;line-height:1.2">${h[0]}</h1><span class="muted">${h[1]||'Every evening'}</span></div></div>
 ${btn('mark',d?icon('rotate-ccw')+'Undo':icon('check')+'Mark as done','check'+i,'btn '+(d?'':'primary'))}`,`<div class="kp num" style="margin-top:16px" ${id('habit.stats','Habit stats')}><div><b>9</b><span>day streak</span></div><div><b>79%</b><span>this month</span></div><div><b>64</b><span>times total</span></div></div>
 <div class="gt">April<span>19 of 24 days</span></div><div class="wk" ${id('month','Month history')}><div class="hm" style="grid-template-columns:repeat(10,1fr);--hc:${h[3]}">${rows(Array(30).fill(0),(_,k)=>`<i class="${k<23&&k%5!==3||k===23&&d?'y':''}"></i>`)}</div></div>
 <div class="plist">${prow('remind','Reminder',h[4],sw('sw.remind',s.remind,'remind','Reminder'))}${prow('repeat','Repeat','',`<span class="muted row">Every day${icon('chev-r')}</span>`)}</div>`]
}
const sheet=()=>`<div class="scrim"><div class="sheet" role="dialog" ${id('sheet','New habit sheet')}><div class="row"><h2 class="grow">New habit</h2>${ib('sheet.close','x','close','Close')}</div><label class="field">Name<input class="inp" placeholder="Stretch before work"></label><div class="field">Icon<div class="pk">${rows([0,1,2,3,4],i=>`<button class="${s.pick===i?'on':''}" data-act="icon${i}" aria-label="Icon ${i+1}">${hi(i)}</button>`)}</div></div><div class="field">Repeat<div class="seg">${rows(['Daily','Weekdays','Custom'],(t,i)=>`<button class="${s.rep===i?'on':''}" data-act="rep${i}">${t}</button>`)}</div></div>${btn('sheet.save','Add habit','close','btn primary')}</div></div>`
const initialState={...deviceState,done:[0,1],item:1,sheet:false,pick:0,rep:0,remind:true}
const renderState=status=>status===1?`<div ${id('state.loading','Loading state')} style="display:grid;gap:16px"><span class="skel" style="height:34px;width:46%"></span><span class="skel" style="height:62px;border-radius:14px"></span><span class="skel" style="height:96px;border-radius:18px"></span><span class="skel" style="height:320px;border-radius:16px"></span></div>`:`<div style="display:grid;min-height:min(100%,560px)">${status===2?errorBox('Couldn’t sync','Your marks are saved on this phone and will sync later.'):emptyBox('leaf','Start with one habit','Small and easy works best for the first week.','Add a habit')}</div>`
function act(a){const i=+a.slice(-1)
  if(a.startsWith('check'))s.done=s.done.includes(i)?s.done.filter(x=>x!==i):[...s.done,i]
  if(a.startsWith('open')){s.item=i;s.page=2}
  if(a.startsWith('icon'))s.pick=i
  if(a.startsWith('rep'))s.rep=i
  if(a==='remind')s.remind=!s.remind
  if(a.startsWith('day'))s.day=i
  if(a==='sheet')s.sheet=true
  if(['close','dismiss'].includes(a))s.sheet=false
}
function renderApp(){
  const [a,b]=s.status?[renderState(s.status),'']:[today,progress,habitPage][s.page]()
  return phone(a,b,`<nav class="tb" ${id('tabbar','Tab bar')}>${btn('tab.today',icon('todo')+'Today','0',s.page===1?'':'on')}${btn('tab.add',icon('plus'),'sheet','add','Add a habit')}${btn('tab.stats',icon('chart')+'Progress','1',s.page===1?'on':'')}</nav>`,s.sheet?sheet():'')
}

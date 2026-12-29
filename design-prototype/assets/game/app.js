// Sample product: an adventure game. Replace the scene, items and copy with the project's own.
const R={c:['#8d96a3','Common'],r:['#4c94e8','Rare'],e:['#a274ea','Epic'],l:['#e2a03c','Legendary']}
const IT=[['Ashen Blade','blade','l',1,'Two-handed sword',[['Attack',148,+22],['Speed',1.1,-.2],['Weight',6.4,+.8]],'Burns brighter near the Pass. Heavy attacks leave embers for four seconds.'],['Warden Shield','shield','e',1,'Shield',[['Block',82,+9],['Stability',64,+4]],'Taken from the gate of the old tower.'],['Vale Coat','shirt','r',1,'Armour',[['Defence',56,+6],['Cold',34,+12]],'Keeps the wind out, even above the snow line.'],['Clear Crystal','gem','r',3,'Material',[['Purity',90,0]],'Used to reforge rare weapons.'],['Healing Draught','flask','c',6,'Consumable',[['Health',40,0]],'Restores health over three seconds.'],['Ember Vial','flame','e',2,'Throwable',[['Damage',75,0]],'Sets the ground on fire.'],['Pilgrim Key','key','l',1,'Quest item',[['Uses',1,0]],'Opens the upper door of the tower.'],['Dried Leaf','leaf','c',14,'Material',[['Purity',20,0]],'A common herb from the valley.'],['Field Map','map','c',1,'Tool',[['Regions',3,0]],'Marks the camps you have already found.']]
const noise=(x,a)=>a.reduce((y,[f,h,p])=>y+Math.sin(x*f+p)*h,0)
function ridge(base,amp,seed,step,jag){let d='M0 720';for(let x=0;x<=1280;x+=step)d+=`L${x} ${(base-amp*(1-Math.abs(Math.sin(x*.0043+seed)))-amp*.42*(1-Math.abs(Math.sin(x*.0117+seed*2)))-jag*(1-Math.abs(Math.sin(x*.039+seed*3)))).toFixed(1)}`;return d+'L1280 720Z'}
const pine=(x,y,h)=>{let d='';for(let i=0;i<5;i++){const w=h*(.09+i*.05),t=y-h+i*h*.17;d+=`M${x} ${t}L${x+w} ${t+h*.27}H${x-w}Z`}return d+`M${x-h*.02} ${y-h*.1}h${h*.04}v${h*.12}h${-h*.04}Z`}
function world(){
 const n=scheme()==='dark',P=n?['#121a2e','#4b4668','#d58a63','#f4c58c']:['#5f94bf','#a9cbdc','#f3dcb6','#fff3d6'],L=n?['#77617a','#54506c','#343d55','#1d283a','#0e1622']:['#a9bccb','#86a1b0','#5e8187','#3f6460','#234240']
 return `<svg class="world" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" ${id('land','Valley')}><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${P[0]}"/><stop offset=".38" stop-color="${P[1]}"/><stop offset=".66" stop-color="${P[2]}"/></linearGradient><radialGradient id="sun"><stop stop-color="${P[3]}"/><stop offset=".16" stop-color="${P[3]}" stop-opacity=".9"/><stop offset=".18" stop-color="${P[3]}" stop-opacity=".34"/><stop offset="1" stop-color="${P[3]}" stop-opacity="0"/></radialGradient><linearGradient id="fog" x2="0" y2="1"><stop stop-color="${P[2]}" stop-opacity="0"/><stop offset=".6" stop-color="${P[2]}" stop-opacity=".42"/><stop offset="1" stop-color="${P[2]}" stop-opacity="0"/></linearGradient></defs>
 <rect width="1280" height="720" fill="url(#sky)"/>${n?rows(Array(46).fill(0),(_,i)=>`<circle cx="${i*277%1280}" cy="${i*83%230}" r="${.6+i%3*.4}" fill="#fff" opacity="${.25+i%4*.15}"/>`):''}<circle cx="810" cy="318" r="290" fill="url(#sun)"/>
 <path d="${ridge(470,120,1.2,8,26)}" fill="${L[0]}"/><rect y="300" width="1280" height="190" fill="url(#fog)"/><path d="${ridge(530,110,3.4,8,20)}" fill="${L[1]}"/><rect y="380" width="1280" height="170" fill="url(#fog)"/>
 <path d="${ridge(585,70,5.1,8,14)}" fill="${L[2]}"/><path fill="${L[3]}" d="M610 640l10-150-8-6v-26h10v10h8v-10h12v10h8v-10h10v26l-8 6 10 150ZM596 458l1 0 34-62 34 62Z"/><path fill="#ffd88f" d="M627 506h8v16h-8ZM628 548h6v12h-6Z"/>
 <path d="${ridge(650,46,2.2,10,6)}" fill="${L[3]}"/><path fill="${L[4]}" d="${ridge(708,34,4.6,10,3)}${rows([[38,716,250],[104,726,190],[168,722,140],[236,730,110],[1010,726,120],[1082,722,170],[1156,728,230],[1236,722,290]],a=>pine(...a))}"/></svg>`
}
const key=(pc,con)=>s.platform===2?'':`<span class="key ${s.platform?'r':''}">${s.platform?con:pc}</span>`
const gb=(v,c)=>`<div class="gb"><i style="width:${v}%;background:${c}"></i></div>`
function hud(){
 const t=s.platform===2
 return `<div class="hud gl me" ${id('hud','Player status')}><div class="por">${icon('user','s24')}<em>24</em></div><div class="grow"><div class="row"><b style="font-weight:600">Kael</b><span class="muted num" style="margin-left:auto;font-size:11.5px">${s.hp} / 320</span></div>${gb(s.hp/3.2,'#e0574f')}${gb(64,'#54ad77')}</div></div>
 <div class="hud gl quest" ${id('quest','Quest tracker')}><h2 ${id('title.0','Quest title')}>Ashen Pass</h2><ul style="display:grid;gap:5px"><li class="d">${icon('check','s14')}Find the pilgrim key</li><li>${icon('target','s14')}Reach the tower<span style="margin-left:auto" class="num">340 m</span></li></ul></div>
 ${t?`<div class="hud stick" ${id('stick','Movement stick')}></div>`:''}<div class="hud gl prompt" ${id('prompt','Interaction prompt')}>${key('E','A')||icon('target')}Light the beacon</div>
 <div class="hud gl slots" ${id('slots','Quick slots')}>${rows([0,1,5,4],(k,i)=>btn('slot.'+i,`${t?'':`<span class="k">${s.platform?['↑','→','↓','←'][i]:i+1}</span>`}${icon(IT[k][1],'s20')}${IT[k][3]>1?`<span class="n num">${k===4?s.pots:IT[k][3]}</span>`:''}${i===2?'<span class="cd" style="height:45%"></span>':''}`,'use'+i,'slot '+(s.slot===i?'on':''),IT[k][0]))}</div>
 <div class="hud acts">${btn('gear',(key('I','Y')||icon('backpack'))+(t?'':'Inventory'),'1','btn','Inventory')}${btn('pause',(key('Esc','≡')||icon('pause'))+(t?'':'Pause'),'2','btn','Pause')}</div>`
}
function inventory(){
 const tabs=['All','Gear','Supplies','Quest'],ok=i=>!s.tab||[[0,1,2],[3,4,5,7,8],[6]][s.tab-1].includes(i),l=IT.map((_,i)=>i).filter(ok),x=IT[s.item],eq=s.eq.includes(s.item),gear=s.item<3
 return `<div class="dim"><div class="pan" ${id('inventory','Inventory')}><header class="ph"><h1 ${id('title.1','Inventory title')}>Inventory</h1><div class="seg">${rows(tabs,(t,i)=>`<button class="${s.tab===i?'on':''}" data-act="tab${i}">${t}</button>`)}</div><span class="grow"></span><span class="muted num">31.6 of 48 kg</span>${ib('close','x','0','Close')}</header>
 <div class="pb"><div class="bx inv" ${id('grid','Item grid')}>${rows(l,i=>`<button ${id('item.'+i,IT[i][0])} class="it ${s.item===i?'on':''}" style="--rc:${R[IT[i][2]][0]}" data-act="item${i}" aria-label="${IT[i][0]}">${icon(IT[i][1],'s24')}${s.eq.includes(i)?`<span class="eq">${icon('check-c','s12')}</span>`:''}${IT[i][3]>1?`<span class="n num">${i===4?s.pots:IT[i][3]}</span>`:''}</button>`)}${rows(Array(Math.max(0,28-l.length)).fill(0),()=>'<span class="it no" style="--rc:transparent"></span>')}</div>
 <div class="bx det" style="--rc:${R[x[2]][0]}" ${id('item.details','Item details')}><div class="big">${icon(x[1])}</div><div><h2>${x[0]}</h2><p class="muted" style="font-size:12.5px"><span style="color:color-mix(in srgb,var(--rc) ${scheme()==='dark'?80:55}%,var(--text))">${R[x[2]][1]}</span>, ${x[4].toLowerCase()}</p></div><p class="muted">${x[6]}</p><div>${rows(x[5],([n,v,d])=>`<div class="stat num"><span class="muted">${n}</span><b style="font-weight:600">${v}</b><span class="${(d>0)===(n!=='Weight')?'up':'down'}">${d&&!eq?(d>0?'+':'−')+Math.abs(d):''}</span></div>`)}</div>${gear?btn('equip',eq?'Unequip':'Equip','equip','btn '+(eq?'':'primary')):s.item===4?btn('drink','Use','drink','btn primary'):''}</div></div>
 <footer class="hints"><span>${key('E','A')}Select</span><span>${key('Q','X')}Drop</span><span>${key('Esc','B')}Close</span></footer></div></div>`
}
function pause(){
 return `<div class="dim"><div class="pan" style="width:820px;height:480px" ${id('pause.panel','Pause menu')}><header class="ph"><h1 ${id('title.2','Pause title')}>Paused</h1><span class="grow"></span><span class="muted">Saved 2 minutes ago</span></header><div class="pb p"><nav class="pm">${btn('resume',icon('play')+'Resume','0')}${btn('settings',icon('settings')+'Settings','noop','on')}${btn('save',icon('download')+'Save game','noop')}${btn('quit',icon('arrow-left')+'Quit to menu','noop')}</nav>
 <div class="bx" style="padding:14px"><div class="plist">${prow('set.music','Music','',`<input type="range" class="rng" value="60" aria-label="Music volume">`)}${prow('set.fx','Effects','',`<input type="range" class="rng" value="85" aria-label="Effects volume">`)}${prow('set.sub','Subtitles','Show speech and important sounds.',sw('sub',s.on.includes('sub'),'flip:sub','Subtitles'))}${prow('set.shake','Camera shake','',sw('shake',s.on.includes('shake'),'flip:shake','Camera shake'))}${prow('set.text','Interface size','',`<div class="seg">${rows(['Small','Medium','Large'],(t,i)=>`<button class="${s.size===i?'on':''}" data-act="size${i}">${t}</button>`)}</div>`)}</div></div></div><footer class="hints"><span>${key('E','A')}Select</span><span>${key('Esc','B')}Resume</span></footer></div></div>`
}
const initialState={tab:0,slot:0,eq:[1,2],hp:243,pots:6,on:['sub'],size:1}
const renderState=status=>`<div class="dim"><div class="gl" style="background:var(--popover);width:380px;padding:8px" ${id('state.box','State')}>${status===1?`<div class="blank" style="width:100%"><h2>Ashen Pass</h2><p>Loading the region</p><div class="bar" style="width:220px"><i style="width:62%"></i></div></div>`:status===2?errorBox('Connection lost','Your progress is saved. We’ll put you back at the last beacon.'):emptyBox('backpack','Nothing here yet','Items you pick up will appear in the inventory.','Back to the world')}</div></div>`
function act(a){const i=+a.slice(-1)
  if(a.startsWith('item'))s.item=i
  if(a.startsWith('tab')){s.tab=i;if(i)s.item=[0,3,6][i-1]}
  if(a.startsWith('use')){s.slot=i;if(i===3)a='drink'}
  if(a==='drink'&&s.pots){s.pots--;s.hp=Math.min(320,s.hp+40)}
  if(a==='equip')s.eq=s.eq.includes(s.item)?s.eq.filter(x=>x!==s.item):[...s.eq,s.item]
  if(a.startsWith('size'))s.size=i
  if(a.startsWith('flip:')){const k=a.slice(5);s.on=s.on.includes(k)?s.on.filter(x=>x!==k):[...s.on,k]}
}
function renderApp(){const w=world()
  if(s.status)return w+renderState(s.status)
  return w+[hud,inventory,pause][s.page]()
}

// Sample product: heart rate and running. Replace the metrics and copy with the project's own.
const W=['#ff6a70','#b8f04a','#5cc8ff'],hr=[62,64,61,70,88,104,97,112,126,121,133,128,118,126]
const line=()=>{const p=hr.map((v,i)=>[i*132/13+2,40-(v-58)*.46]),d='M'+p.map(q=>q.map(n=>n.toFixed(1)).join(' ')).join('L');return `<svg width="136" height="44" viewBox="0 0 136 44" ${id('pulse','Heart rate today')}><path d="${d}L134 44H2Z" fill="${W[0]}" opacity=".16"/><path d="${d}" fill="none" stroke="${W[0]}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="134" cy="${p[13][1]}" r="0" /></svg>`}
const circ=(r,p,c,w=9,z=104)=>{const l=2*Math.PI*r;return `<circle cx="${z/2}" cy="${z/2}" r="${r}" fill="none" stroke="${c}" stroke-opacity=".2" stroke-width="${w}"/><circle cx="${z/2}" cy="${z/2}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${l*p} ${l}"/>`}
const dots=()=>`<div class="dots">${rows([0,1,2],i=>`<i class="${s.page===i?'on':''}"></i>`)}</div>`
const head=t=>`<div class="wt"><span ${id('title.'+s.page,'Screen title')}>${t}</span><span class="num">9:41</span></div>`
const initialState={paused:false}
const renderState=status=>status===1?`<span class="skel" style="width:96px;height:46px;border-radius:12px" ${id('state.loading','Loading state')}></span><span class="un" style="margin-top:6px">Measuring</span>`:status===2?errorBox('No contact with skin',''):emptyBox('heart','No workouts yet','','Start a run')
function act(a){
 if(a==='pause')s.paused=!s.paused
}
function renderApp(){const c=`style="--wc:${W[s.page]}"`,round=s.platform===1
  if(s.status)return `<div class="wf" ${c}>${head('Pulse')}<div class="mid">${renderState(s.status)}</div></div>`
  if(s.page===0)return `<div class="wf" ${c}>${head('Heart')}<div class="mid"><div ${id('metric.0','Heart rate')} class="row" style="gap:8px"><span class="big num">126</span><span class="beat" style="text-align:left">${icon('heart','s18')}<span class="un">bpm</span></span></div>${round?'':line()}</div>${btn('run',icon('play','s14')+'Start run','1','wb p')}${dots()}</div>`
  if(s.page===1)return `${round?`<svg class="edge" viewBox="0 0 230 230">${circ(111,.48,W[1],6,230)}</svg>`:''}<div class="wf" ${c}>${head(s.paused?'Paused':'Run')}<div class="mid"><div ${id('metric.1','Distance')}><span class="big num" style="font-size:${round?46:54}px">2.41</span> <span class="un">km</span></div><div class="mt num" ${id('metrics','Workout metrics')}><span><b>5:38</b>pace</span><span><b>13:34</b>time</span></div></div><div class="two">${btn('pause',icon(s.paused?'play':'pause','s18'),'pause','wb '+(s.paused?'p':''),s.paused?'Resume':'Pause')}${btn('end',icon('x','s18'),'2','wb','End workout')}</div>${dots()}</div>`
  return `<div class="wf" ${c}>${head('Today')}<div class="mid"><div class="rg" ${id('rings','Activity rings')}><svg viewBox="0 0 104 104">${circ(46,.82,W[0])}${circ(34,.64,W[1])}${circ(22,.9,W[2])}</svg></div><div class="tot num" ${id('metric.2','Daily totals')}>${rows([['486','kcal',70],['32','min',50],['11','hours',60]],([v,u,m],i)=>`<span><b style="color:color-mix(in srgb,${W[i]} ${m}%,var(--text))">${v}</b>${u}</span>`)}</div></div>${dots()}</div>`
}

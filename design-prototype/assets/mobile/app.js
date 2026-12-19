function renderApp(){
 const names=['Glass of water','Morning walk','Reading','Exercise'], n=s.done.length
 return `<div class="overview"><small>FRIDAY　 /　 24 APRIL</small>
 ${title(s.page===2?names[s.item]:s.page?'My progress':'Good morning!')}
 <section class="progress" ${id('summary','Daily progress')}><div>${s.page===2?'Daily goal':'Completed'}<h2>${s.page===2?['250 ml','3 km','20 min','10 min'][s.item]:n+' of 4'}</h2></div><div class="ring" style="--percent:${n*25}%">${n*25}%</div></section>
 </div><div class="habits">
 ${s.page===2?'<p>Every day　 ·　 09:00</p>'+btn('mark',s.done.includes(s.item)?'Undo completion':'Completed','mark','cta'):s.page?`<h2>This week</h2><div class="chart" ${id('chart','Weekly stats')}>${rows([2,4,3,1,n,0,0],(x,i)=>`<div><div style="height:${5+x*38}px"></div>${'MTWTFSS'[i]}</div>`)}</div>`:
 '<h3>Today</h3>'+rows(names,(t,i)=>`<section class="row habit" ${id('habit.'+i,t)}>${btn('detail.'+i,icon(['drop','sun','book','heart'][i])+'　'+t,'item'+i,'',t)}${btn('check.'+i,s.done.includes(i)?'●':'○','check'+i,'','Check off '+t)}</section>`)}
 ${s.model==='iPhone Duo'?'':`<nav class="row">${btn('today','◉　Today',0)}${btn('stats','▥　Progress',1)}</nav>`}</div>`
}
function act(a){
 const i=Number(a.slice(-1))
 if(/^\d+$/.test(a)) s.page=i
 if(a.startsWith('day'))s.day=i
 if(a.startsWith('item')){s.page=2;s.item=i}
 if(a==='mark'||a.startsWith('check')){
  const j=a==='mark'?s.item:i
  s.done=s.done.includes(j)?s.done.filter(x=>x!==j):s.done.concat(j)
 }
 render()
}

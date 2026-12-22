function renderApp(){
 return `<div class="dial"><b>09:41</b>${btn('cycle',['Heart rate','Run','Summary'][s.page]+'　›',(s.page+1)%3)}
 <div ${id('metric.'+s.page,'Metric · '+screens[s.page])}><strong>${['126',s.flag?'Ⅱ':'2.4','186'][s.page]}</strong><small>${['BPM',s.flag?'PAUSED':'KM','KCAL'][s.page]}</small></div>
 <svg width="126" height="30" viewBox="0 0 126 30" ${id('pulse','Heart rate trend')}><path stroke="#ff645c" fill="none" stroke-width="2" d="M0 18H20L26 12L33 21L41 2L47 28L56 14L63 18H78L87 7L94 26L101 14L110 18H126"/></svg>
 ${btn('run',s.page===1?(s.flag?'Resume':'Pause'):s.page?'Done':'Start',s.page===1?'toggle':s.page?0:1,'cta')}</div>`
}
function act(a){
 const i=Number(a.slice(-1))
 if(/^\d+$/.test(a)) s.page=i
 if(a==='toggle')s.flag=!s.flag
 render()
}

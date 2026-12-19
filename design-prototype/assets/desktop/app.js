function workspace(content){
 const mac=s.platform===0,win=s.platform===1
 const mark='<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><path d="M2 2h16L2 18ZM7 18 18 7v11Z"/></svg>'
 const tray=`<button ${id('tray.icon','Tray icon for '+brand)} data-act="tray" aria-label="Menu for ${esc(brand)}" title="Menu for ${esc(brand)}" aria-expanded="${s.tray}">${mark}</button>`
 const menu=s.tray?`<div class="traymenu" ${id('tray.menu','Menu for '+brand)}>
   <b>${esc(brand)}</b>
   ${btn('tray.window',s.hidden?'Show '+esc(brand):'Hide '+esc(brand),'window')}
   ${btn('tray.projects','Open projects',0)}
   ${btn('tray.settings','Settings…',2)}
   <hr>${btn('tray.quit','Quit '+esc(brand),'quit')}
 </div>`:''
 return `<div class="wallpaper ${mac?'mac':win?'win':'linux'} ${s.maximized?'maximized':''}" ${id('os.desktop','Desktop')}>
 <div class="systembar" ${id('os.bar',mac?'Menu bar':'Taskbar')}>
 ${mac?'<b>'+esc(brand)+'</b><span>File　　 Edit　　 View　　 Window　　 Help</span>':btn('os.launch',mark,s.quit?'restart':'window','launch','Window '+brand)}
 <div class="systemright">${s.quit?'':tray}<span>${mac?'Fri, 24 Apr　12:30':win?'12:30<br>24.04.2026':'24 Apr　12:30'}</span></div></div>
 ${s.hidden?'':`<div class="desktop" ${id('window','Window '+brand)}>${content}</div>`}
 ${s.quit?btn('os.restart','Launch '+esc(brand),'restart','restart'):menu}</div>`
}
function renderApp(){
 let tasks=['Audience research','User journey','Icon system','Home screen','Onboarding','Menu prototype','Typography','Color palette','Components']
 const caption=s.platform===0
  ? `<div class="traffic" ${id('window.mac','Window controls macOS')}>${rows(['Close','Minimize','Maximize'],(t,i)=>`<span data-act="${i===2?'maximize':'window'}" title="${t}" ${id('window.mac.'+i,t)}></span>`)}</div>`
  : `<span class="caption" ${id('window.caption','Window controls')}>${btn('window.min','—','window')}${btn('window.max','□','maximize')}${btn('window.close','×','window')}</span>`
 return `<div class="titlebar" ${id('window.title','Window title')}>${caption}<strong>◩　${esc(brand)}</strong><span>Studio Nord　 /　 Design</span></div>
 <div class="rail" ${id('rail','Navigation')}>${btn('home','▦　Projects',0,s.page===2?'':'active')}${btn('prefs','⚙　Settings',2,s.page===2?'active':'')}<hr><small>WORKSPACES</small><p>🟣　Studio Nord</p><p>🟠　Motion Club</p><div class="user">◉　Anna Mirova</div></div>
 <div class="deskbody">
 ${s.page===2?title('Settings')+btn('notify',s.flag?'Notifications enabled':'Enable notifications','toggle','cta')+btn('back','← Back to projects',0):
 s.page===1?btn('back','← Back to board',0)+title(tasks[s.item])+`<section ${id('brief','Task description')}><small>LN–${120+s.item}　 /　 Priority • High</small><h2>Description</h2><p>Prepare the release presentation and review it with the team.</p><hr>Assignee　 Anna Mirova<br><br>Due　 24 April</section>`+btn('complete',s.done.includes(s.item)?'Reopen task':'Complete task','mark','cta'):
 `<div class="row">${title('App redesign')}${btn('filter',s.flag?'All tasks':'My tasks','toggle','cta')}</div><p>▦　Board　　 9 tasks　　 /　　 April</p><br><div class="board">${rows(['Planned','In progress','Done'],(n,i)=>`<div ${id('column.'+i,n)}><b>${['○','◐','●'][i]}　${n}</b>${rows(tasks,(t,j)=>(s.flag&&j%2)||(s.done.includes(j)?2:Math.floor(j/3))!==i?'':btn('task.'+j,`<em style="background:${['#e3daff','#ffdfbc','#bdeade'][j%3]}">${['Design','Product','UX'][j%3]}</em><h3>${t}</h3><div class="row"><small>LN-${120+j}　 ◷ ${16+j} Apr</small><b>${j%2?'IK':'AM'}</b></div>`,'item'+j,'task',t))}</div>`)}</div>`}</div>`
}
function act(a){
 const i=Number(a.slice(-1))
 if(/^\d+$/.test(a)) s.page=i
  s.tray=a==='tray'&&!s.tray
  if(a==='window')s.hidden=!s.hidden
  if(a==='maximize')s.maximized=!s.maximized
  if(a==='quit'){s.hidden=true;s.quit=true}
  if(['0','2'].includes(a)){s.hidden=false;s.status=0}
  if(a==='restart'){s.hidden=false;s.quit=false}
 if(a==='toggle')s.flag=!s.flag
 if(a.startsWith('item')){s.page=1;s.item=i}
 if(a==='mark'||a.startsWith('check')){
  const j=a==='mark'?s.item:i
  s.done=s.done.includes(j)?s.done.filter(x=>x!==j):s.done.concat(j)
 }
 render()
}

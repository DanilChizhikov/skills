// Global helpers for app.js. The review panel keeps its own names inside `rv`.
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const {platform:project,brand,screens,platforms}=profile
const labels=Object.create(null)
const icon=(name,cls='')=>{if(!Object.hasOwn(ICONS,name))throw Error('Unknown icon: '+name);return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`}
const rows=(list,f)=>list.map(f).join('')
function id(key,label){if(!/^[a-zA-Z0-9_.-]+$/.test(key))throw Error('Invalid data-design-id: '+key);labels[key]=label;return `data-design-id="${key}"`}
// key, content, action, class, accessible name. The name defaults to the text of the content.
const btn=(key,html,action,cls='',label)=>{const plain=html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();return `<button ${id(key,label||plain)} class="${cls}" data-act="${action}"${plain?'':` aria-label="${label}" title="${label}"`}>${html}</button>`}
const ib=(key,name,action,label,cls='')=>`<button ${id(key,label)} class="ib ${cls}" data-act="${action}" aria-label="${label}" title="${label}">${icon(name)}</button>`
const sw=(key,on,action,label)=>`<button ${id(key,label)} class="sw" role="switch" aria-checked="${!!on}" aria-label="${label}" data-act="${action}"></button>`
const prow=(key,name,hint,control)=>`<div class="prow" ${id(key,name)}><div class="tx"><b>${name}</b>${hint?`<span>${hint}</span>`:''}</div>${control}</div>`
const av=(name,color)=>`<span class="av" style="background:${color}" title="${esc(name)}">${esc(name.split(' ').map(x=>x[0]).join(''))}</span>`
const title=text=>`<h1 ${id('title.'+s.page,'Heading · '+text)}>${text}</h1>`
const menu=(key,label,items,style='')=>`<div class="menu" role="menu" style="${style}" ${id(key,label)}>${items}</div>`
const dialog=(key,name,hint,body,foot,style='')=>`<div class="scrim"><div class="dlg" role="dialog" aria-modal="true" aria-label="${name}" style="${style}" ${id(key,name)}><div class="dh"><div class="grow"><h2>${name}</h2>${hint?`<p>${hint}</p>`:''}</div>${ib(key+'.close','x','dismiss','Close')}</div>${body?`<div class="db">${body}</div>`:''}<div class="df">${foot}</div></div></div>`
const toast=(text,hint='')=>`<div class="toast" role="status" ${id('toast','Notification')}>${icon('check-c')}<div><b>${text}</b>${hint}</div></div>`
const errorBox=(name,hint)=>`<div class="blank" ${id('state.error','Error state')}><div class="bigic" style="color:var(--danger-text)">${icon('alert','s20')}</div><h2>${name}</h2><p>${hint}</p>${btn('state.retry',icon('refresh','s14')+'Try again','retry','btn primary')}</div>`
const emptyBox=(name,head,hint,action)=>`<div class="blank" ${id('state.empty','Empty state')}><div class="bigic">${icon(name,'s20')}</div><h2>${head}</h2><p>${hint}</p>${btn('state.action',icon('plus','s14')+action,'retry','btn primary')}</div>`
const skeleton=(...sizes)=>`<div style="display:grid;gap:14px" ${id('state.loading','Loading state')}>${rows(sizes,([w,h])=>`<span class="skel" style="width:${w};height:${h}px"></span>`)}</div>`

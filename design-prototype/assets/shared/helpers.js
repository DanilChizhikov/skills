const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const labels=Object.create(null), icons={sun:'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',drop:'M12 2Q-2 17 12 22Q26 17 12 2Z',book:'M12 6Q6 3 2 5V20Q6 18 12 21Q18 18 22 20V5Q18 3 12 6V21',heart:'M12 21C-10 6 7-3 12 7C17-3 34 6 12 21Z',gem:'M2 8L7 3H17L22 8L12 22ZM2 8H22M7 3L12 22L17 3',blade:'M3 21L9 15M5 11L13 19M8 14L17 3L22 2L21 7L10 16',shield:'M12 2L21 6Q22 18 12 22Q2 18 3 6Z'}
const icon=k=>`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]}"/></svg>`
function id(key,label){if(!/^[a-zA-Z0-9_.-]+$/.test(key))throw Error('Invalid data-design-id: '+key); labels[key]=label;return `data-design-id="${key}"`}
const btn=(key,title,action,cls='',label=title)=>`<button ${id(key,label)} class="${cls}" data-act="${action}">${title}</button>`
const title=(text)=>`<h1 ${id('title.'+s.page,'Heading · '+text)}>${text}</h1>`
const rows=(arr,f)=>arr.map(f).join('')
const {platform:project,brand,screens,platforms,width:W,height:H,designId}=profile
const {a:accent,bg,ink,paper}=profile.colors

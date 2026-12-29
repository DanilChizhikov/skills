// Sample product: a small lamp shop. Replace the data, illustrations and copy with the project's own.
const C={clay:['#c8623c','Clay'],sage:['#8b9a78','Sage'],cream:['#e9dcc3','Cream'],ink:['#3b3f46','Ink']}
const G=[['Alba',0,'clay',129,'Dome shade, steel stem'],['Pino',1,'sage',149,'Cone shade, turned base'],['Luna',2,'cream',189,'Soft shade, solid body','New'],['Alba Ink',0,'ink',129,'Dome shade, steel stem'],['Pino Clay',1,'clay',149,'Cone shade, turned base'],['Luna Sage',2,'sage',189,'Soft shade, solid body']]
let uid=0
function lamp(shape,col){
 const u='l'+uid++,c=C[col][0],m=(p,w)=>`color-mix(in srgb,${c} ${p}%,${w})`
 const shade=['M72 206C72 112 128 62 200 62s128 50 128 144c0 5-4 7-9 7H81c-5 0-9-2-9-7Z','M158 74h84c6 0 10 3 13 8l66 118c4 7 0 13-8 13H87c-8 0-12-6-8-13l66-118c3-5 7-8 13-8Z','M52 184c0-62 66-104 148-104s148 42 148 104c0 25-58 32-148 32S52 209 52 184Z'][shape]
 const body=['M194 212h12v160h-12ZM128 392c0-14 30-22 72-22s72 8 72 22c0 4-3 6-7 6H135c-4 0-7-2-7-6Z','M193 212h14v84h-14ZM200 290c22 0 30 14 30 28 0 12-8 20-8 30 0 16 32 22 32 42 0 5-3 8-8 8h-92c-5 0-8-3-8-8 0-20 32-26 32-42 0-10-8-18-8-30 0-14 8-28 30-28Z','M166 214h68c-2 66 8 112 30 176 2 5-1 8-6 8H142c-5 0-8-3-6-8 22-64 32-110 30-176Z'][shape]
 return `<svg class="lamp" viewBox="0 0 400 420" aria-hidden="true"><defs><linearGradient id="${u}a"><stop style="stop-color:${m(58,'#120c08')}"/><stop offset=".3" style="stop-color:${c}"/><stop offset=".52" style="stop-color:${m(76,'#fff')}"/><stop offset=".78" style="stop-color:${c}"/><stop offset="1" style="stop-color:${m(52,'#120c08')}"/></linearGradient><linearGradient id="${u}s" x2="0" y2="1"><stop stop-color="#000" stop-opacity=".16"/><stop offset=".6" stop-color="#ffd99a" stop-opacity="0"/><stop offset="1" stop-color="#ffd99a" stop-opacity=".5"/></linearGradient><radialGradient id="${u}g"><stop stop-color="#ffd48a" stop-opacity=".75"/><stop offset=".45" stop-color="#ffc468" stop-opacity=".22"/><stop offset="1" stop-color="#ffc468" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="200" cy="398" rx="118" ry="9" fill="#000" opacity=".2"/><ellipse cx="200" cy="292" rx="185" ry="138" fill="url(#${u}g)"/><path d="${body}" fill="url(#${u}a)"/><ellipse cx="200" cy="${shape===2?210:211}" rx="${[118,112,112][shape]}" ry="7" fill="#ffedc6"/><path d="${shade}" fill="url(#${u}a)"/><path d="${shade}" fill="url(#${u}s)"/></svg>`
}
const money=n=>'$'+n.toLocaleString('en-US'),count=()=>Object.values(s.cart).reduce((a,b)=>a+b,0),total=()=>Object.entries(s.cart).reduce((a,[k,n])=>a+G[k][3]*n,0)
const good=i=>{const [n,sh,c,p,d,t]=G[i];return `<article class="good" ${id('good.'+i,n)}><button class="pic" data-act="show${i}" aria-label="${n}">${lamp(sh,s.col[i]||c)}${t?`<span class="tag">${t}</span>`:''}</button><div class="nfo"><b>${n}</b><b class="num">${money(p)}</b><span class="muted">${d}</span>${btn('buy.'+i,s.cart[i]?icon('check','s14')+'In cart':'Add to cart',s.cart[i]?'2':'buy'+i,'btn '+(s.cart[i]?'':'primary'))}<div class="sws">${rows(Object.keys(C).slice(0,3),k=>`<button class="swc ${(s.col[i]||c)===k?'on':''}" style="background:${C[k][0]}" aria-label="${C[k][1]}" title="${C[k][1]}" data-act="col:${i}:${k}"></button>`)}</div></div></article>`}
function home(){
 const g=G[s.item]
 return `<div class="hero"><div><h1 ${id('title.0','Headline')}>Light for quiet evenings</h1><p>Table lamps with warm, dimmable light. Made to order in Porto and shipped in five days.</p><div class="row">${btn('shop','Shop lamps','1','btn primary lg')}${btn('guide','How to choose','1','btn lg quiet')}</div></div>
 <div class="scene" ${id('scene','Featured lamp')}>${lamp(g[1],s.col[s.item]||g[2])}<div class="cap"><div class="grow"><b style="font-weight:600">${g[0]}</b> <span class="muted num">${money(g[3])}</span></div><div class="sws">${rows(Object.keys(C).slice(0,3),k=>`<button class="swc ${(s.col[s.item]||g[2])===k?'on':''}" style="background:${C[k][0]}" aria-label="${C[k][1]}" data-act="col:${s.item}:${k}"></button>`)}</div>${ib('next','chev-r','next','Next lamp')}</div></div></div>
 <div class="facts" ${id('facts','Delivery facts')}><div>${icon('truck','s20')}<p><b>Free delivery over $120</b><span>Five working days across Europe</span></p></div><div>${icon('rotate-ccw','s20')}<p><b>30 days to return</b><span>We pay for the courier</span></p></div><div>${icon('shield','s20')}<p><b>Five-year warranty</b><span>Including the dimmer</span></p></div></div>
 <div class="sh"><h2 class="grow">Three shapes to start with</h2>${btn('all','See all','1','btn')}</div><div class="goods">${rows([0,1,2],good)}</div>`
}
function catalog(){
 const names=['All','Dome','Cone','Soft'],list=G.map((_,i)=>i).filter(i=>!s.shape||G[i][1]===s.shape-1);if(s.sort)list.sort((a,b)=>G[a][3]-G[b][3])
 return `<div class="sh"><div class="grow"><h1 ${id('title.1','Catalog title')}>Table lamps</h1><p>${list.length} lamps, made to order</p></div><div class="row flt"><div class="seg" ${id('filter','Shape filter')}>${rows(names,(n,i)=>`<button class="${s.shape===i?'on':''}" data-act="shape${i}">${n}</button>`)}</div>${btn('sort',icon(s.sort?'arrow-up':'filter','s14')+(s.sort?'Price':'Popular'),'sort','btn')}</div></div><div class="goods">${rows(list,good)}</div>`
}
function cart(){
 const k=Object.keys(s.cart).filter(k=>s.cart[k])
 if(s.sent)return `<div style="min-height:440px;display:grid"><div class="blank"><div class="bigic" style="color:var(--ok-text)">${icon('check','s20')}</div><h2>Order placed</h2><p>We’ll email you when the lamp leaves the workshop.</p>${btn('again','Back to the shop','again','btn')}</div></div>`
 if(!k.length)return `<div style="min-height:440px;display:grid"><div class="blank" ${id('cart.empty','Empty cart')}><div class="bigic">${icon('bag','s20')}</div><h2>Your cart is empty</h2><p>Lamps you add will wait for you here.</p>${btn('cart.shop','Shop lamps','1','btn primary')}</div></div>`
 const f=(k,l,p,e)=>`<label class="field" ${id('form.'+k,l)}>${l}<input class="inp" placeholder="${p}" ${s.err?'aria-invalid="true"':''}>${s.err?`<span class="err">${e}</span>`:''}</label>`
 return `<div class="sh"><h1 ${id('title.2','Cart title')}>Cart</h1></div><div class="cart"><div>${rows(k,i=>`<div class="li" ${id('line.'+i,G[i][0]+' in cart')}><div class="th">${lamp(G[i][1],s.col[i]||G[i][2])}</div><div><b style="font-weight:600">${G[i][0]}</b><div class="muted" style="font-size:13px">${C[s.col[i]||G[i][2]][1]}</div></div><div class="stp">${ib('less.'+i,s.cart[i]>1?'minus':'trash','less'+i,s.cart[i]>1?'One less':'Remove')}<span class="num">${s.cart[i]}</span>${ib('more.'+i,'plus','buy'+i,'One more')}</div><b class="num price" style="min-width:64px;text-align:right">${money(G[i][3]*s.cart[i])}</b></div>`)}</div>
 <div class="sum" ${id('summary','Order summary')}>${f('mail','Email','name@example.com','Enter an email so we can send the receipt')}${f('addr','Delivery address','Street, building, city','Enter an address for the courier')}<dl><div><dt>Lamps</dt><dd class="num">${money(total())}</dd></div><div><dt>Delivery</dt><dd class="num">${total()>=120?'Free':'$12'}</dd></div><div class="tot"><dt>Total</dt><dd class="num">${money(total()+(total()>=120?0:12))}</dd></div></dl>${btn('order','Place order','order','btn primary lg')}</div></div>`
}
const initialState={item:0,shape:0,sort:false,cart:{0:1,2:1},col:{},err:false,sent:false}
const renderState=status=>status===1?`<div class="sh"><span class="skel" style="width:220px;height:28px"></span></div><div class="goods" ${id('state.loading','Loading state')}>${rows([1,2,3],()=>`<div style="display:grid;gap:12px"><span class="skel" style="height:290px;border-radius:12px"></span><span class="skel" style="height:14px;width:50%"></span><span class="skel" style="height:12px;width:76%"></span></div>`)}</div>`:`<div style="min-height:480px;display:grid">${status===2?errorBox('The shop didn’t load','Check the connection and try again. Your cart is saved.'):emptyBox('search','No lamps match','Remove a filter to see more shapes.','Clear filters')}</div>`
function act(a){
 const i=+a.slice(-1)
  if(a==='next')s.item=(s.item+1)%3
  if(a.startsWith('col:')){const [,k,c]=a.split(':');s.col[k]=c}
  if(a.startsWith('show')){s.item=i%3;s.page=0}
  if(a.startsWith('buy'))s.cart[i]=(s.cart[i]||0)+1
  if(a.startsWith('less'))s.cart[i]--
  if(a.startsWith('shape'))s.shape=i
  if(a==='sort')s.sort=!s.sort
  if(a==='again'){s.sent=false;s.cart={};s.page=1}
  if(a==='order'){if(all('.sum input').every(x=>x.value.trim())){s.sent=true;s.err=false}else s.err=true}
}
function renderApp(){uid=0
  const body=s.status?renderState(s.status):[home,catalog,cart][s.page]()
  return `<div class="page" data-scroll="p${s.page}"><header class="top" ${id('header','Site header')}><div class="wrap">${ib('burger','list','1','Menu','burger')}${btn('logo','Forma','0','logo')}<nav>${btn('nav.lamps','Lamps','1',s.page===1?'on':'')}${btn('nav.mat','Materials','0')}${btn('nav.care','Care','0')}</nav><span class="grow"></span>${ib('search','search','1','Search','se')}${btn('bag',icon('bag')+`<span class="num">${count()}</span>`,'2','btn','Cart')}</div></header><main class="wrap">${body}<footer class="foot row"><span>Forma, Porto</span><span class="grow"></span><span>hello@example.com</span></footer></main></div>`
}

function lamp(i){
 return `<svg viewBox="0 0 440 470" style="width:100%;height:100%" ${id('lamp.'+i,'Lamp '+(i+1))}><defs><linearGradient id="g${i}"><stop stop-color="#19160f"/><stop offset=".3" stop-color="${['#db6438','#8c9276','#e8cfaf'][i]}"/><stop offset=".5" stop-color="${['#ed8053','#abb194','#fff0da'][i]}"/><stop offset="1" stop-color="#493126"/></linearGradient></defs><ellipse cx="245" cy="411" rx="150" ry="15" fill="#412810" opacity=".18"/><g fill="url(#g${i})"><path d="M${i===1?'125 405 Q220 250 195 165 H245 Q220 250 315 405':'126 405 Q124 387 205 380 L209 160 H231 L235 380 Q316 387 314 405'}Z"/><ellipse cx="220" cy="405" rx="94" ry="8"/><path d="${['M40 213 A180 176 0 0 1 400 213Z','M33 213L167 61H273L407 213Z','M50 213Q15 48 220 48T390 213Z'][i]}"/></g><ellipse cx="220" cy="213" rx="${[180,187,170][i]}" ry="12" fill="#fff1c4"/></svg>`
}
function renderApp(){
 const products=['Alba 01','Pino 02','Luna 03']
 return `<div class="row">${btn('logo',esc(brand),0,'logo')}${btn('catalog','Catalog',1)}${btn('bag','Cart ('+s.count+')',2)}</div><hr>${!s.page?`<div class="hero"><div><small>COLLECTION　 /　 2026</small>${title('Light for quiet evenings')}<p>Handcrafted table lamps.<br>Warm light and soft curves.</p>${btn('shop','Shop the collection　 ↗',1,'cta')}</div><div class="photo">${lamp(s.item)}<div class="row">${products[s.item]}${btn('next','Next　→','next')}</div></div></div>`:
 s.page===1?title('Collection')+btn('type',s.flag?'All models':'Colorful only','toggle')+`<div class="products">${rows(products.slice(0,s.flag?2:3),(t,i)=>`<section>${lamp(i)}<h2>${t}</h2>${btn('buy.'+i,'Add to cart　 12 900 ₽','buy'+i,'cta')}</section>`)}</div>`:
 title(s.count?'Cart':'Your cart is empty')+rows(products,(t,i)=>s.cart[i]?`<section class="row">${t} × ${s.cart[i]} ${btn('remove.'+i,'Remove','remove'+i)}</section>`:'')+'<h2>Total　'+12900*s.count+' ₽</h2>'+btn('more','Back to catalog',1,'cta')}`
}
function act(a){
 const i=Number(a.slice(-1))
 if(/^\d+$/.test(a)) s.page=i
 if(a==='next')s.item=(s.item+1)%3
 if(a==='toggle')s.flag=!s.flag
 if(a.startsWith('buy')){s.cart[i]++;s.count++}
 if(a.startsWith('remove')){s.cart[i]--;s.count--}
 render()
}

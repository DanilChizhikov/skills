function renderApp(){
 return `<svg class="scene" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" ${id('land','Valley')}><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#132137"/><stop offset=".52" stop-color="#cf916f"/><stop offset="1" stop-color="#203a46"/></linearGradient></defs><rect width="1280" height="720" fill="url(#sky)"/><circle cx="795" cy="253" r="108" fill="#ffe2a7"/>${rows([0,1,2,3],(_,i)=>`<path fill="${['#6b5861','#454556','#253549','#111e2a'][i]}" d="M0 720 ${rows(Array.from({length:65}),(_,j)=>'L'+j*20+' '+(185+95*i+Math.sin(j*37+i)*26+Math.sin(j*.38+i)*44+165*Math.sin(j/20)))} V720Z"/>`)}<path fill="#101b27" d="M0 720V510L490 620L650 561L995 645L1280 490V720Z M600 580L630 421L655 417L686 580Z M626 420L644 386L662 420Z"/><path fill="#ffd582" d="M641 432h5v29h-5Z"/></svg>
 <div class="row hud" ${id('hud','Player stats')}><div>◇　 Kael　 /　 Lv. 24<meter value=".76"></meter></div>${btn('pause',s.page?'Back':'Ⅱ　 Pause',s.page?0:2)}</div>
 ${!s.page?`<div class="quest"> <small>CHAPTER　 IV</small>${title('Ashen Pass')}<p>◇　 Reach the tower</p></div>`:`<section class="overlay">${title(screens[s.page])}${s.page===1?rows(['blade','gem','shield'],(k,i)=>btn('slot.'+i,icon(k)+' '+['Blade','Crystal','Shield'][i]+(s.item===i?' ✓':''),'equip'+i,'slot',k)):btn('sound',s.flag?'Sound off':'Sound on','toggle')}<br>${btn('resume','Resume',0,'cta')}</section>`}
 <div class="gear">${btn('gear',icon(['blade','gem','shield'][s.item])+'　 Equipment',1,'','Equipment')}</div>`
}
function act(a){
 const i=Number(a.slice(-1))
 if(/^\d+$/.test(a)) s.page=i
 if(a==='toggle')s.flag=!s.flag
 if(a.startsWith('equip'))s.item=i
 render()
}
